alter table public.records
add column if not exists metadata jsonb not null default '{}';

comment on column public.records.metadata is
'Structured module-specific fields such as headquarters address and commissioner details.';
