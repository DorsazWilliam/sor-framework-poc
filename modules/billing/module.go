// Package billing declares invoices, their invoicing run and the profitability views.
package billing

import (
	"embed"

	"github.com/DorsazWilliam/sor-framework-poc/kernel"
	"github.com/DorsazWilliam/sor-framework-poc/modules/billing/adapters"
)

//go:embed schema.sql
var schema string

// assets are the files the adapters read: invoice.typ, the Typst template of the invoice PDF, reading the invoice
// document from data.json.
//
//go:embed assets
var assets embed.FS

// Module is the billing module.
var Module = kernel.Module{Name: "billing", Schema: schema, Register: func(r *kernel.Registry) {
	r.Table("invoice", kernel.Read("invoice"), kernel.Write("invoice"), kernel.Guarded("invoiced_at", "invoiced_by", "pdf_file_id"))

	r.Action("invoice", "editable", "is_draft")
	r.Action("invoice", "deletable", "is_draft")
	r.Action("invoice", "invoiceable", "is_draft", "has_activities")
	r.Action("invoice", "billed", "is_invoiced", "has_activities")
	r.Action("invoice", "revertible", "is_invoiced", "not_exported")
	r.Action("invoice", "exportable", "is_invoiced", "not_exported")

	r.Command("invoice.mark_invoiced", kernel.On("invoice"), kernel.When("invoiceable"), kernel.Ensure("billed"), kernel.Needs("invoice_state"),
		kernel.Effect("InvoiceLockActivities", "InvoiceStampActivities", "InvoiceStampExpenses", "InvoiceMarkInvoiced"))
	r.Command("invoice.back_to_draft", kernel.On("invoice"), kernel.When("revertible"), kernel.Needs("invoice_state"),
		kernel.Effect("InvoiceClearExpenses", "InvoiceClearActivities", "InvoiceBackToDraft"))
	r.Command("invoice.print", kernel.On("invoice"), kernel.Needs("invoice"))
	r.Job("invoice.render", adapters.InvoiceRender(assets))
	r.Reaction("invoice.print", "invoice.render")
	r.Command("invoice.attach_pdf", kernel.On("invoice"), kernel.Effect("InvoiceAttachPdf"), kernel.Needs("invoice"))
	r.Run("invoice.run", "invoice_run_candidates", "invoice.create", kernel.Needs("invoice"))
	r.Command("delivery.retry", kernel.Needs("invoice"))

	r.GroupIcon("analysis", "data-trending")
	r.GroupIcon("billing", "document-text")
	r.Screen(kernel.Screen{ID: "profitability", Group: "analysis", Icon: "data-trending", Views: []string{"profitability_cost", "profitability"},
		Defaults: map[string]string{"date_from": "$year_start", "date_to": "$today"},
		Wrap: &kernel.Wrap{Group: []kernel.GroupBy{{Col: "project_id"}}, Agg: kernel.Sum("duration_min", "billed_min", "services_amount", "expense_billed_amount",
			"expense_user_amount", "realized_amount", "invoiced_amount", "balance_amount", "counted_min", "cost_amount", "services_margin_amount",
			"balance_margin_amount")}})
	r.Screen(kernel.Screen{ID: "invoicing", Group: "billing", Icon: "document-text", Views: []string{"invoice"}, Table: "invoice",
		Commands: []string{"invoice.run", "invoice.mark_invoiced", "invoice.back_to_draft", "invoice.print", "invoice.export"},
		Wrap:     &kernel.Wrap{Sort: []kernel.Sort{{Col: "id", Dir: "desc"}}},
		Children: []kernel.Screen{
			{ID: "invoice_activity", Views: []string{"invoice_activity"}, Link: map[string]string{"invoice_id": "id"},
				Wrap: &kernel.Wrap{Agg: kernel.Sum("duration_min", "billed_min", "amount")}},
			{ID: "invoice_export", Views: []string{"accounting_export"}, Commands: []string{"delivery.retry"}, Link: map[string]string{"invoice_id": "id"}},
			{ID: "invoice_pdf", Component: "pdf", Views: []string{"invoice"}, Link: map[string]string{"id": "id"}},
		}})
	r.Budget("B2", 120, "browser", "screen invoicing")
	r.Budget("B11", 1500, "browser", "saved invoice_pdf")
}}
