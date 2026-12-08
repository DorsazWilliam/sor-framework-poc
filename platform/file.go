package platform

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Table("file", kernel.Read("master_data"), kernel.Write("master_data"))
})
