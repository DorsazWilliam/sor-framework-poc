package domain

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Table("cost_rate", kernel.Read("cost"), kernel.Write("cost"), kernel.Group("master_data"), kernel.Label("valid_from"), kernel.Icon("money-calculator"))
})
