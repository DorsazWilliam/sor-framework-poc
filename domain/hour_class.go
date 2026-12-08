package domain

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Table("hour_class", kernel.Read(kernel.Any), kernel.Write("master_data"), kernel.Group("master_data"), kernel.Label("label"),
		kernel.Icon("weather-moon"))
	r.Table("hour_class_slot", kernel.ChildOf("hour_class", "hour_class_id"), kernel.Read(kernel.Any), kernel.Write("master_data"),
		kernel.Label("span_tod"))
})
