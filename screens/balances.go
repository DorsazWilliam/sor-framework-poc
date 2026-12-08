package screens

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Screen(kernel.Screen{ID: "balances", Group: "time", Icon: "scales", Views: []string{"balance"},
		Defaults: map[string]string{"date_from": "$year_start", "date_to": "$today"},
		Wrap: &kernel.Wrap{Agg: kernel.Sum("carried_min", "due_min", "done_min", "balance_min",
			"vac_carried_min", "vac_available_min", "vac_taken_min", "vac_balance_min")}})
})
