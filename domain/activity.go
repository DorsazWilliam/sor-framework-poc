package domain

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"

	"github.com/DorsazWilliam/sor-framework-poc/kernel"
	"github.com/DorsazWilliam/sor-framework-poc/services/ocr"
)

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Table("activity", kernel.Under("company"), kernel.Anchor("user_id", "user"), kernel.Read("activity"), kernel.Write("activity"),
		kernel.Guarded("validated_by", "validated_at", "invoice_id", "frozen_rate", "frozen_billed_min", "frozen_amount"), kernel.Label("description"), kernel.SubjectColumn("task_id"))
	r.Table("expense", kernel.ChildOf("activity", "activity_id"), kernel.Read("expense"), kernel.Write("expense"),
		kernel.Guarded("receipt_file_id", "ocr_amount", "frozen_user_amount", "frozen_billed_amount"), kernel.Label("expense_type_id"))

	r.Action("activity", "editable", "not_locked", "not_invoiced", "not_validated", "entry_open", "task_allowed")
	r.Action("activity", "deletable", "not_locked", "not_invoiced", "not_validated")
	r.Action("activity", "validatable", "to_validate", "not_validated")
	r.Action("activity", "unvalidatable", "is_validated", "not_invoiced")

	r.Command("activity.validate", kernel.On("activity"), kernel.When("validatable"), kernel.Effect("ActivityValidate"),
		kernel.Needs("validation"), kernel.Reach("team"))
	r.Command("activity.unvalidate", kernel.On("activity"), kernel.When("unvalidatable"), kernel.Effect("ActivityUnvalidate"),
		kernel.Needs("validation"), kernel.Reach("team"))
	r.Command("expense.attach_receipt", kernel.On("expense"), kernel.When("editable"), kernel.Ensure("editable"),
		kernel.Effect("ExpenseAttachReceipt"), kernel.Needs("expense"))
	r.Command("expense.apply_ocr", kernel.On("expense"), kernel.When("editable"), kernel.Effect("ExpenseApplyOcr"), kernel.Needs("ocr"))
	// Attaching a receipt reads its amount.
	r.Job("ocr.read", readReceipts, kernel.As("svc-ocr"))
	r.Reaction("expense.attach_receipt", "ocr.read")

	// Budgets of SPEC §23, held by every user's measures (§26): the browser's, from a user action to its marker, and the server's.
	r.Budget("B4", 250, "browser", "command activity.validate")
	r.Budget("S2", 15, "command", "command activity.create", "command activity.update")
	r.Budget("S3", 5, "view", "view timesheet")
	r.Budget("S3", 30, "view", "view activity_grid")
})

// readReceipts is the job reading the receipts of the activities of an expense.attach_receipt: blob → ocr.Amount →
// expense.apply_ocr. A refused or vanished expense ends the job.
func readReceipts(ctx context.Context, k *kernel.Kernel, job kernel.Job) error {
	var a kernel.ReactionArgs
	if err := json.Unmarshal(job.Args, &a); err != nil {
		return err
	}
	body, _ := json.Marshal(map[string]any{"params": map[string]any{"activity_ids": a.IDs}, "limit": 5000})
	out, err := k.View(ctx, job.Principal, "expense_receipt", body)
	if err != nil {
		return err
	}
	var receipts []struct {
		ID   int64  `json:"id"`
		Hash string `json:"hash"`
	}
	if err := json.Unmarshal(out, &receipts); err != nil {
		return err
	}
	for _, r := range receipts {
		img, err := blob(ctx, k, r.Hash)
		if err != nil {
			return err
		}
		amount, ok, err := ocr.Amount(ctx, img)
		if err != nil {
			return err
		}
		if !ok {
			continue
		}
		body, _ := json.Marshal(map[string]any{"ids": []int64{r.ID}, "ocr_amount": json.Number(amount)})
		_, err = k.Call(ctx, job.Principal, "expense.apply_ocr", body)
		if pr := (*kernel.Problem)(nil); errors.As(err, &pr) {
			slog.Info("ocr.read: expense not updated", "expense", r.ID, "code", pr.Code, "conditions", pr.Rejected)
			return nil
		}
		if err != nil {
			return err
		}
	}
	return nil
}

// blob reads the blob of hash from the object storage.
func blob(ctx context.Context, k *kernel.Kernel, hash string) ([]byte, error) {
	b, err := k.Blob(ctx, hash)
	if err != nil {
		return nil, err
	}
	defer b.Close()
	return io.ReadAll(b)
}
