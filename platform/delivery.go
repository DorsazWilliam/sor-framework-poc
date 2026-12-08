package platform

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	sync := []kernel.TableOpt{kernel.Read("accounting_sync"), kernel.Write("accounting_sync")}
	r.Table("delivery", sync...)
	r.Table("delivery_result", sync...)
	r.Command("delivery.retry", kernel.Permission("invoice"))
})
