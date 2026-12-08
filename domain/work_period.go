package domain

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Table("work_period", kernel.Anchor("user_id", "user"), kernel.Read(kernel.Any), kernel.Write("master_data"), kernel.Group("master_data"),
		kernel.Label("valid_from"), kernel.Icon("calendar-clock"))
})
