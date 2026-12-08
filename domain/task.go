package domain

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Table("task", kernel.Read(kernel.Any), kernel.Write("master_data"), kernel.Group("master_data"), kernel.Icon("tag"))
})
