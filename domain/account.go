package domain

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Table("account", kernel.Read(kernel.Any), kernel.Write("master_data"), kernel.Group("master_data"), kernel.Icon("building"))
	r.Command("account.upsert_from_accounting", kernel.On("account"), kernel.Rootless(), kernel.Effect("AccountUpsertFromAccounting"),
		kernel.Permission("accounting_sync"))
})
