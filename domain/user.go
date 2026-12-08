// Package domain declares the aggregates of the application, one file per root (SPEC §3): its tables, projection,
// actions, commands, views, jobs and reactions; its SQL is in the .sql file of the same name.
package domain

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Table("user", kernel.Read(kernel.Any), kernel.Write("master_data"), kernel.Group("master_data"), kernel.Icon("person"))
	r.Ref("principal_id", "user")
	r.Ref("for_id", "user")
	r.Ref("owner_id", "user")
})
