package domain

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Table("project", kernel.Read(kernel.Any), kernel.Write("master_data"), kernel.Group("master_data"), kernel.Icon("briefcase"))
	r.Command("project.upsert_from_accounting", kernel.On("project"), kernel.Rootless(), kernel.Effect("ProjectUpsertFromAccounting"),
		kernel.Permission("accounting_sync"))
	r.Budget("B2", 120, "browser", "screen project")
})
