-- ─────────────────────────────────────────────────────────────
--  Sensorial — níveis de usuário e controle de acesso
--  Rodar no Supabase > SQL Editor (depois do corrige-alertas-e-realtime.sql).
--  Pode rodar mais de uma vez sem problema.
--
--  Níveis (do maior para o menor):
--    admin         → tudo + gerencia usuários e vê o registro de ações
--    operador      → vincula os próprios dispositivos e configura alertas
--    visualizador  → só acompanha (painel e histórico), sem alterar nada
--
--  A mesma matriz está em constants/permissoes.ts (app). Se mudar aqui,
--  mude lá também.
-- ─────────────────────────────────────────────────────────────

-- 1) Nível de cada usuário ────────────────────────────────────
alter table public.usuarios add column if not exists perfil text not null default 'operador';
alter table public.usuarios drop constraint if exists usuarios_perfil_check;
alter table public.usuarios
  add constraint usuarios_perfil_check check (perfil in ('admin', 'operador', 'visualizador'));

-- 2) Matriz explícita: qual nível pode fazer o quê ────────────
create table if not exists public.permissoes_perfil (
  perfil    text not null check (perfil in ('admin', 'operador', 'visualizador')),
  permissao text not null,
  primary key (perfil, permissao)
);

delete from public.permissoes_perfil;
insert into public.permissoes_perfil (perfil, permissao) values
  ('admin', 'ver_painel'),
  ('admin', 'ver_historico'),
  ('admin', 'ver_todos_dispositivos'),
  ('admin', 'gerenciar_dispositivos'),
  ('admin', 'configurar_alertas'),
  ('admin', 'gerenciar_usuarios'),
  ('admin', 'ver_registro_acoes'),
  ('operador', 'ver_painel'),
  ('operador', 'ver_historico'),
  ('operador', 'gerenciar_dispositivos'),
  ('operador', 'configurar_alertas'),
  ('visualizador', 'ver_painel'),
  ('visualizador', 'ver_historico'),
  ('visualizador', 'ver_todos_dispositivos');

alter table public.permissoes_perfil enable row level security;
drop policy if exists "permissoes_leitura" on public.permissoes_perfil;
create policy "permissoes_leitura" on public.permissoes_perfil
  for select to authenticated using (true);

-- 3) Funções de checagem (usadas nas regras abaixo) ──────────
create or replace function public.meu_perfil()
returns text language sql stable security definer set search_path = public as $$
  select perfil from public.usuarios where id = auth.uid();
$$;

create or replace function public.tem_permissao(p_permissao text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.usuarios u
    join public.permissoes_perfil pp on pp.perfil = u.perfil
    where u.id = auth.uid() and pp.permissao = p_permissao
  );
$$;

-- 4) Registro de ações (auditoria) ────────────────────────────
create table if not exists public.registro_acoes (
  id         bigserial primary key,
  criado_em  timestamptz not null default now(),
  usuario_id uuid default auth.uid(),
  acao       text not null,
  detalhe    text
);

alter table public.registro_acoes enable row level security;
drop policy if exists "registro_admin" on public.registro_acoes;
create policy "registro_admin" on public.registro_acoes
  for select to authenticated using ((select public.tem_permissao('ver_registro_acoes')));

create or replace function public.registrar_acao(p_acao text, p_detalhe text)
returns void language sql security definer set search_path = public as $$
  insert into public.registro_acoes (usuario_id, acao, detalhe)
  values (auth.uid(), p_acao, p_detalhe);
$$;

-- 5) Usuários: admin vê todos; só admin muda nível ────────────
drop policy if exists "usuarios_admin_select" on public.usuarios;
create policy "usuarios_admin_select" on public.usuarios
  for select to authenticated using ((select public.tem_permissao('gerenciar_usuarios')));

create or replace function public.protege_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.perfil is distinct from old.perfil then
    -- auth.uid() nulo = SQL Editor / service role: liberado
    if auth.uid() is not null and not public.tem_permissao('gerenciar_usuarios') then
      raise exception 'Apenas administradores podem alterar o nível de acesso.';
    end if;
    if old.perfil = 'admin'
       and (select count(*) from public.usuarios where perfil = 'admin') <= 1 then
      raise exception 'O sistema precisa ter pelo menos um administrador.';
    end if;
    perform public.registrar_acao(
      'nivel_alterado',
      coalesce(new.email, new.id::text) || ': ' || old.perfil || ' → ' || new.perfil
    );
  end if;
  return new;
