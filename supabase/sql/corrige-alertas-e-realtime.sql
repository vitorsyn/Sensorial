-- ─────────────────────────────────────────────────────────────
--  Sensorial — correções no banco (rodar no Supabase > SQL Editor)
--  Pode rodar mais de uma vez sem problema.
-- ─────────────────────────────────────────────────────────────

-- 0) (Opcional) Ver a regra antiga que está bloqueando os alertas:
-- select pg_get_constraintdef(oid) from pg_constraint where conname = 'alertas_tipo_check';

-- 1) Colunas da faixa mínima/máxima usadas pelo app
alter table public.alertas add column if not exists valor_min numeric;
alter table public.alertas add column if not exists valor_max numeric;

-- 2) O app grava tipo = 'temperatura' ou 'umidade'.
--    A regra antiga não aceitava esses valores, por isso o erro
--    "violates check constraint alertas_tipo_check".
alter table public.alertas drop constraint if exists alertas_tipo_check;
alter table public.alertas
  add constraint alertas_tipo_check check (tipo in ('temperatura', 'umidade')) not valid;

-- 3) Permissões (RLS): cada usuário vê e altera só os próprios alertas
alter table public.alertas enable row level security;

drop policy if exists "alertas_select_proprio" on public.alertas;
create policy "alertas_select_proprio" on public.alertas
  for select to authenticated using (usuario_id = auth.uid());

drop policy if exists "alertas_insert_proprio" on public.alertas;
create policy "alertas_insert_proprio" on public.alertas
  for insert to authenticated with check (usuario_id = auth.uid());

drop policy if exists "alertas_update_proprio" on public.alertas;
create policy "alertas_update_proprio" on public.alertas
  for update to authenticated
  using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());

-- 4) Histórico em tempo real: o app escuta novas linhas de "leituras"
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'leituras'
  ) then
    alter publication supabase_realtime add table public.leituras;
  end if;
end $$;
