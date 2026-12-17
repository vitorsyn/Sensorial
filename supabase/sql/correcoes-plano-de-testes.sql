-- ─────────────────────────────────────────────────────────────
--  Sensorial — correções dos erros do plano de testes
--  Rodar no Supabase > SQL Editor DEPOIS de:
--    1) corrige-alertas-e-realtime.sql
--    2) niveis-de-acesso.sql
--  Pode rodar mais de uma vez sem problema.
--
--  Corrige:
--    08  recuperação com e-mail inexistente não avisava nada
--    10  "dispositivo não encontrado" ao vincular o simulador
--    12  toda conta nova já vinha com o mesmo dispositivo (compartilhado)
--    13  não dava para editar nome/local do dispositivo
--    14  não dava para remover/desvincular o dispositivo
--  E também: o ESP32 grava o histórico pelo código do dispositivo
--  (registrar_leitura), em vez de um sensor_id fixo no firmware.
-- ─────────────────────────────────────────────────────────────

do $$
begin
  if to_regprocedure('public.tem_permissao(text)') is null then
    raise exception 'Rode antes o arquivo supabase/sql/niveis-de-acesso.sql';
  end if;
end $$;

-- 1) E-mail existe? (erro 08) ─────────────────────────────────
--    Usada só na tela "Esqueceu a senha?". Devolve true/false.
create or replace function public.email_cadastrado(p_email text)
returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from auth.users where lower(email) = lower(trim(p_email))
  );
$$;
revoke all on function public.email_cadastrado(text) from public;
grant execute on function public.email_cadastrado(text) to anon, authenticated;

-- 2) Cada dispositivo tem UM dono (erro 12) ───────────────────
alter table public.dispositivos add column if not exists usuario_id uuid
  references auth.users(id) on delete set null;
alter table public.dispositivos alter column usuario_id drop not null;
alter table public.dispositivos add column if not exists localizacao text;
alter table public.dispositivos add column if not exists ativo boolean not null default true;

-- Um código (token) só pode existir uma vez
do $$
begin
  create unique index if not exists dispositivos_token_unico
    on public.dispositivos (lower(token_mqtt));
exception when unique_violation then
  raise notice 'Há códigos repetidos em dispositivos; índice único não criado. '
               'Veja com: select lower(token_mqtt), count(*) from dispositivos group by 1 having count(*) > 1;';
end $$;

-- 3) Quem vê o quê (erro 12) ──────────────────────────────────
--    Remove TODAS as regras antigas dessas três tabelas. Alguma delas
--    deixava qualquer conta ver o dispositivo de todo mundo.
--    IMPORTANTE: no banco real o RLS estava DESLIGADO nessas tabelas (e em
--    usuarios). As regras existiam, mas não valiam: por isso toda conta via
--    o dispositivo de todo mundo.
alter table public.dispositivos enable row level security;
alter table public.sensores     enable row level security;
alter table public.leituras     enable row level security;
-- usuarios: cada um vê o próprio cadastro; admin vê todos (regras
-- "usuario_proprio" e "usuarios_admin_select" já existem). O cadastro
-- continua funcionando porque handle_new_user é security definer.
alter table public.usuarios     enable row level security;

do $$
declare r record;
begin
  for r in
    select policyname, tablename from pg_policies
    where schemaname = 'public' and tablename in ('dispositivos', 'sensores', 'leituras')
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- Dono do dispositivo (ou admin) — usada pelas regras e funções abaixo
create or replace function public.dono_do_dispositivo(p_dispositivo bigint)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.dispositivos d
    where d.id = p_dispositivo and d.usuario_id = auth.uid()
  );
$$;

-- dispositivos: o dono vê; admin/visualizador veem todos
create policy "dispositivos_dono" on public.dispositivos
  for select to authenticated using (usuario_id = auth.uid());
create policy "dispositivos_ver_todos" on public.dispositivos
  for select to authenticated using ((select public.tem_permissao('ver_todos_dispositivos')));
