package domain

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Table("company", kernel.Read(kernel.Any), kernel.Write("master_data"), kernel.Group("master_data"), kernel.Icon("building-bank"))
	r.Table("period_lock", kernel.ChildOf("company", "company_id"), kernel.Read("period_lock"), kernel.Write("period_lock"), kernel.Label("date_from"))
})
