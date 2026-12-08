package screens

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Screen(kernel.Screen{ID: "locks", Group: "time", Icon: "lock-closed", Views: []string{"period_lock"}, Table: "period_lock",
		Wrap: &kernel.Wrap{Sort: []kernel.Sort{{Col: "date_from", Dir: "desc"}}}})
	r.Budget("B2", 120, "browser", "screen locks")
})
