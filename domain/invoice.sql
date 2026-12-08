create type invoice_state as enum ('draft', 'invoiced');
comment on type invoice_state is 'State of an invoice: draft (its activities are candidates) or invoiced (its activities and their expenses stamped).';

create table invoice (
    id bigint generated always as identity primary key,
    project_id bigint not null references project,
    date_from date not null,
    date_to date not null,
    invoiced_at timestamptz,
    invoiced_by bigint references "user",
    pdf_file_id bigint references file,
    constraint invoice_dates check (date_from <= date_to),
    constraint invoice_invoiced check ((invoiced_at is null) = (invoiced_by is null))
);
comment on table invoice is 'An invoice of a project over a period.';
comment on column invoice.project_id is 'Project invoiced; the client is the account of the project.';
comment on column invoice.date_from is 'First day of the period.';
comment on column invoice.date_to is 'Last day of the period.';
comment on column invoice.invoiced_at is 'When the invoice was marked invoiced.';
comment on column invoice.invoiced_by is 'Who marked the invoice invoiced.';
comment on column invoice.pdf_file_id is 'Last PDF rendered.';
create index invoice_project on invoice (project_id, date_from);

alter table activity add constraint activity_invoice_id_fkey foreign key (invoice_id) references invoice;

create view billable_activity as
select a.id as activity_id, a.folder_id, a.date
from activity a
where a.invoice_id is null and a.task_id = any(array(select t.id from task t where t.billing <> 'never'));
comment on view billable_activity is 'Activities an invoice can take: not invoiced, their task billed (not never). One relation, so that a join drives it by its keys.';
comment on column billable_activity.activity_id is 'Activity.';
comment on column billable_activity.folder_id is 'Folder of the activity.';
comment on column billable_activity.date is 'Date of the activity.';

create view invoice_item as
select a.invoice_id, a.id as activity_id
from activity a
where a.invoice_id is not null
union all
select i.id, b.activity_id
from invoice i
join folder f on f.project_id = i.project_id
join billable_activity b on b.folder_id = f.id and b.date between i.date_from and i.date_to
where i.invoiced_at is null;
comment on view invoice_item is 'Activities of an invoice: those stamped with it once invoiced; while draft, the billable activities of its project and period.';
comment on column invoice_item.invoice_id is 'Invoice.';
comment on column invoice_item.activity_id is 'Activity.';

create view invoice_p as
select q.id, q.project_id, q.date_from, q.date_to, q.invoiced_at, q.invoiced_by, q.pdf_file_id, q.account_id,
       (case when q.invoiced_at is null then 'draft' else 'invoiced' end)::invoice_state as state,
       q.activity_count, q.billed_min, q.services_amount, q.expenses_amount,
       q.services_amount + q.expenses_amount as total_amount,
       coalesce(q.last_export, 'none') as export_state,
       q.invoiced_at is null as is_draft,
       q.invoiced_at is not null as is_invoiced,
       q.activity_count > 0 as has_activities,
       q.last_export is null as not_exported
from (
    select i.*, p.account_id, t.activity_count, t.billed_min, t.services_amount, t.expenses_amount,
           (select s.state from delivery_state s where s.root_table = 'invoice' and s.root_id = i.id order by s.delivery_id desc limit 1) as last_export
    from invoice i
    left join project p on p.id = i.project_id
    left join lateral (
        select count(*) as activity_count, coalesce(sum(x.billed_min), 0) as billed_min, coalesce(sum(x.amount), 0) as services_amount,
               coalesce(sum(x.expenses_amount), 0) as expenses_amount
        from (
            select a.frozen_billed_min as billed_min, a.frozen_amount as amount,
                   (select sum(e.frozen_billed_amount) from expense e where e.activity_id = a.id) as expenses_amount
            from activity a
            where a.invoice_id = i.id
            union all
            select a.billed_min, a.amount, (select sum(e.billed_amount) from expense_p e where e.activity_id = a.id)
            from activity_p a
            where i.invoiced_at is null and a.id = any(array(select l.activity_id from invoice_item l where l.invoice_id = i.id))
        ) x
    ) t on true
) q;
comment on view invoice_p is 'Projection of invoice: client, state, totals of its activities and expenses, export state and conditions.';
comment on column invoice_p.account_id is 'Client: the account of the project.';
comment on column invoice_p.state is 'Draft or invoiced.';
comment on column invoice_p.activity_count is 'Number of activities: stamped with it once invoiced (their frozen values summed), candidates while draft.';
comment on column invoice_p.billed_min is 'Billed duration of its activities.';
comment on column invoice_p.services_amount is 'Amount of its activities.';
comment on column invoice_p.expenses_amount is 'Amount billed of the expenses of its activities.';
comment on column invoice_p.total_amount is 'Services plus expenses.';
comment on column invoice_p.export_state is 'State of the last export to the accounting system.';
comment on column invoice_p.is_draft is 'Draft.';
comment on column invoice_p.is_invoiced is 'Invoiced.';
comment on column invoice_p.has_activities is 'Has at least one activity.';
comment on column invoice_p.not_exported is 'Never sent to the accounting system.';