end $$;

drop trigger if exists protege_perfil on public.usuarios;
create trigger protege_perfil before update on public.usuarios
  for each row execute function public.protege_perfil();

create or replace function public.alterar_perfil(p_usuario uuid, p_perfil text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_permissao('gerenciar_usuarios') then
    raise exception 'Apenas administradores podem alterar o nível de acesso.';
  end if;
  update public.usuarios set perfil = p_perfil where id = p_usuario;
end $$;

-- 6) Dispositivos, sensores e leituras: leitura ampla para admin/visualizador
drop policy if exists "dispositivos_ver_todos" on public.dispositivos;
create policy "dispositivos_ver_todos" on public.dispositivos
  for select to authenticated using ((select public.tem_permissao('ver_todos_dispositivos')));

drop policy if exists "sensores_ver_todos" on public.sensores;
create policy "sensores_ver_todos" on public.sensores
  for select to authenticated using ((select public.tem_permissao('ver_todos_dispositivos')));

drop policy if exists "leituras_ver_todos" on public.leituras;
create policy "leituras_ver_todos" on public.leituras
  for select to authenticated using ((select public.tem_permissao('ver_todos_dispositivos')));

-- Vincular/alterar/remover dispositivo exige 'gerenciar_dispositivos'
-- (vale também dentro da função vincular_dispositivo). O ESP32 e a Edge
-- Function não têm usuário logado (auth.uid() nulo) e continuam liberados.
create or replace function public.protege_dispositivos()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.tem_permissao('gerenciar_dispositivos') then
    raise exception 'Seu nível de acesso não permite gerenciar dispositivos.';
  end if;
  if auth.uid() is not null then
    perform public.registrar_acao(
      'dispositivo_' || lower(tg_op),
      coalesce(to_jsonb(coalesce(new, old))->>'nome', '') ||
      ' (' || coalesce(to_jsonb(coalesce(new, old))->>'token_mqtt', '?') || ')'
    );
  end if;
  return coalesce(new, old);
end $$;

drop trigger if exists protege_dispositivos on public.dispositivos;
create trigger protege_dispositivos before insert or update or delete on public.dispositivos
  for each row execute function public.protege_dispositivos();

-- 7) Alertas: só quem tem 'configurar_alertas' cria/altera ────
drop policy if exists "alertas_insert_proprio" on public.alertas;
create policy "alertas_insert_proprio" on public.alertas
  for insert to authenticated
  with check (usuario_id = auth.uid() and public.tem_permissao('configurar_alertas'));

drop policy if exists "alertas_update_proprio" on public.alertas;
create policy "alertas_update_proprio" on public.alertas
  for update to authenticated
  using (usuario_id = auth.uid() and public.tem_permissao('configurar_alertas'))
  with check (usuario_id = auth.uid() and public.tem_permissao('configurar_alertas'));

create or replace function public.registra_alerta()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.registrar_acao(
    case when tg_op = 'INSERT' then 'alerta_criado' else 'alerta_alterado' end,
    new.tipo || ' · ' || case when new.ativo then 'ligado' else 'desligado' end ||
    ' · faixa ' || coalesce(new.valor_min::text, '-') || ' a ' ||
    coalesce(new.valor_max::text, new.valor_limite::text)
  );
  return new;
end $$;

drop trigger if exists registra_alerta on public.alertas;
create trigger registra_alerta after insert or update on public.alertas
  for each row execute function public.registra_alerta();

-- 8) Defina o primeiro administrador (troque o e-mail e rode) ─
-- update public.usuarios set perfil = 'admin' where email = 'seu-email@exemplo.com';

-- Conferir:
-- select nome, email, perfil from public.usuarios order by perfil;
-- select relname, relrowsecurity from pg_class
--   where relname in ('usuarios', 'dispositivos', 'sensores', 'leituras', 'alertas');
