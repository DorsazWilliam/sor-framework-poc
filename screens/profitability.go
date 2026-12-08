package screens

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Screen(kernel.Screen{ID: "profitability", Group: "analysis", Icon: "data-trending", Views: []string{"profitability_cost", "profitability"},
		Defaults: map[string]string{"date_from": "$year_start", "date_to": "$today"},
		Wrap: &kernel.Wrap{Group: []kernel.GroupBy{{Col: "project_id"}}, Agg: kernel.Sum("duration_min", "billed_min", "services_amount", "expense_billed_amount",
			"expense_user_amount", "realized_amount", "invoiced_amount", "balance_amount", "counted_min", "cost_amount", "services_margin_amount",
			"balance_margin_amount")}})
})
