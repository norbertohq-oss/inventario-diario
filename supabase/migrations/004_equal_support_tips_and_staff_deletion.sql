update tip_distribution_settings
set
  areas_publicas_percentage = caja_percentage,
  meseros_capitanes_percentage = 100 - cocina_percentage - (caja_percentage * 2)
where areas_publicas_percentage <> caja_percentage
  and cocina_percentage + (caja_percentage * 2) <= 100;

update tip_distribution_settings
set
  cocina_percentage = 20,
  caja_percentage = 5,
  areas_publicas_percentage = 5,
  meseros_capitanes_percentage = 70
where areas_publicas_percentage <> caja_percentage;

alter table tip_distribution_settings
  add constraint tip_support_percentages_equal
  check (caja_percentage = areas_publicas_percentage);

alter table tip_pool_participants
  drop constraint if exists tip_pool_participants_staff_member_id_fkey;

alter table tip_pool_participants
  add constraint tip_pool_participants_staff_member_id_fkey
  foreign key (staff_member_id) references tip_staff_members(id) on delete set null;
