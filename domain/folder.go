package domain

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Table("folder", kernel.Read(kernel.Any), kernel.Write("master_data"), kernel.Group("master_data"), kernel.Icon("folder"))
	r.Table("folder_task", kernel.ChildOf("folder", "folder_id"), kernel.Read(kernel.Any), kernel.Write("master_data"), kernel.Label("task_id"))
})
