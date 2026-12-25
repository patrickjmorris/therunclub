-- Counts training plan calendar files. See src/lib/training-plans/downloads.ts.
begin;

create table public.plan_downloads (
	id serial primary key,
	day date not null default (now() at time zone 'utc')::date,
	plan text not null,
	race_date date not null,
	pace_seconds_per_km integer,
	unit text not null,
	from_page boolean not null,
	requests integer not null default 1,
	constraint plan_downloads_setup_key unique nulls not distinct
		(day, plan, race_date, pace_seconds_per_km, unit, from_page)
);

alter table public.plan_downloads enable row level security;
revoke all on table public.plan_downloads from anon, authenticated;
revoke all on sequence public.plan_downloads_id_seq from anon, authenticated;

commit;
