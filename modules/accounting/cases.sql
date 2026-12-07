-- Cases of the accounting module, run by test/cases_test.go: plain SQL in one transaction, rolled back, on a fresh database
-- with the schema of the build and an empty domain. The queries of gen/sqlc.json are prepared under their lowercase
-- names; pg_temp.eq(label, got, want) raises the failure of the case it names; pg_temp.exec(statement) runs a
-- statement built from values.
set local sor.now = '2026-03-20 12:00';

-- Pull: upserts by external id create, then rename.
execute accountupsertfromaccounting('A0001', 'Provisional', '');
execute accountupsertfromaccounting('A0001', 'Real name', 'Street 1');
execute projectupsertfromaccounting('P00001', 'Real project', 'A0001');
execute projectupsertfromaccounting('P00002', 'Unknown client', 'A9999');
select pg_temp.eq('accounts', (select string_agg(external_id || ':' || name || ':' || address, ',') from account), 'A0001:Real name:Street 1');
select pg_temp.eq('projects', (select string_agg(p.external_id || ':' || p.name || ':' || a.external_id, ',') from project p join account a on a.id = p.account_id), 'P00001:Real project:A0001');

insert into connection (kind, name, endpoint, subject) values ('accounting', 'Accounting', 'http://acct', 'svc');
create temp table cid as select id from connection;
select pg_temp.exec(format('execute connectionadvance(%L, null, %L)', 'c1', array[(select id from cid)]));
select pg_temp.exec(format('execute connectionadvance(null, %L, %L)', 'down', array[(select id from cid)]));
select pg_temp.eq('advance keeps the cursor', (select cursor || '/' || pull_error from connection), 'c1/down');

-- Push: an invoiced invoice is exported as its document; the state follows the results.
insert into company overriding system value values (1, 'Test SA');
insert into "user" (subject, name) values ('fin', 'Finance');
insert into task (name, rate) values ('dev', 100);
insert into folder (project_id, name) select id, 'F' from project;
insert into activity (user_id, date, start_tod, duration_min, folder_id, task_id, description)
select u.id, '2026-02-03', 600, 60, f.id, t.id, 'a; "b"' from "user" u, folder f, task t;
insert into invoice (project_id, date_from, date_to) select id, '2026-02-01', '2026-02-28' from project;
create temp table ids as select array_agg(id) as ids from invoice;
select pg_temp.exec(format('create temp table lk as execute invoicelockactivities(%L)', (select ids from ids)));
select pg_temp.exec(format('execute invoicestampactivities(%L, %L)', (select ids from ids), (select array_agg(id) from lk)));
select pg_temp.exec(format('execute invoicemarkinvoiced(%s, %L)', (select id from "user"), (select ids from ids)));
select pg_temp.eq('not exported', (select export_state::text || '/' || not_exported from invoice_p), 'none/true');
select pg_temp.exec(format('execute invoiceexport(%s, %L)', (select id from "user"), (select ids from ids)));
select pg_temp.eq('delivery', (select path || ' ' || content_type || ' ' || root_table from delivery), '/invoices text/csv; charset=utf-8 invoice');
select pg_temp.eq('csv', (select body from delivery), format(E'invoice;account;project;date;user;task;description;minutes;rate;amount\n%s;A0001;P00001;2026-02-03;Finance;dev;"a; ""b""";60;100.00;100.00\n', (select ids[1] from ids)));
select pg_temp.eq('created', (select export_state::text || '/' || not_exported from invoice_p), 'created/false');
insert into delivery_result (delivery_id, ok, status, detail) select id, false, 503, 'down' from delivery;
select pg_temp.eq('failed', (select export_state from invoice_p), 'failed'::export_state);
insert into delivery_result (delivery_id, ok, status, detail) select id, true, 201, 'ok' from delivery;
select pg_temp.eq('exported', (select export_state from invoice_p), 'exported'::export_state);
select pg_temp.exec(format('create temp table ae as execute accountingexport(%s)', (select ids[1] from ids)));
select pg_temp.eq('export view', (select state || '/' || attempts || '/' || last_status from ae), 'exported/2/201');