create view invoice_document as
select i.id as invoice_id,
       jsonb_build_object(
           'epoch', extract(epoch from coalesce(i.invoiced_at, i.date_to::timestamptz))::bigint,
           'invoice', jsonb_build_object('id', i.id, 'state', i.state, 'date_from', i.date_from, 'date_to', i.date_to,
                                         'invoiced_on', i.invoiced_at::date),
           'company', jsonb_build_object('name', c.name, 'address', c.address, 'vat_no', c.vat_no, 'currency', c.currency),
           'account', jsonb_build_object('external_id', a.external_id, 'name', a.name, 'address', a.address),
           'project', jsonb_build_object('external_id', p.external_id, 'name', p.name),
           'lines', (select coalesce(jsonb_agg(jsonb_build_object('date', x.date, 'user', u.name, 'task', t.name, 'folder', f.name,
                                                                  'description', x.description, 'minutes', x.billed_min, 'rate', x.rate, 'amount', x.amount)
                                               order by x.date, x.start_tod, x.id), '[]')
                     from activity_p x
                     join "user" u on u.id = x.user_id
                     join task t on t.id = x.task_id
                     join folder f on f.id = x.folder_id
                     where x.id = any(array(select l.activity_id from invoice_item l where l.invoice_id = i.id))),
           'expenses', (select coalesce(jsonb_agg(jsonb_build_object('date', x.date, 'user', u.name, 'type', et.name, 'quantity', e.quantity,
                                                                     'amount', e.billed_amount)
                                                  order by x.date, e.id), '[]')
                        from expense_p e
                        join activity x on x.id = e.activity_id
                        join expense_type et on et.id = e.expense_type_id
                        join "user" u on u.id = x.user_id
                        where e.activity_id = any(array(select l.activity_id from invoice_item l where l.invoice_id = i.id)) and e.billed_amount <> 0),
           'totals', jsonb_build_object('minutes', i.billed_min, 'services', i.services_amount, 'expenses', i.expenses_amount,
                                        'total', i.total_amount)
       ) as document
from invoice_p i
left join project p on p.id = i.project_id
left join account a on a.id = p.account_id
left join company c on c.id = 1;
comment on view invoice_document is 'The document of an invoice, as JSON: company, client, project, period, activity lines, expense lines and totals. Input of the PDF.';
comment on column invoice_document.invoice_id is 'Invoice.';
comment on column invoice_document.document is 'The document.';

create view invoice_line as
select i.id as invoice_id, l.id, l.expense, l.date, a.external_id as account_external_id, p.external_id as project_external_id,
       l.user_name, l.task_name, l.description, l.minutes, l.rate, l.amount
