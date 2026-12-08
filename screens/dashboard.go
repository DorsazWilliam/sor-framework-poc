package screens

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

// The default dashboard: tiles over views of time, invoicing, deliveries and profitability.
var _ = kernel.Declare(func(r *kernel.Registry) {
	count := kernel.Agg{Col: "id", Fn: "count"}
	byPeriod := func(col, by string) []kernel.GroupBy { return []kernel.GroupBy{{Col: col, By: by}} }
	top := func(group, col string) *kernel.Wrap {
		return &kernel.Wrap{Group: []kernel.GroupBy{{Col: group}}, Agg: kernel.Sum(col), Sort: []kernel.Sort{{Col: "sum_" + col, Dir: "desc"}}, Limit: 10}
	}
	r.Screen(kernel.Screen{ID: "dashboard", Group: "analysis", Icon: "board", Component: "dashboard",
		Defaults: map[string]string{"date_from": "$year_start", "date_to": "$today", "user_id": "$self"},
		Tiles: []kernel.Tile{
			{Title: "tile.to_validate", View: "activity_team", Form: "number", Span: 1, Link: "validation",
				Wrap: &kernel.Wrap{Filter: []kernel.Filter{{Action: "validatable"}}, Agg: []kernel.Agg{count}}},
			{Title: "tile.draft_invoices", View: "invoice", Form: "number", Span: 1, Link: "invoicing",
				Wrap: &kernel.Wrap{Filter: []kernel.Filter{{Col: "is_draft", Op: "eq", Value: true}}, Agg: append([]kernel.Agg{count}, kernel.Sum("total_amount")...)}},
			{Title: "tile.failed_exports", View: "connection_delivery", Form: "number", Span: 1, Link: "accounting",
				Wrap: &kernel.Wrap{Filter: []kernel.Filter{{Col: "state", Op: "eq", Value: "failed"}}, Agg: []kernel.Agg{count}}},
			{Title: "tile.hours_by_week", View: "timesheet_day", Form: "bar", Target: true, Span: 2,
				Wrap: &kernel.Wrap{Group: byPeriod("date", "week"), Agg: kernel.Sum("done_min", "due_min"), Sort: []kernel.Sort{{Col: "date_week", Dir: "asc"}}}},
			{Title: "tile.hours_by_kind", View: "activity_grid", Form: "donut", Span: 2,
				Wrap: &kernel.Wrap{Group: []kernel.GroupBy{{Col: "kind"}}, Agg: kernel.Sum("duration_min")}},
			{Title: "tile.hours_by_day", View: "timesheet_day", Form: "heatmap", Span: 4,
				Wrap: &kernel.Wrap{Group: byPeriod("date", "day"), Agg: kernel.Sum("done_min"), Sort: []kernel.Sort{{Col: "date_day", Dir: "asc"}}, Limit: 366}},
			{Title: "tile.revenue_by_month", View: "revenue", Form: "bar", Span: 2,
				Wrap: &kernel.Wrap{Group: byPeriod("date", "month"), Agg: kernel.Sum("realized_amount", "invoiced_amount"), Sort: []kernel.Sort{{Col: "date_month", Dir: "asc"}}}},
			{Title: "tile.unbilled_by_project", View: "profitability", Form: "bar", Horizontal: true, Span: 2, Link: "profitability",
				Wrap: top("project_id", "balance_amount")},
			{Title: "tile.budget_by_folder", View: "folder_budget", Form: "progress", Span: 2,
				Wrap: &kernel.Wrap{Group: []kernel.GroupBy{{Col: "folder_id"}}, Agg: kernel.Sum("spent_min", "estimated_min"),
					Sort: []kernel.Sort{{Col: "sum_spent_min", Dir: "desc"}}, Limit: 10}},
			{Title: "tile.margin_by_project", View: "profitability_cost", Form: "bar", Horizontal: true, Span: 2, Link: "profitability",
				Wrap: top("project_id", "services_margin_amount")},
		}})
})
