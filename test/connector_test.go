package test

import (
	"testing"

	"github.com/DorsazWilliam/sor-framework-poc/connectors/fakeacct"
)

// TestFakeacctOut: the lines of an invoice become the CSV of the fake accounting system: text fields quoted when they
// hold a separator, a quote or a line break, numbers as written, null as empty.
func TestFakeacctOut(t *testing.T) {
	rows := `[{"id": 7, "date": "2026-02-03", "rate": 100.00, "amount": 100.00, "expense": false, "minutes": 60, "task_name": "dev",
	  "user_name": "Finance", "invoice_id": 3, "description": "a; \"b\"", "account_external_id": "A0001", "project_external_id": "P00001"},
	 {"id": 2, "date": "2026-02-03", "rate": null, "amount": 9.50, "expense": true, "minutes": null, "task_name": "km",
	  "user_name": "Finance", "invoice_id": 3, "description": null, "account_external_id": "A0001", "project_external_id": "P00001"}]`
	path, typ, body, err := fakeacct.Out("invoice_line", []byte(rows))
	want := "invoice;account;project;date;user;task;description;minutes;rate;amount\n" +
		"3;A0001;P00001;2026-02-03;Finance;dev;\"a; \"\"b\"\"\";60;100.00;100.00\n" +
		"3;A0001;P00001;2026-02-03;Finance;km;;;;9.50\n"
	if err != nil || path != "/invoices" || typ != "text/csv; charset=utf-8" || string(body) != want {
		t.Fatalf("%s %s %v\n%s", path, typ, err, body)
	}
	if _, _, _, err := fakeacct.Out("other", []byte("[]")); err == nil {
		t.Fatal("a view without translation is translated")
	}
}
