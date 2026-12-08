-- Cases of project: upsert from the accounting system, run by test/cases_test.go (SPEC §3).

-- An upsert by external id takes the client by its external id; a project of an unknown client is not created.
insert into account (external_id, name) values ('A0001', 'Real name');
execute projectupsertfromaccounting('P00001', 'Provisional', 'A0001');
execute projectupsertfromaccounting('P00001', 'Real project', 'A0001');
execute projectupsertfromaccounting('P00002', 'Unknown client', 'A9999');
select pg_temp.eq('projects', (select string_agg(p.external_id || ':' || p.name || ':' || a.external_id, ',') from project p join account a on a.id = p.account_id), 'P00001:Real project:A0001');
