package kernel

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

type principalKey struct{}

// mcpHandler serves MCP (SPEC §13): stateless Streamable HTTP behind the API authentication; per request
// a server with one tool per view and per command permitted to the principal, with the HTTP schemas.
func (k *Kernel) mcpHandler() http.Handler {
	schemas := map[string]json.RawMessage{}
	for _, v := range k.Meta.Views {
		schemas["v "+v.Name], _ = json.Marshal(v.in)
	}
	for _, c := range k.Meta.Commands {
		schemas["c "+c.Name], _ = json.Marshal(c.in)
	}
	h := mcp.NewStreamableHTTPHandler(func(r *http.Request) *mcp.Server {
		p := r.Context().Value(principalKey{}).(*Principal)
		m := k.Permitted(p)
		s := mcp.NewServer(&mcp.Implementation{Name: "sor", Version: "0.1.0"}, nil)
		for _, v := range m.Views {
			s.AddTool(&mcp.Tool{Name: v.Name, Description: v.Description, InputSchema: schemas["v "+v.Name]},
				k.tool(p, v.Name, func(ctx context.Context, args json.RawMessage) (any, error) {
					out, err := k.View(ctx, p, v.Name, args)
					return map[string]json.RawMessage{"rows": out}, err
				}))
		}
		for _, c := range m.Commands {
			s.AddTool(&mcp.Tool{Name: c.Name, Description: c.Description, InputSchema: schemas["c "+c.Name]},
				k.tool(p, c.Name, func(ctx context.Context, args json.RawMessage) (any, error) { return k.Call(ctx, p, c.Name, args) }))
		}
		screens, _ := json.Marshal(m.Screens)
		s.AddResource(&mcp.Resource{URI: "screen://", Name: "screens", Description: "All screens: their views, commands and children.",
			MIMEType: "application/json"}, func(_ context.Context, req *mcp.ReadResourceRequest) (*mcp.ReadResourceResult, error) {
			return resource(req.Params.URI, screens), nil
		})
		s.AddResourceTemplate(&mcp.ResourceTemplate{URITemplate: "screen://{id}", Name: "screen",
			Description: "A screen: its views, commands and children.", MIMEType: "application/json"},
			func(_ context.Context, req *mcp.ReadResourceRequest) (*mcp.ReadResourceResult, error) {
				sc := findScreen(m.Screens, strings.TrimPrefix(req.Params.URI, "screen://"))
				if sc == nil {
					return nil, mcp.ResourceNotFoundError(req.Params.URI)
				}
				b, _ := json.Marshal(sc)
				return resource(req.Params.URI, b), nil
			})
		return s
	}, &mcp.StreamableHTTPOptions{Stateless: true})
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		info(r.Context()).name = "mcp"
		p, err := k.authenticate(r)
		if err != nil {
			writeProblem(w, r, err)
			return
		}
		h.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), principalKey{}, p)))
	})
}

// tool is the handler of the tool of a view or command: a span per call (SPEC §26), then the output as text and
// structured content, or the problem body with isError.
func (k *Kernel) tool(p *Principal, name string, run func(ctx context.Context, args json.RawMessage) (any, error)) mcp.ToolHandler {
	return func(ctx context.Context, req *mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		ctx, end := k.span(ctx, "mcp", name, p)
		out, err := run(ctx, req.Params.Arguments)
		end(err)
		return toolResult(ctx, out, err)
	}
}

func toolResult(ctx context.Context, out any, err error) (*mcp.CallToolResult, error) {
	isErr := err != nil
	if isErr {
		out = asProblem(ctx, err)
	}
	b, _ := json.Marshal(out)
	return &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: string(b)}}, StructuredContent: json.RawMessage(b), IsError: isErr}, nil
}

func resource(uri string, b []byte) *mcp.ReadResourceResult {
	return &mcp.ReadResourceResult{Contents: []*mcp.ResourceContents{{URI: uri, MIMEType: "application/json", Text: string(b)}}}
}

func findScreen(ss []Screen, id string) *Screen {
	for i := range ss {
		if ss[i].ID == id {
			return &ss[i]
		}
		if s := findScreen(ss[i].Children, id); s != nil {
			return s
		}
	}
	return nil
}
