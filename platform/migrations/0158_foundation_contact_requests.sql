-- Aplicada via MCP el 2026-12-06. Recepcion de solicitudes de Ciudadanos del Mundo.
-- El UUID de la solicitud se genera en el cliente y permite un reintento
-- idempotente. La edge resuelve el tenant antes de insertar.

create table public.foundation_contact_requests (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  id uuid not null,
  category text not null check (category in ('aporte', 'embajada', 'artista', 'evento', 'otro')),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 3 and 254),
  phone text not null check (phone ~ '^[+]?[0-9]{8,15}$'),
  message text not null check (char_length(message) between 1 and 3000),
  organization text check (char_length(organization) between 1 and 160),
  country text check (char_length(country) between 1 and 80),
  discipline text check (char_length(discipline) between 1 and 120),
  portfolio text check (char_length(portfolio) between 1 and 500 and portfolio ~ '^https?://'),
  project text check (project in ('libertad-y-paz', 'fundacion')),
  consent_at timestamptz not null,
  created_at timestamptz not null default now(),
  status text not null default 'nuevo' check (status in ('nuevo', 'en_revision', 'cerrado')),
  check ((category = 'aporte') = (project is not null)),
  primary key (tenant_id, id)
);

create index foundation_contact_requests_tenant_created_at
on public.foundation_contact_requests (tenant_id, created_at desc);

alter table public.foundation_contact_requests enable row level security;

revoke all on table public.foundation_contact_requests from public, anon, authenticated, service_role;
grant select on table public.foundation_contact_requests to authenticated;
grant insert on table public.foundation_contact_requests to service_role;

create policy foundation_contact_requests_admin_read
on public.foundation_contact_requests for select
to authenticated
using (
  tenant_id in (select private.current_user_tenants())
  and private.tiene_rol(tenant_id, array['owner', 'manager'])
);
