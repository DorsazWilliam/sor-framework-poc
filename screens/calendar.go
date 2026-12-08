package screens

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Screen(kernel.Screen{ID: "calendar", Group: "time", Icon: "calendar-edit", Component: "calendar", Views: []string{"timesheet", "timesheet_day"},
		Defaults: map[string]string{"user_id": "$self", "date_from": "$today", "date_to": "$today"}, Table: "activity",
		Commands: []string{"activity.create", "activity.update", "activity.delete", "activity.validate"}, Children: []kernel.Screen{expenses, classes}})
	r.Budget("B1", 100, "browser", "screen calendar")
	r.Budget("B3", 50, "browser", "saved calendar")
})
