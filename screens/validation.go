package screens

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Screen(kernel.Screen{ID: "validation", Group: "time", Icon: "task-list-square-ltr", Views: []string{"activity_team"},
		Defaults: map[string]string{"date_from": "$days(-90)", "date_to": "$today"}, Table: "activity",
		Commands: []string{"activity.validate"},
		Wrap: &kernel.Wrap{Filter: []kernel.Filter{{Action: "validatable"}}, Sort: []kernel.Sort{{Col: "date", Dir: "desc"}, {Col: "id", Dir: "desc"}},
			Agg: activityTotals},
		Children: []kernel.Screen{expenses, classes}})
})
