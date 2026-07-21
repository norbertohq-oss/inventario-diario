create type tip_position as enum ('cocina', 'caja', 'areas_publicas', 'mesero', 'capitan');

create table tip_distribution_settings (
  id boolean primary key default true check (id),
  cocina_percentage numeric(5, 2) not null default 20 check (cocina_percentage between 0 and 100),
  caja_percentage numeric(5, 2) not null default 5 check (caja_percentage between 0 and 100),
  areas_publicas_percentage numeric(5, 2) not null default 0 check (areas_publicas_percentage between 0 and 100),
  meseros_capitanes_percentage numeric(5, 2) not null default 75 check (meseros_capitanes_percentage between 0 and 100),
  updated_by uuid not null references staff_users(id),
  updated_at timestamptz not null default now(),
  constraint tip_percentages_total_100 check (
    cocina_percentage + caja_percentage + areas_publicas_percentage + meseros_capitanes_percentage = 100
  )
);

create table tip_pools (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  turno text not null check (length(trim(turno)) > 0),
  total_pesos numeric(12, 2) not null default 0 check (total_pesos >= 0),
  total_dolares numeric(12, 2) not null default 0 check (total_dolares >= 0),
  cocina_percentage numeric(5, 2) not null,
  caja_percentage numeric(5, 2) not null,
  areas_publicas_percentage numeric(5, 2) not null,
  meseros_capitanes_percentage numeric(5, 2) not null,
  created_by uuid not null references staff_users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tip_pool_has_money check (total_pesos > 0 or total_dolares > 0),
  constraint tip_pool_percentages_total_100 check (
    cocina_percentage + caja_percentage + areas_publicas_percentage + meseros_capitanes_percentage = 100
  )
);

create table tip_pool_participants (
  id uuid primary key default gen_random_uuid(),
  tip_pool_id uuid not null references tip_pools(id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  puesto tip_position not null,
  horas numeric(6, 2) not null check (horas > 0),
  factor numeric(6, 3) not null check (factor > 0),
  unidades numeric(10, 3) not null check (unidades > 0),
  monto_pesos numeric(12, 2) not null default 0 check (monto_pesos >= 0),
  monto_dolares numeric(12, 2) not null default 0 check (monto_dolares >= 0),
  created_at timestamptz not null default now()
);

create index tip_pools_fecha_idx on tip_pools (fecha desc);
create index tip_pool_participants_pool_idx on tip_pool_participants (tip_pool_id);

alter table tip_distribution_settings enable row level security;
alter table tip_pools enable row level security;
alter table tip_pool_participants enable row level security;

create policy "tips settings readable" on tip_distribution_settings
  for select using (app_role() in ('gerente', 'capitan'));
create policy "manager manages tips settings" on tip_distribution_settings
  for all using (app_role() = 'gerente') with check (app_role() = 'gerente');

create policy "tips pools readable" on tip_pools
  for select using (app_role() in ('gerente', 'capitan'));
create policy "tips pools insert" on tip_pools
  for insert with check (app_role() in ('gerente', 'capitan'));
create policy "tips pools update" on tip_pools
  for update using (app_role() in ('gerente', 'capitan')) with check (app_role() in ('gerente', 'capitan'));

create policy "tips participants readable" on tip_pool_participants
  for select using (app_role() in ('gerente', 'capitan'));
create policy "tips participants insert" on tip_pool_participants
  for insert with check (app_role() in ('gerente', 'capitan'));
create policy "tips participants update" on tip_pool_participants
  for update using (app_role() in ('gerente', 'capitan')) with check (app_role() in ('gerente', 'capitan'));
create policy "tips participants delete" on tip_pool_participants
  for delete using (app_role() in ('gerente', 'capitan'));
