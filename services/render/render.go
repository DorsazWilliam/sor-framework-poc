// Package render makes PDF documents: a Typst template of this folder compiled on a JSON document.
package render

import (
	"context"
	"embed"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
)

//go:embed *.typ
var templates embed.FS

// PDF compiles the template <name>.typ on document, which it reads from data.json, with the fonts built into Typst and
// dated by the document's epoch: the same document gives the same bytes.
func PDF(ctx context.Context, name string, document []byte) ([]byte, error) {
	template, err := templates.ReadFile(name + ".typ")
	if err != nil {
		return nil, err
	}
	var d struct {
		Epoch int64 `json:"epoch"`
	}
	if err := json.Unmarshal(document, &d); err != nil {
		return nil, err
	}
	dir, err := os.MkdirTemp("", name+"-*")
	if err != nil {
		return nil, err
	}
	defer os.RemoveAll(dir)
	if err := os.WriteFile(filepath.Join(dir, "data.json"), document, 0o600); err != nil {
		return nil, err
	}
	if err := os.WriteFile(filepath.Join(dir, name+".typ"), template, 0o600); err != nil {
		return nil, err
	}
	cmd := exec.CommandContext(ctx, "typst", "compile", "--ignore-system-fonts", "--creation-timestamp", strconv.FormatInt(d.Epoch, 10),
		name+".typ", "out.pdf")
	cmd.Dir = dir
	if msg, err := cmd.CombinedOutput(); err != nil {
		return nil, fmt.Errorf("typst: %w: %s", err, msg)
	}
	return os.ReadFile(filepath.Join(dir, "out.pdf"))
}
