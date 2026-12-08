-- Cases of connection: the record of a pull, run by test/cases_test.go (SPEC §3).
set local sor.now = '2026-03-20 12:00';

insert into connection (kind, name, endpoint, subject) values ('accounting', 'Accounting', 'http://acct', 'svc');
create temp table cid as select id from connection;
select pg_temp.exec(format('execute connectionadvance(%L, null, %L)', 'c1', array[(select id from cid)]));
select pg_temp.exec(format('execute connectionadvance(null, %L, %L)', 'down', array[(select id from cid)]));
select pg_temp.eq('advance keeps the cursor', (select cursor || '/' || pull_error from connection), 'c1/down');
select pg_temp.eq('pulled at', (select pulled_at from connection), sor_now());
