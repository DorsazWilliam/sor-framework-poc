// Package sor is the build: its subjects (SPEC §3), the generation steps (schema, sqlc manifest, then the static check)
// and the embedded labels.
package sor

import (
	"embed"
	"io/fs"

	_ "github.com/DorsazWilliam/sor-framework-poc/domain"
	"github.com/DorsazWilliam/sor-framework-poc/kernel"
	_ "github.com/DorsazWilliam/sor-framework-poc/platform"
	_ "github.com/DorsazWilliam/sor-framework-poc/screens"
)

//go:generate go run ./cmd/sor schema
//go:generate docker run --rm -v $PWD:/src -w /src sqlc/sqlc:1.31.1 generate
//go:generate go run ./cmd/sor check --static

//go:embed platform/*.sql domain/*.sql views/*.sql
var sql embed.FS

// Subjects are the subjects of the build: the SQL files of platform/, domain/ and views/ with the declarations of the
// Go files of platform/, domain/ and screens/.
var Subjects = kernel.Subjects(sql)

//go:embed labels/*.json
var labels embed.FS

// Labels holds labels/<lang>.json.
var Labels, _ = fs.Sub(labels, "labels")