-- alterar só pelo dono (ou admin). Vincular/desvincular é pelas funções.
create policy "dispositivos_update_dono" on public.dispositivos
  for update to authenticated
  using (usuario_id = auth.uid() or (select public.tem_permissao('gerenciar_usuarios')))
  with check (usuario_id = auth.uid() or (select public.tem_permissao('gerenciar_usuarios')));

-- sensores: segue o dispositivo
create policy "sensores_dono" on public.sensores
  for select to authenticated using (public.dono_do_dispositivo(dispositivo_id));
create policy "sensores_ver_todos" on public.sensores
  for select to authenticated using ((select public.tem_permissao('ver_todos_dispositivos')));

-- leituras: segue o sensor
create policy "leituras_dono" on public.leituras
  for select to authenticated using (
    exists (
      select 1 from public.sensores s
      where s.id = leituras.sensor_id and public.dono_do_dispositivo(s.dispositivo_id)
    )
  );
create policy "leituras_ver_todos" on public.leituras
  for select to authenticated using ((select public.tem_permissao('ver_todos_dispositivos')));
-- O firmware antigo grava direto na tabela com a anon key
create policy "leituras_insert_esp32" on public.leituras
  for insert to anon, authenticated with check (true);

-- 4) Vincular dispositivo (erro 10) ───────────────────────────
--    Antes só aceitava códigos já cadastrados à mão no banco, por isso o
--    simulador com um código novo dava "dispositivo não encontrado".
--    Agora: código novo → cria o dispositivo e o sensor; código sem dono →
--    passa a ser seu; código de outra conta → mensagem clara.
drop function if exists public.vincular_dispositivo(text, text);
drop function if exists public.vincular_dispositivo(text, text, text);

create or replace function public.vincular_dispositivo(
  p_token text, p_nome text, p_localizacao text default null
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_token text := lower(trim(coalesce(p_token, '')));
  v_nome  text := trim(coalesce(p_nome, ''));
  v_disp  public.dispositivos%rowtype;
  v_id    bigint;
begin
  if auth.uid() is null then
    return jsonb_build_object('erro', 'Entre na sua conta para vincular um dispositivo.');
  end if;
  if not public.tem_permissao('gerenciar_dispositivos') then
    return jsonb_build_object('erro', 'Seu nível de acesso não permite vincular dispositivos.');
  end if;
  if v_token !~ '^[a-z0-9]{4,12}$' then
    return jsonb_build_object('erro', 'Código inválido. Use de 4 a 12 letras e números, como na etiqueta.');
  end if;
  if v_nome = '' then
    return jsonb_build_object('erro', 'Digite um nome para o dispositivo.');
  end if;

  select * into v_disp from public.dispositivos where lower(token_mqtt) = v_token limit 1;

  if found then
    if v_disp.usuario_id = auth.uid() then
      return jsonb_build_object('erro', 'Este dispositivo já está na sua conta.');
    elsif v_disp.usuario_id is not null then
      return jsonb_build_object('erro',
        'Este dispositivo já está vinculado a outra conta. O dono precisa desvinculá-lo em Configurações.');
    end if;
    update public.dispositivos
       set usuario_id = auth.uid(), nome = v_nome,
           localizacao = nullif(trim(coalesce(p_localizacao, '')), ''), ativo = true
     where id = v_disp.id;
    v_id := v_disp.id;
  else
    insert into public.dispositivos (usuario_id, nome, token_mqtt, localizacao, ativo)
    values (auth.uid(), v_nome, v_token, nullif(trim(coalesce(p_localizacao, '')), ''), true)
    returning id into v_id;
  end if;

  -- Garante um sensor ativo (DHT22) para o histórico e os alertas
  if not exists (select 1 from public.sensores where dispositivo_id = v_id) then
    -- DHT22 no pino 15, igual ao firmware (pino é obrigatório na tabela)
    insert into public.sensores (dispositivo_id, tipo, pino, ativo)
    values (v_id, 'DHT22', 15, true);
  else
    update public.sensores set ativo = true
     where dispositivo_id = v_id
       and not exists (select 1 from public.sensores where dispositivo_id = v_id and ativo);
  end if;

  return jsonb_build_object('ok', true, 'id', v_id);
end $$;
revoke all on function public.vincular_dispositivo(text, text, text) from public;
grant execute on function public.vincular_dispositivo(text, text, text) to authenticated;

-- 5) Editar dispositivo (erro 13) ─────────────────────────────
create or replace function public.editar_dispositivo(
  p_id bigint, p_nome text, p_localizacao text
)
returns void language plpgsql security definer set search_path = public as $$
begin
  if trim(coalesce(p_nome, '')) = '' then
    raise exception 'Digite um nome para o dispositivo.';
  end if;
  if not public.tem_permissao('gerenciar_dispositivos') then
    raise exception 'Seu nível de acesso não permite alterar dispositivos.';
  end if;
  if not (public.dono_do_dispositivo(p_id) or public.tem_permissao('gerenciar_usuarios')) then
    raise exception 'Você só pode alterar dispositivos da sua conta.';
  end if;
  update public.dispositivos
     set nome = trim(p_nome), localizacao = nullif(trim(coalesce(p_localizacao, '')), '')
   where id = p_id;
