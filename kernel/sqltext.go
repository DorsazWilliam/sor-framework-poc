package kernel

import (
	"regexp"
	"strings"
)

// statement is one statement of a subject's SQL: kind and name of what it creates or alters (table, view, function,
// type, index; alter for an alter table), or the sqlc name of a query (kind query); its text, comments and string
// literals blanked, for reading the names it uses.
type statement struct {
	Kind, Name, Text string
}

var (
	head      = regexp.MustCompile(`(?is)^\s*(?:create\s+(?:or\s+replace\s+)?(?:unique\s+)?(table|view|function|type|index)|(alter)\s+table)\s+(?:if\s+not\s+exists\s+)?(?:only\s+)?(?:public\.)?"?(\w+)"?`)
	queryName = regexp.MustCompile(`--\s*name:\s*(\w+)`)
	dollarTag = regexp.MustCompile(`^\$\w*\$`)
	word      = regexp.MustCompile(`\w+`)
)

// statements splits sql at the semicolons outside string literals, dollar-quoted bodies and comments.
func statements(sql string) []statement {
	var out []statement
	add := func(chunk string) {
		text := noise.ReplaceAllString(chunk, " ")
		if strings.TrimSpace(text) == "" {
			return
		}
		st := statement{Kind: "other", Text: text}
		if m := queryName.FindStringSubmatch(chunk); m != nil {
			st.Kind, st.Name = "query", m[1]
		} else if m := head.FindStringSubmatch(text); m != nil {
			st.Kind, st.Name = strings.ToLower(m[1]+m[2]), strings.ToLower(m[3])
		}
		out = append(out, st)
	}
	start := 0
	for i := 0; i < len(sql); i++ {
		switch {
		case sql[i] == '\'':
			for i++; i < len(sql); i++ {
				if sql[i] == '\'' {
					if i+1 < len(sql) && sql[i+1] == '\'' {
						i++
						continue
					}
					break
				}
			}
		case strings.HasPrefix(sql[i:], "--"):
			if j := strings.IndexByte(sql[i:], '\n'); j >= 0 {
				i += j
			} else {
				i = len(sql)
			}
		case sql[i] == '$':
			if tag := dollarTag.FindString(sql[i:]); tag != "" {
				if j := strings.Index(sql[i+len(tag):], tag); j >= 0 {
					i += 2*len(tag) + j - 1
				}
			}
		case sql[i] == ';':
			add(sql[start:i])
			start = i + 1
		}
	}
	add(sql[start:])
	return out
}

// uses are the names the statement uses, lowercased: its words but those qualified by a dot (columns) and those after
// as (aliases).
func (st statement) uses() []string {
	var out []string
	prev := ""
	for _, m := range word.FindAllStringIndex(st.Text, -1) {
		w := strings.ToLower(st.Text[m[0]:m[1]])
		if !strings.HasSuffix(strings.TrimRight(st.Text[:m[0]], " \t\r\n\""), ".") && prev != "as" {
			out = append(out, w)
		}
		prev = w
	}
	return out
}

// EffectWrite is what an effect statement writes (SPEC §6): op insert, update or delete of table, with the columns it sets
// (the set list of an update, the column list of an insert); or op lock, a select … for update of the rows of table.
type EffectWrite struct {
	Query   string   `json:"query"`
	Op      string   `json:"op" enum:"insert,update,delete,lock"`
	Table   string   `json:"table"`
	Columns []string `json:"columns" doc:"Columns it sets; empty for a delete, a lock, or an insert of every column"`
}

var (
	dml      = regexp.MustCompile(`(?is)^\s*(insert\s+into|update|delete\s+from)\s+(?:only\s+)?(?:public\.)?"?(\w+)"?`)
	lockFrom = regexp.MustCompile(`(?is)\bfrom\s+(?:only\s+)?(?:public\.)?"?(\w+)"?`)
	setWord  = regexp.MustCompile(`(?i)\bset\b`)
	setEnd   = regexp.MustCompile(`(?i)^(?:from|where|returning)\b`)
)

// parseWrite reads what the effect statement text of query writes; false for a statement that is none of these.
func parseWrite(query, text string) (EffectWrite, bool) {
	t := noise.ReplaceAllString(text, " ")
	if strings.HasPrefix(strings.ToLower(strings.TrimSpace(t)), "select") {
		m := lockFrom.FindStringSubmatch(t)
		if m == nil {
			return EffectWrite{}, false
		}
		return EffectWrite{Query: query, Op: "lock", Table: m[1], Columns: []string{}}, true
	}
	m := dml.FindStringSubmatchIndex(t)
	if m == nil {
		return EffectWrite{}, false
	}
	w := EffectWrite{Query: query, Op: strings.ToLower(strings.Fields(t[m[2]:m[3]])[0]), Table: t[m[4]:m[5]], Columns: []string{}}
	rest := t[m[1]:]
	switch w.Op {
	case "insert":
		if r := strings.TrimSpace(rest); strings.HasPrefix(r, "(") {
			w.Columns = word.FindAllString(r[:strings.IndexByte(r, ')')], -1)
		}
	case "update":
		if s := setWord.FindStringIndex(rest); s != nil {
			for _, item := range topLevel(rest[s[1]:]) {
				lhs, _, _ := strings.Cut(item, "=")
				w.Columns = append(w.Columns, word.FindAllString(lhs, -1)...)
			}
		}
	}
	return w, true
}

// topLevel splits the set list starting s at its commas outside parentheses, up to the from, where or returning that
// ends it.
func topLevel(s string) []string {
	var items []string
	depth, start := 0, 0
	for i := 0; i < len(s); i++ {
		switch c := s[i]; {
		case c == '(':
			depth++
		case c == ')':
			depth--
		case c == ',' && depth == 0:
			items, start = append(items, s[start:i]), i+1
		case depth == 0 && (i == 0 || !isWord(s[i-1])) && setEnd.MatchString(s[i:]):
			return append(items, s[start:i])
		}
	}
	return append(items, s[start:])
}

func isWord(c byte) bool {
	return c == '_' || c >= '0' && c <= '9' || c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z'
}
