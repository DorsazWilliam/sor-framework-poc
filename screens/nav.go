// Package screens declares the screens of the application, one file per screen (SPEC §19), and the navigation.
package screens

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

// The navigation: the order of the screens, the generic screens of tables included, and the icon of each group.
var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Nav("calendar", "validation", "activities", "balances", "locks", "profitability", "invoicing", "accounting", "dashboard")
	r.Nav("company", "user", "user_group", "account", "project", "folder", "task", "user_task_rate", "work_period", "cost_rate",
		"public_holiday", "hour_class", "expense_type")
	r.GroupIcon("time", "clock")
	r.GroupIcon("analysis", "data-trending")
	r.GroupIcon("billing", "document-text")
	r.GroupIcon("system", "settings")
	r.GroupIcon("master_data", "database")
})
