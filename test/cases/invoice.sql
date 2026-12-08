-- Cases of invoice, its projection and the views over invoices (lines, profitability, revenue, run candidates, exports), run by test/cases_test.go (SPEC §3).
set local sor.now = '2026-03-20 12:00';

create function pg_temp.uid(s text) returns bigint language sql as $$ select id from "user" where subject = s $$;
create function pg_temp.p(d text) returns activity_p language sql as $$ select * from activity_p where description = d $$;
create function pg_temp.inv(d date) returns invoice_p language sql as $$ select * from invoice_p where date_from = d $$;

insert into company overriding system value values (1, 'Test SA');
insert into "user" (subject, name) values ('fin', 'Finance'), ('bob', 'Bob');
insert into task (name, billing, rate) values ('dev', 'always', 100), ('free', 'never', null);
insert into account (external_id, name) values ('A', 'Client');
insert into project (external_id, account_id, name) select 'P1', id, 'Project' from account;
insert into folder (project_id, name, rate) select id, 'F1', 100 from project;
insert into folder_task (folder_id, task_id) select f.id, t.id from folder f, task t;
insert into expense_type (name, by_quantity, unit_price, billing_unit_price, mode) values
    ('meal', false, null, null, 'both'), ('km', true, 0.70, 0.90, 'both'), ('parking', false, null, null, 'user_only');
insert into cost_rate (user_id, valid_from, hourly_cost) values (pg_temp.uid('bob'), '2026-01-01', 60);
insert into activity (user_id, date, start_tod, duration_min, folder_id, task_id, description)
select pg_temp.uid('bob'), v.d::date, 600, v.m, f.id, t.id, v.k
from (values ('a1', '2026-02-03', 60, 'dev'), ('a2', '2026-02-10', 120, 'dev'), ('a3', '2026-03-03', 60, 'dev'), ('n1', '2026-02-05', 60, 'free')) v(k, d, m, t)
join task t on t.name = v.t, folder f;
insert into expense (activity_id, expense_type_id, quantity, amount)
select a.id, t.id, v.q, v.a from (values ('meal', null, 50), ('km', 10, null), ('parking', null, 7)) v(t, q, a)
join expense_type t on t.name = v.t, activity a where a.description = 'a2';

-- Expense amounts by mode.
select pg_temp.eq('expense amounts', (select string_agg(user_amount || '/' || billed_amount, ',' order by id) from expense_p), '50.00/50.00,7.00/9.00,7.00/0');

-- A draft invoice takes the billable activities of its project and period: not invoiced, task billed (n1 is never billed).
insert into invoice (project_id, date_from, date_to) select id, '2026-02-01', '2026-02-28' from project;
select pg_temp.eq('draft', (select row(state, activity_count, billed_min, services_amount, expenses_amount, total_amount, export_state)::text
    from pg_temp.inv('2026-02-01')), '(draft,2,180,300.00,59.00,359.00,none)');
select pg_temp.eq('draft conditions', (select row(is_draft, is_invoiced, has_activities, not_exported)::text from pg_temp.inv('2026-02-01')), '(t,f,t,t)');
create temp table ia as execute invoiceactivity((pg_temp.inv('2026-02-01')).id);
select pg_temp.eq('draft lines', (select string_agg(description, ',' order by description) from ia), 'a1,a2');

-- Marking invoiced: lock the candidates, stamp them and their expenses from the projections, stamp the invoice.
create temp table ids as select array[(pg_temp.inv('2026-02-01')).id] as ids;
select pg_temp.exec(format('create temp table lk as execute invoicelockactivities(%s)', (select quote_literal(ids) from ids)));
create temp table locked as select array_agg(id) as locked from lk;
select pg_temp.exec(format('execute invoicestampactivities(%s, %s)', (select quote_literal(ids) from ids), (select quote_literal(locked) from locked)));
select pg_temp.exec(format('execute invoicestampexpenses(%s)', (select quote_literal(locked) from locked)));
select pg_temp.exec(format('execute invoicemarkinvoiced(%s, %s)', pg_temp.uid('fin'), (select quote_literal(ids) from ids)));
select pg_temp.eq('invoiced', (select row(state, activity_count, services_amount, expenses_amount, total_amount)::text
    from pg_temp.inv('2026-02-01')), '(invoiced,2,300.00,59.00,359.00)');
