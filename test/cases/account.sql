-- Cases of account: upsert from the accounting system, run by test/cases_test.go (SPEC §3).

-- An upsert by external id creates, then renames.
execute accountupsertfromaccounting('A0001', 'Provisional', '');
execute accountupsertfromaccounting('A0001', 'Real name', 'Street 1');
select pg_temp.eq('accounts', (select string_agg(external_id || ':' || name || ':' || address, ',') from account), 'A0001:Real name:Street 1');
