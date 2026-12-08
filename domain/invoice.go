package domain

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strconv"

	"github.com/DorsazWilliam/sor-framework-poc/kernel"
	"github.com/DorsazWilliam/sor-framework-poc/services/render"
)

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Table("invoice", kernel.Read("invoice"), kernel.Write("invoice"), kernel.Guarded("pdf_file_id"))

	r.Action("invoice", "editable", "is_draft")
	r.Action("invoice", "deletable", "is_draft")
	r.Action("invoice", "invoiceable", "is_draft", "has_activities")
	r.Action("invoice", "billed", "is_invoiced", "has_activities")
	r.Action("invoice", "revertible", "is_invoiced", "not_exported")
	r.Action("invoice", "exportable", "is_invoiced", "not_exported")

	// Invoicing stamps the invoice, its activities and their expenses (MODEL §1): who and when, the values observed.
	r.Command("invoice.mark_invoiced", kernel.On("invoice"), kernel.When("invoiceable"), kernel.Ensure("billed"), kernel.Permission("invoice_state"),
		kernel.Effect("InvoiceLockActivities", "InvoiceStampActivities", "InvoiceStampExpenses", "InvoiceMarkInvoiced"),
		kernel.Stamps("invoice", "invoiced_at", "invoiced_by"),
		kernel.Stamps("activity", "invoice_id", "frozen_rate", "frozen_billed_min", "frozen_amount"),
		kernel.Stamps("expense", "frozen_user_amount", "frozen_billed_amount"))
	r.Command("invoice.back_to_draft", kernel.On("invoice"), kernel.When("revertible"), kernel.Permission("invoice_state"),
		kernel.Effect("InvoiceClearExpenses", "InvoiceClearActivities", "InvoiceBackToDraft"), kernel.Clears("invoice.mark_invoiced"))
	// Printing an invoice renders its PDF.
	r.Command("invoice.print", kernel.On("invoice"), kernel.Permission("invoice"))
	r.Job("invoice.render", renderInvoices)
	r.Reaction("invoice.print", "invoice.render")
	r.Command("invoice.attach_pdf", kernel.On("invoice"), kernel.Effect("InvoiceAttachPdf"), kernel.Permission("invoice"))
	r.Run("invoice.run", "invoice_run_candidates", "invoice.create", kernel.Permission("invoice"))
	r.Command("invoice.export", kernel.On("invoice"), kernel.When("exportable"), kernel.Effect("InvoiceExport"), kernel.Permission("invoice"))
})

// renderInvoices is the job of invoice.print, as its principal: the invoice document rendered by render.PDF with the
// template invoice, stored by its hash and attached by invoice.attach_pdf. The same document gives the same bytes.
func renderInvoices(ctx context.Context, k *kernel.Kernel, job kernel.Job) error {
	var a kernel.ReactionArgs
	if err := json.Unmarshal(job.Args, &a); err != nil {
		return err
	}
	for _, id := range a.IDs {
		body, _ := json.Marshal(map[string]any{"params": map[string]any{"invoice_id": id}})
		out, err := k.View(ctx, job.Principal, "invoice_document", body)
		if err != nil {
			return err
		}
		var docs []struct {
			Document json.RawMessage `json:"document"`
		}
		if err := json.Unmarshal(out, &docs); err != nil || len(docs) != 1 {
			return fmt.Errorf("invoice %d: no document", id)
		}
		pdf, err := render.PDF(ctx, "invoice", docs[0].Document)
		if err != nil {
			return err
		}
		file, err := k.PutFile(ctx, pdf, "invoice-"+strconv.FormatInt(id, 10)+".pdf", "application/pdf")
		if err != nil {
			return err
		}
		body, _ = json.Marshal(map[string]any{"ids": []int64{id}, "pdf_file_id": file})
		if _, err := k.Call(ctx, job.Principal, "invoice.attach_pdf", body); err != nil {
			if pr := (*kernel.Problem)(nil); errors.As(err, &pr) {
				return nil // the invoice is gone or out of reach: nothing to attach
			}
			return err
		}
	}
	return nil
}
