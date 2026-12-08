create table account (
    id bigint generated always as identity primary key,
    external_id text not null unique,
    name text not null,
    address text not null default '',
    archived boolean not null default false
);
comment on table account is 'A client; imported from the accounting system.';
comment on column account.external_id is 'Id in the accounting system.';
comment on column account.name is 'Client name.';
comment on column account.address is 'Billing address, one line per line.';
comment on column account.archived is 'Archived clients are hidden from choices.';

-- name: AccountUpsertFromAccounting :exec
-- Creates or updates a client from the accounting system, by its external id.
insert into account (external_id, name, address) values (@external_id, @name, @address)
on conflict (external_id) do update set name = excluded.name, address = excluded.address;
