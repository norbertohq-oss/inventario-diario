create table tip_staff_members (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(trim(nombre)) > 0),
  area text not null check (area in ('cocina', 'caja', 'areas_publicas', 'meseros_capitanes')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index tip_staff_members_active_name_area_idx
  on tip_staff_members (lower(nombre), area)
  where active;

alter table tip_staff_members enable row level security;

create policy "tip staff readable" on tip_staff_members
  for select using (app_role() in ('gerente', 'capitan'));
create policy "manager manages tip staff" on tip_staff_members
  for all using (app_role() = 'gerente') with check (app_role() = 'gerente');

update tip_pools
set turno = 'Matutino'
where turno not in ('Matutino', 'Vespertino');

alter table tip_pools
  add constraint tip_pool_valid_shift check (turno in ('Matutino', 'Vespertino'));

alter table tip_pool_participants
  add column staff_member_id uuid references tip_staff_members(id),
  add column area text;

update tip_pool_participants
set area = case
  when puesto in ('mesero', 'capitan') then 'meseros_capitanes'
  else puesto::text
end;

alter table tip_pool_participants
  alter column area set not null,
  add constraint tip_participant_valid_area check (area in ('cocina', 'caja', 'areas_publicas', 'meseros_capitanes')),
  drop column puesto,
  drop column factor,
  drop column unidades;

create index tip_pool_participants_staff_idx on tip_pool_participants (staff_member_id);