select pg_temp.eq('invoiced conditions', (select row(is_draft, is_invoiced, has_activities, not_exported)::text from pg_temp.inv('2026-02-01')), '(f,t,t,t)');
select pg_temp.eq('activity invoiced', (pg_temp.p('a1')).not_invoiced, false);
select pg_temp.eq('never billed stays out', (pg_temp.p('n1')).not_invoiced, true);
select pg_temp.eq('frozen', (select row(frozen_rate, frozen_billed_min, frozen_amount)::text from activity where description = 'a2'), '(100.00,120,200.00)');
select pg_temp.eq('stamped', (select count(*) from activity where invoice_id is not null) || '/' || (select count(*) from expense where frozen_billed_amount is not null), '2/3');

-- Frozen values win after a rate change; activities not invoiced follow it.
update folder set rate = 200;
update expense_type set billing_unit_price = 2 where name = 'km';
select pg_temp.eq('frozen amount kept', (pg_temp.p('a1')).amount, 100.00);
select pg_temp.eq('frozen rate kept', (pg_temp.p('a1')).rate, 100.00);
select pg_temp.eq('not invoiced follows', (pg_temp.p('a3')).amount, 200.00);
select pg_temp.eq('frozen expense kept', (pg_temp.inv('2026-02-01')).expenses_amount, 59.00);

