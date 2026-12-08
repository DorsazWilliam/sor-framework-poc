package domain

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Table("user_task_rate", kernel.Read("master_data"), kernel.Write("master_data"), kernel.Group("master_data"), kernel.Label("rate"),
		kernel.Icon("person-money"))
})