end $$;
revoke all on function public.editar_dispositivo(bigint, text, text) from public;
grant execute on function public.editar_dispositivo(bigint, text, text) to authenticated;

-- 6) Remover/desvincular dispositivo (erro 14) ────────────────
--    Tira o dispositivo da conta e apaga os alertas dele. O histórico de
--    leituras fica guardado; outra conta pode vincular o mesmo código depois.
create or replace function public.desvincular_dispositivo(p_id bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_permissao('gerenciar_dispositivos') then
    raise exception 'Seu nível de acesso não permite remover dispositivos.';
  end if;
  if not (public.dono_do_dispositivo(p_id) or public.tem_permissao('gerenciar_usuarios')) then
    raise exception 'Você só pode remover dispositivos da sua conta.';
  end if;
  delete from public.alertas
   where sensor_id in (select id from public.sensores where dispositivo_id = p_id);
  update public.dispositivos set usuario_id = null where id = p_id;
end $$;
revoke all on function public.desvincular_dispositivo(bigint) from public;
grant execute on function public.desvincular_dispositivo(bigint) to authenticated;

-- 7) ESP32 grava pelo código do dispositivo ───────────────────
--    POST /rest/v1/rpc/registrar_leitura
--    {"p_token":"a3f9b2c1","p_temperatura":24.5,"p_umidade":60}
create or replace function public.registrar_leitura(
  p_token text, p_temperatura numeric, p_umidade numeric
)
returns void language plpgsql security definer set search_path = public as $$
declare v_sensor bigint;
begin
  select s.id into v_sensor
    from public.sensores s
    join public.dispositivos d on d.id = s.dispositivo_id
   where lower(d.token_mqtt) = lower(trim(p_token)) and s.ativo
   order by s.id
   limit 1;
  if v_sensor is null then
    return; -- dispositivo ainda não vinculado: ignora
  end if;
  insert into public.leituras (sensor_id, temperatura, umidade)
  values (v_sensor, p_temperatura, p_umidade);
end $$;
revoke all on function public.registrar_leitura(text, numeric, numeric) from public;
grant execute on function public.registrar_leitura(text, numeric, numeric) to anon, authenticated;

-- ─────────────────────────────────────────────────────────────
--  Conferir depois de rodar:
--  -- Quem é dono de cada dispositivo
--  select d.id, d.nome, d.token_mqtt, u.email
--    from dispositivos d left join auth.users u on u.id = d.usuario_id;
--
--  -- Se ainda aparecer dispositivo em conta nova, veja se há gatilho no
--  -- cadastro criando dispositivo (o nome da função aparece aqui):
--  select tgname, tgfoid::regproc from pg_trigger
--   where tgrelid = 'auth.users'::regclass and not tgisinternal;
--
--  -- Liberar o dispositivo do simulador para outra conta vincular:
--  -- update dispositivos set usuario_id = null where token_mqtt = 'a3f9b2c1';
-- ─────────────────────────────────────────────────────────────
