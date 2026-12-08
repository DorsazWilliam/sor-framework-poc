package domain

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Table("public_holiday", kernel.Read(kernel.Any), kernel.Write("master_data"), kernel.Group("master_data"), kernel.Label("label"),
		kernel.Icon("calendar-star"))
})