-- The document of the invoice.
create temp table doc as execute invoicedocument((pg_temp.inv('2026-02-01')).id);
select pg_temp.eq('document totals', (select document -> 'totals' from doc), '{"total": 359.00, "minutes": 180, "services": 300.00, "expenses": 59.00}'::jsonb);
select pg_temp.eq('document lines', (select jsonb_array_length(document -> 'lines') || '/' || jsonb_array_length(document -> 'expenses') from doc), '2/2');
select pg_temp.eq('document client', (select document #>> '{account,name}' from doc), 'Client');

-- Profitability over February and March.
create temp table pf as execute profitability('2026-02-01', '2026-03-31');
select pg_temp.eq('profitability', (select row(duration_min, services_amount, expense_billed_amount, expense_user_amount, realized_amount, invoiced_amount, balance_amount)::text from pf),
    '(300,500.00,59.00,64.00,559.00,359.00,200.00)');
create temp table pc as execute profitabilitycost('2026-02-01', '2026-03-31');
select pg_temp.eq('profitability cost', (select row(cost_amount, services_margin_amount, balance_margin_amount)::text from pc), '(300.00,200.00,-100.00)');

-- Revenue: the lines of profitability with their date: 4 activities and 3 expenses; by month, realized and invoiced.
create temp table rv as execute revenue('2026-02-01', '2026-03-31');
select pg_temp.eq('revenue', (select row(count(*), sum(realized_amount), sum(invoiced_amount))::text from rv), '(7,559.00,359.00)');
select pg_temp.eq('revenue by month', (select string_agg(row(m, r, i)::text, ',' order by m) from (
    select date_trunc('month', date)::date as m, sum(realized_amount) as r, sum(invoiced_amount) as i from rv group by 1) x),
    '(2026-02-01,359.00,359.00),(2026-03-01,200.00,0)');

-- Run candidates: none while a draft overlaps; the project once it is gone; none for activities never billed.
insert into invoice (project_id, date_from, date_to) select id, '2026-03-01', '2026-03-31' from project;
create temp table rc1 as execute invoiceruncandidates('2026-03-01', '2026-03-31');
select pg_temp.eq('candidates with draft', (select count(*) from rc1), 0::bigint);
delete from invoice where date_from = '2026-03-01';
create temp table rc2 as execute invoiceruncandidates('2026-03-01', '2026-03-31');
select pg_temp.eq('candidates', (select count(*) from rc2), 1::bigint);
create temp table rc3 as execute invoiceruncandidates('2026-02-01', '2026-02-28');
select pg_temp.eq('nothing left to invoice', (select count(*) from rc3), 0::bigint);

-- Back to draft clears the stamps; amounts follow the new rates.
select pg_temp.exec(format('execute %s(%s)', q, (select quote_literal(ids) from ids))) from unnest(array['invoiceclearexpenses', 'invoiceclearactivities', 'invoicebacktodraft']) q;
select pg_temp.eq('back to draft', (select row(state, activity_count, services_amount, expenses_amount)::text from pg_temp.inv('2026-02-01')), '(draft,2,600.00,70.00)');
select pg_temp.eq('cleared', (select count(*) from activity where invoice_id is not null) + (select count(*) from expense where frozen_billed_amount is not null), 0::bigint);

-- An invoice without activity is not invoiceable.
insert into invoice (project_id, date_from, date_to) select id, '2025-01-01', '2025-01-31' from project;
select pg_temp.eq('empty', (pg_temp.inv('2025-01-01')).has_activities, false);


-- Export: an invoiced invoice is delivered as its lines, JSON, to the accounting connection; the state follows the results.
insert into connection (kind, name, endpoint, subject) values ('accounting', 'Accounting', 'http://acct', 'svc');
update activity set description = 'a; "b"' where description = 'a1';
create temp table one as select array[(pg_temp.inv('2026-02-01')).id] as ids;
select pg_temp.exec(format('create temp table lk2 as execute invoicelockactivities(%L)', (select ids from one)));
select pg_temp.exec(format('execute invoicestampactivities(%L, %L)', (select ids from one), (select array_agg(id) from lk2)));
select pg_temp.exec(format('execute invoicestampexpenses(%L)', (select array_agg(id) from lk2)));
select pg_temp.exec(format('execute invoicemarkinvoiced(%s, %L)', pg_temp.uid('fin'), (select ids from one)));
select pg_temp.eq('not exported', (select export_state::text || '/' || not_exported from pg_temp.inv('2026-02-01')), 'none/true');
select pg_temp.exec(format('execute invoiceexport(%s, %L)', pg_temp.uid('fin'), (select ids from one)));
select pg_temp.eq('delivery', (select path || ' ' || content_type || ' ' || root_table from delivery), 'invoice_line application/json invoice');
select pg_temp.eq('lines', (select string_agg(concat_ws(':', l ->> 'expense', l ->> 'account_external_id', l ->> 'project_external_id', l ->> 'date',
    l ->> 'user_name', l ->> 'task_name', l ->> 'description', l ->> 'minutes', l ->> 'rate', l ->> 'amount'), ',' order by n)
    from delivery, jsonb_array_elements(body::jsonb) with ordinality x(l, n)),
    'false:A:P1:2026-02-03:Bob:dev:a; "b":60:200.00:200.00,false:A:P1:2026-02-10:Bob:dev:a2:120:200.00:400.00,'
    || 'true:A:P1:2026-02-10:Bob:meal:50.00,true:A:P1:2026-02-10:Bob:km:20.00,true:A:P1:2026-02-10:Bob:parking:0.00');
select pg_temp.eq('created', (select export_state::text || '/' || not_exported from pg_temp.inv('2026-02-01')), 'created/false');
insert into delivery_result (delivery_id, ok, status, detail) select id, false, 503, 'down' from delivery;
select pg_temp.eq('failed', (pg_temp.inv('2026-02-01')).export_state, 'failed'::export_state);
insert into delivery_result (delivery_id, ok, status, detail) select id, true, 201, 'ok' from delivery;
select pg_temp.eq('exported', (pg_temp.inv('2026-02-01')).export_state, 'exported'::export_state);
select pg_temp.exec(format('create temp table ae as execute accountingexport(%s)', (pg_temp.inv('2026-02-01')).id));
select pg_temp.eq('export view', (select state || '/' || attempts || '/' || last_status from ae), 'exported/2/201');
