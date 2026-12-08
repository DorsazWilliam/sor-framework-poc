package screens

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var (
	// activityTotals are the sums of an activity list.
	activityTotals = kernel.Sum("duration_min", "billed_min", "counted_min", "amount")
	// expenses and classes are the tabs of an activity on the screens that list activities.
	expenses = kernel.Screen{ID: "activity_expense", Views: []string{"expense_by_activity"}, Table: "expense",
		Commands: []string{"expense.attach_receipt"}, Link: map[string]string{"activity_id": "id"}}
	classes = kernel.Screen{ID: "activity_class", Views: []string{"activity_class"}, Link: map[string]string{"activity_id": "id"}}
)

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Screen(kernel.Screen{ID: "activities", Group: "time", Icon: "text-bullet-list-ltr", Views: []string{"activity_grid"},
		Defaults: map[string]string{"date_from": "$month_start", "date_to": "$today"}, Table: "activity",
		Commands: []string{"activity.validate", "activity.unvalidate"},
		Wrap:     &kernel.Wrap{Sort: []kernel.Sort{{Col: "date", Dir: "desc"}, {Col: "id", Dir: "desc"}}, Agg: activityTotals},
		Children: []kernel.Screen{expenses, classes}})
	r.Budget("B2", 120, "browser", "screen activities")
	r.Budget("B9", 120, "browser", "screen activities")
})
