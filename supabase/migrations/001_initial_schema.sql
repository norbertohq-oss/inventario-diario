create extension if not exists pgcrypto;

create type staff_role as enum ('gerente', 'capitan', 'bartender');
create type shift_status as enum ('abierto', 'cerrado');
create type count_stage as enum ('initial', 'final');
create type unit_measure as enum ('botella', 'pieza', 'paquete', 'litro', 'otro');
create type sale_source as enum ('manual', 'csv', 'lightspeed');

create table staff_users (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  apellidos text not null,
  role staff_role not null,
  pin_hash text not null,
  pin_salt text not null,
  active boolean not null default true,
  photo_url text,
  color text,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table access_audit (
  id uuid primary key default gen_random_uuid(),
  staff_user_id uuid references staff_users(id),
  event text not null,
  ip inet,
  device text,
  failed_attempts int not null default 0,
  created_at timestamptz not null default now()
);

create table products (
  id uuid primary key default gen_random_uuid(),
  codigo text not null,
  nombre text not null,
  categoria text not null,
  subcategoria text not null,
  unidad_medida unit_measure not null default 'botella',
  factor_conversion numeric(12, 3) not null default 1,
  tragos_por_botella numeric(12, 3),
  minimo numeric(12, 3) not null default 0,
  maximo numeric(12, 3) not null default 0,
  existencia_actual numeric(12, 3) not null default 0,
  activo boolean not null default true,
  fecha_creacion timestamptz not null default now(),
  fecha_actualizacion timestamptz not null default now()
);

create table inventory_shifts (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  turno text not null,
  bar text not null,
  responsable_id uuid not null references staff_users(id),
  estado shift_status not null default 'abierto',
  observaciones text not null default '',
  created_at timestamptz not null default now(),
  initial_closed_at timestamptz,
  closed_at timestamptz
);

create table inventory_counts (
  id uuid primary key default gen_random_uuid(),
  shift_id uuid not null references inventory_shifts(id) on delete cascade,
  product_id uuid not null references products(id),
  stage count_stage not null,
  cantidad numeric(12, 3) not null default 0,
  captured_by uuid not null references staff_users(id),
  captured_at timestamptz not null default now(),
  unique (shift_id, product_id, stage)
);

create table sales_entries (
  id uuid primary key default gen_random_uuid(),
  shift_id uuid not null references inventory_shifts(id) on delete cascade,
  product_id uuid not null references products(id),
  cantidad numeric(12, 3) not null,
  unidad unit_measure not null,
  fecha date not null,
  turno text not null,
  source sale_source not null default 'manual',
  external_id text,
  created_at timestamptz not null default now()
);

create table inventory_adjustments (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id),
  quantity_before numeric(12, 3) not null,
  quantity_after numeric(12, 3) not null,
  reason text not null,
  requested_by uuid not null references staff_users(id),
  authorized_by uuid references staff_users(id),
  authorized_at timestamptz,
  created_at timestamptz not null default now()
);

create table staff_sessions (
  id uuid primary key default gen_random_uuid(),
  staff_user_id uuid not null references staff_users(id),
  role staff_role not null,
  token_hash text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table monthly_closures (
  id uuid primary key default gen_random_uuid(),
  month text not null,
  closed_by uuid not null references staff_users(id),
  exported_at timestamptz not null default now(),
  closed_at timestamptz not null default now(),
  notes text not null default '',
  unique (month)
);

alter table staff_users enable row level security;
alter table access_audit enable row level security;
alter table products enable row level security;
alter table inventory_shifts enable row level security;
alter table inventory_counts enable row level security;
alter table sales_entries enable row level security;
alter table inventory_adjustments enable row level security;
alter table staff_sessions enable row level security;
alter table monthly_closures enable row level security;

-- Replace these helpers with JWT claims or a secure session lookup in production.
create or replace function app_role()
returns staff_role
language sql
stable
as $$
  select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'bartender')::staff_role;
$$;

create policy "staff read active peers" on staff_users for select using (active = true or app_role() = 'gerente');
create policy "manager manages staff" on staff_users for all using (app_role() = 'gerente') with check (app_role() = 'gerente');

create policy "products readable" on products for select using (activo = true or app_role() in ('gerente', 'capitan'));
create policy "manager writes products" on products for all using (app_role() = 'gerente') with check (app_role() = 'gerente');

create policy "shift readable" on inventory_shifts for select using (app_role() in ('gerente', 'capitan', 'bartender'));
create policy "captains open shifts" on inventory_shifts for insert with check (app_role() in ('gerente', 'capitan'));
create policy "captains update shifts" on inventory_shifts for update using (app_role() in ('gerente', 'capitan'));

create policy "counts readable" on inventory_counts for select using (app_role() in ('gerente', 'capitan', 'bartender'));
create policy "counts writable" on inventory_counts for insert with check (app_role() in ('gerente', 'capitan', 'bartender'));
create policy "counts update writable" on inventory_counts for update using (app_role() in ('gerente', 'capitan', 'bartender'));

create policy "sales readable" on sales_entries for select using (app_role() in ('gerente', 'capitan'));
create policy "sales writable" on sales_entries for insert with check (app_role() in ('gerente', 'capitan'));

create policy "adjustments manager only" on inventory_adjustments for all using (app_role() = 'gerente') with check (app_role() = 'gerente');
create policy "audit manager read" on access_audit for select using (app_role() = 'gerente');
create policy "audit insert" on access_audit for insert with check (true);
create policy "monthly closures manager only" on monthly_closures for all using (app_role() = 'gerente') with check (app_role() = 'gerente');
