create type expense_mode as enum ('both', 'user_only', 'billing_only');
comment on type expense_mode is 'Who an expense concerns: reimbursed to the user and billed, user only, or billing only.';

create table expense_type (
    id bigint generated always as identity primary key,
    name text not null,
    by_quantity boolean not null default false,
    unit_price numeric(10,2) check (unit_price >= 0),
    billing_unit_price numeric(10,2) check (billing_unit_price >= 0),
    mode expense_mode not null default 'both',
    archived boolean not null default false,
    constraint expense_type_prices check (not by_quantity or (unit_price is not null and billing_unit_price is not null))
);
comment on table expense_type is 'A type of expense, entered by amount or by quantity.';
comment on column expense_type.name is 'Name of the type.';
comment on column expense_type.by_quantity is 'Entered as a quantity priced by the type, instead of an amount.';
comment on column expense_type.unit_price is 'Price of one unit reimbursed to the user.';
comment on column expense_type.billing_unit_price is 'Price of one unit billed to the client.';
comment on column expense_type.mode is 'Default mode of its expenses.';
comment on column expense_type.archived is 'Archived types are hidden from choices.';
