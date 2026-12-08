package screens

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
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
})