from invoice i
left join project p on p.id = i.project_id
left join account a on a.id = p.account_id
cross join lateral (
    select x.id, false as expense, x.date, u.name as user_name, t.name as task_name, x.description, x.billed_min as minutes, x.rate, x.amount
    from activity_p x
    join "user" u on u.id = x.user_id
    join task t on t.id = x.task_id
    where x.id = any(array(select l.activity_id from invoice_item l where l.invoice_id = i.id))
    union all
    select x.id, true, y.date, u.name, et.name, null as description, null as minutes, null as rate, x.billed_amount
    from expense_p x
    join activity y on y.id = x.activity_id
    join "user" u on u.id = y.user_id
    join expense_type et on et.id = x.expense_type_id
    where x.activity_id = any(array(select l.activity_id from invoice_item l where l.invoice_id = i.id))
) l;
comment on view invoice_line is 'Lines of an invoice: one per activity, then one per expense of its activities; what an external system takes of it.';
comment on column invoice_line.invoice_id is 'Invoice.';
comment on column invoice_line.id is 'Activity, or expense.';
comment on column invoice_line.expense is 'An expense line.';
comment on column invoice_line.date is 'Date of the activity.';
comment on column invoice_line.account_external_id is 'Id of the client in the accounting system.';
comment on column invoice_line.project_external_id is 'Id of the project in the accounting system.';
comment on column invoice_line.user_name is 'Name of the user of the activity.';
comment on column invoice_line.task_name is 'Name of the task, or of the type of expense.';
comment on column invoice_line.description is 'Description of the activity.';
comment on column invoice_line.minutes is 'Billed duration of the activity.';
comment on column invoice_line.rate is 'Hourly rate of the activity.';
comment on column invoice_line.amount is 'Amount of the activity, or amount billed of the expense.';

-- name: InvoiceDocument :one
-- The JSON document of an invoice: company, client, project, period, lines, expenses, totals.
-- @anchor none
-- @permission invoice
select d.invoice_id, d.document
from invoice_document d
where d.invoice_id = @invoice_id;

-- name: InvoiceLockActivities :exec
-- Locks the candidate activities of draft invoices, by id: the following statements stamp these only.
select a.id from activity a
where a.id = any(array(select l.activity_id from invoice_item l where l.invoice_id = any(@ids::bigint[])))
order by a.id
for update;

-- name: InvoiceStampActivities :exec
-- Stamps each locked activity with its invoice and the rate, billed duration and amount of its projection.
update activity a set invoice_id = i.id,
       (frozen_rate, frozen_billed_min, frozen_amount) = (select p.rate, p.billed_min, p.amount from activity_p p where p.id = a.id)
from invoice i
join folder f on f.project_id = i.project_id
where i.id = any(@ids::bigint[]) and a.folder_id = f.id and a.date between i.date_from and i.date_to and a.id = any(@locked::bigint[]);

-- name: InvoiceStampExpenses :exec
-- Stamps the expenses of the locked activities with the amounts of their projection.
update expense e set (frozen_user_amount, frozen_billed_amount) = (select x.user_amount, x.billed_amount from expense_p x where x.id = e.id)
where e.activity_id = any(@locked::bigint[]);

-- name: InvoiceMarkInvoiced :exec
-- Marks invoices invoiced by the principal, now.
update invoice set invoiced_at = sor_now(), invoiced_by = @self where id = any(@ids::bigint[]);

-- name: InvoiceClearExpenses :exec
-- Clears the stamps of the expenses of the activities of invoices.
update expense set frozen_user_amount = null, frozen_billed_amount = null
where activity_id = any(array(select a.id from activity a where a.invoice_id = any(@ids::bigint[])));

-- name: InvoiceClearActivities :exec
-- Clears the stamps of the activities of invoices.
update activity set invoice_id = null, frozen_rate = null, frozen_billed_min = null, frozen_amount = null
where invoice_id = any(@ids::bigint[]);

-- name: InvoiceBackToDraft :exec
-- Returns invoices to draft.
update invoice set invoiced_at = null, invoiced_by = null where id = any(@ids::bigint[]);

-- name: InvoiceAttachPdf :exec
-- Attaches the rendered PDF to invoices.
update invoice set pdf_file_id = @pdf_file_id where id = any(@ids::bigint[]);

-- name: InvoiceExport :exec
-- Writes the delivery of the lines of each invoice to the accounting connection: the rows of invoice_line, as JSON,
-- which the connector of the connection translates.
insert into delivery (connection_id, path, content_type, body, root_table, root_id, principal_id)
select c.id, 'invoice_line', 'application/json',
       (select coalesce(jsonb_agg(to_jsonb(l) order by l.date, l.expense, l.id), '[]') from invoice_line l where l.invoice_id = i.id)::text,
       'invoice', i.id, @self
from invoice i
join connection c on c.kind = 'accounting'
where i.id = any(@ids::bigint[]);
