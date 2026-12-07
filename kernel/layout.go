package kernel

import (
	"fmt"
	"io/fs"
	"path"
	"slices"
	"strings"
)

// moduleFiles are the files of every module (SPEC §3); its only other files are in adapters/, one per job, and assets/.
var moduleFiles = []string{"module.go", "schema.sql", "queries.sql", "cases.sql"}

// CheckLayout lists the violations of the layout of SPEC §3 in repo, the repository root: a module file outside
// moduleFiles, adapters/ and assets/; a file of adapters/ named after no job of its module; a job of a module without
// its file adapters/<job>.go; a _test.go outside test/.
func (s *Static) CheckLayout(repo fs.FS) []string {
	var p []string
	mods := map[string]bool{}
	for _, m := range s.Modules[1:] { // after Core
		mods[m.Name] = true
		p = append(p, s.checkModule(repo, m.Name)...)
	}
	entries, err := fs.ReadDir(repo, "modules")
	if err != nil {
		p = append(p, err.Error())
	}
	for _, e := range entries {
		if !e.IsDir() || !mods[e.Name()] {
			p = append(p, fmt.Sprintf("modules/%s: not a module of the build", e.Name()))
		}
	}
	err = fs.WalkDir(repo, ".", func(name string, d fs.DirEntry, err error) error {
		switch {
		case err != nil:
			return err
		case d.IsDir() && name != "." && (strings.HasPrefix(d.Name(), ".") || d.Name() == "node_modules"):
			return fs.SkipDir
		case !d.IsDir() && strings.HasSuffix(name, "_test.go") && !strings.HasPrefix(name, "test/"):
			p = append(p, name+": a Go test is in test/")
		}
		return nil
	})
	if err != nil {
		p = append(p, err.Error())
	}
	return p
}

// checkModule checks the files of modules/<name> against the jobs the module declares.
func (s *Static) checkModule(repo fs.FS, name string) []string {
	var p []string
	dir := path.Join("modules", name)
	entries, err := fs.ReadDir(repo, dir)
	if err != nil {
		return []string{err.Error()}
	}
	has := map[string]bool{}
	for _, e := range entries {
		has[e.Name()] = true
		switch {
		case e.IsDir() && (e.Name() == "adapters" || e.Name() == "assets"):
		case !e.IsDir() && slices.Contains(moduleFiles, e.Name()):
		default:
			p = append(p, fmt.Sprintf("%s/%s: not a module file (%s, adapters/, assets/)", dir, e.Name(), strings.Join(moduleFiles, ", ")))
		}
	}
	for _, f := range moduleFiles {
		if !has[f] {
			p = append(p, fmt.Sprintf("%s: missing %s", dir, f))
		}
	}
	jobs := map[string]bool{}
	for _, j := range s.Jobs {
		if j.Module == name {
			jobs[j.Kind+".go"] = true
		}
	}
	adapters, _ := fs.ReadDir(repo, path.Join(dir, "adapters"))
	files := map[string]bool{}
	for _, e := range adapters {
		files[e.Name()] = true
		if e.IsDir() || !jobs[e.Name()] {
			p = append(p, fmt.Sprintf("%s/adapters/%s: no job %s in module %s", dir, e.Name(), strings.TrimSuffix(e.Name(), ".go"), name))
		}
	}
	for _, f := range sortedKeys(jobs) {
		if !files[f] {
			p = append(p, fmt.Sprintf("%s: job %s has no file adapters/%s", dir, strings.TrimSuffix(f, ".go"), f))
		}
	}
	return p
}
