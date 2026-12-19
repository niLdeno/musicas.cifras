-- =============================================================================
-- Migração: corrige as políticas RLS da tabela public.musicas
-- Data: 2026-12-19
--
-- PROBLEMA (auditoria de 19/12/2026)
--   A política "inserir musicas" (INSERT, authenticated, WITH CHECK true)
--   somava-se às demais (políticas permissivas fazem OR) e deixava QUALQUER
--   conta logada — inclusive sem ministério aprovado — inserir músicas com
--   qualquer ministerio_id (de outro ministério ou NULL = "oficial" do admin).
--   Combinado ao XSS do visor, permitia atacar a sessão do administrador.
--
-- O QUE ESTA MIGRAÇÃO FAZ
--   1. Cria funções auxiliares em um schema NÃO exposto pela API (privado).
--   2. Remove TODAS as políticas existentes em public.musicas (inclusive
--      qualquer política criada pelo painel com nome desconhecido).
--   3. Cria uma política permissiva por operação (SELECT/INSERT/UPDATE/DELETE).
--   4. Cria políticas RESTRITIVAS de posse para INSERT e UPDATE: mesmo que
--      alguém crie no futuro uma política permissiva "true", a posse continua
--      sendo exigida (restritivas são combinadas com AND).
--   5. Cria o índice de musicas.ministerio_id.
--   6. Verifica o resultado e ABORTA tudo se algo não estiver como esperado.
--
-- FUNCIONALIDADES PRESERVADAS (conferidas no código)
--   Admin ........ lê tudo; cria (inclusive ministerio_id NULL = música
--                  "oficial"); edita e exclui qualquer música.
--                  Aprovação de solicitação (js/solicitacoes.js:118-120):
--                  'nova' faz INSERT sem ministerio_id  -> permitido ao admin;
--                  'edicao' faz UPDATE em música de ministério -> permitido.
--   Ministério ... lê o acervo inteiro (compartilhado; usado por "copiar para
--                  Minhas músicas"); cria/edita/exclui só versões com o
--                  PRÓPRIO ministerio_id (js/musicas.js:131, :631, :674).
--   Sem ministério  nenhum acesso (igual a hoje para leitura; agora também
--                  para escrita).
--   anon ......... nenhum acesso (igual a hoje).
--
-- LIMITAÇÃO CONHECIDA (fora do escopo desta migração)
--   A identidade continua baseada no e-mail do JWT. Ative "Confirm email" e
--   "Secure email change" no Auth; o ideal futuro é ligar ministerios a
--   auth.uid() (coluna user_id) — bastará reescrever privado.meus_ministerios(),
--   sem mudar as políticas.
--
-- COMO APLICAR
--   Revise; teste primeiro numa branch do Supabase ou projeto de teste;
--   rode supabase/tests/rls_musicas.test.sql; só então aplique em produção.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1) Funções auxiliares
--    * schema "privado": não está na lista de schemas expostos pela API REST,
--      então as funções não viram endpoints /rpc.
--    * SECURITY DEFINER + search_path vazio + nomes totalmente qualificados:
--      evita sequestro por objetos homônimos e independe do RLS de
--      ministerios (sem recursão de políticas).
--    * Só devolvem informação sobre o PRÓPRIO chamador (nada vaza).
--    * E-mail nulo/ausente no JWT => nunca casa (sem coalesce para '').
-- -----------------------------------------------------------------------------
create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to authenticated;

create or replace function privado.eh_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    lower(auth.jwt() ->> 'email') = lower('nildeno.aragao@gmail.com'),
    false
  );
$$;

create or replace function privado.meus_ministerios()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.id
  from public.ministerios m
  where lower(m.email) = lower(auth.jwt() ->> 'email');
$$;

-- Funções nascem com EXECUTE para PUBLIC; anon também é revogado explicitamente.
revoke execute on function privado.eh_admin()         from public, anon;
revoke execute on function privado.meus_ministerios() from public, anon;
grant  execute on function privado.eh_admin()         to authenticated;
grant  execute on function privado.meus_ministerios() to authenticated;

-- -----------------------------------------------------------------------------
-- 2) RLS ligado e remoção de TODAS as políticas atuais de public.musicas
--    (hoje: "inserir musicas", "atualizar musicas", "excluir musicas admin",
--     "escrita admin ou dono musicas", "leitura somente cadastrados musicas")
-- -----------------------------------------------------------------------------
alter table public.musicas enable row level security;

do $$
declare
  p record;
begin
  for p in
    select policyname
    from pg_policies
    where schemaname = 'public' and tablename = 'musicas'
  loop
    execute format('drop policy %I on public.musicas', p.policyname);
  end loop;
end
$$;

-- -----------------------------------------------------------------------------
-- 3) Políticas permissivas — uma por operação.
--    (select ...) faz o Postgres avaliar a função 1x por consulta, não por linha.
-- -----------------------------------------------------------------------------

-- Leitura: admin ou qualquer ministério aprovado (acervo compartilhado)
create policy "musicas_select" on public.musicas
  as permissive for select to authenticated
  using (
    (select privado.eh_admin())
    or exists (select 1 from privado.meus_ministerios())
  );

-- Inserção: admin livre; ministério só com o PRÓPRIO ministerio_id.
-- ministerio_id NULL de não-admin: "NULL in (...)" é NULL => bloqueado.
create policy "musicas_insert" on public.musicas
  as permissive for insert to authenticated
  with check (
    (select privado.eh_admin())
    or ministerio_id in (select privado.meus_ministerios())
  );

-- Edição: só o dono; WITH CHECK impede transferir a música para outro
-- ministério ou torná-la "oficial" (NULL).
create policy "musicas_update" on public.musicas
  as permissive for update to authenticated
  using (
    (select privado.eh_admin())
    or ministerio_id in (select privado.meus_ministerios())
  )
  with check (
    (select privado.eh_admin())
    or ministerio_id in (select privado.meus_ministerios())
  );

-- Exclusão: dono ou admin (comportamento atual do código, js/musicas.js:631).
-- Se a regra do MINISTERIOS.md ("só admin exclui") for a desejada, troque o
-- USING por:  using ((select privado.eh_admin()))
create policy "musicas_delete" on public.musicas
  as permissive for delete to authenticated
  using (
    (select privado.eh_admin())
    or ministerio_id in (select privado.meus_ministerios())
  );

-- -----------------------------------------------------------------------------
-- 4) Guardas RESTRITIVAS de posse (defesa em profundidade).
--    Restritivas são combinadas com AND com as permissivas: mesmo que alguém
--    recrie no futuro uma política "with check (true)", a posse é exigida.
-- -----------------------------------------------------------------------------
create policy "musicas_guarda_posse_insert" on public.musicas
  as restrictive for insert to authenticated
  with check (
    (select privado.eh_admin())
    or ministerio_id in (select privado.meus_ministerios())
  );

create policy "musicas_guarda_posse_update" on public.musicas
  as restrictive for update to authenticated
  using (
    (select privado.eh_admin())
    or ministerio_id in (select privado.meus_ministerios())
  )
  with check (
    (select privado.eh_admin())
    or ministerio_id in (select privado.meus_ministerios())
  );

-- -----------------------------------------------------------------------------
-- 5) Índice da chave estrangeira usada em todas as regras (Supabase Advisor)
-- -----------------------------------------------------------------------------
create index if not exists musicas_ministerio_id_idx
  on public.musicas (ministerio_id);

-- -----------------------------------------------------------------------------
-- 6) Verificações finais — qualquer falha aborta a migração inteira
-- -----------------------------------------------------------------------------
do $$
declare
  v_total      int;
  v_inseguras  int;
  v_publicas   int;
begin
  -- RLS ligado
  if not (select relrowsecurity from pg_class where oid = 'public.musicas'::regclass) then
    raise exception 'RLS desligado em public.musicas';
  end if;

  -- Exatamente as 6 políticas esperadas
  select count(*) into v_total
  from pg_policies
  where schemaname = 'public' and tablename = 'musicas';
  if v_total <> 6 then
    raise exception 'Esperadas 6 políticas em musicas, encontradas %', v_total;
  end if;

  -- Nenhuma política incondicional (o furo original era WITH CHECK true)
  -- nem política INSERT sem WITH CHECK
  select count(*) into v_inseguras
  from pg_policies
  where schemaname = 'public' and tablename = 'musicas'
    and (
         btrim(coalesce(with_check, '')) in ('true', '(true)')
      or btrim(coalesce(qual, ''))       in ('true', '(true)')
      or (cmd = 'INSERT' and with_check is null)
      or cmd = 'ALL'
    );
  if v_inseguras > 0 then
    raise exception 'Há % política(s) de escrita sem condição em musicas', v_inseguras;
  end if;

  -- Nenhuma política para anon/public
  select count(*) into v_publicas
  from pg_policies
  where schemaname = 'public' and tablename = 'musicas'
    and (roles @> array['anon']::name[] or roles @> array['public']::name[]);
  if v_publicas > 0 then
    raise exception 'Há política(s) de musicas aplicadas a anon/public';
  end if;

  -- Funções: SECURITY DEFINER com search_path fixo
  if exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'privado'
      and p.proname in ('eh_admin', 'meus_ministerios')
      and (not p.prosecdef
           or p.proconfig is null
           or not ('search_path=""' = any(p.proconfig) or 'search_path=' = any(p.proconfig)))
  ) then
    raise exception 'Funções auxiliares sem SECURITY DEFINER/search_path fixo';
  end if;

  -- anon não pode executar as funções
  if has_function_privilege('anon', 'privado.eh_admin()', 'execute')
     or has_function_privilege('anon', 'privado.meus_ministerios()', 'execute') then
    raise exception 'anon ainda tem EXECUTE nas funções auxiliares';
  end if;

  raise notice 'OK: políticas de public.musicas corrigidas e verificadas.';
end
$$;

commit;

-- =============================================================================
-- ROLLBACK (manual, NÃO executar junto). Volta às regras anteriores SEM a
-- política vulnerável "inserir musicas", que não deve ser recriada.
-- -----------------------------------------------------------------------------
-- begin;
-- do $$ declare p record; begin
--   for p in select policyname from pg_policies
--            where schemaname='public' and tablename='musicas'
--   loop execute format('drop policy %I on public.musicas', p.policyname); end loop;
-- end $$;
-- create policy "escrita admin ou dono musicas" on public.musicas
--   for all to authenticated
--   using ((lower(auth.jwt()->>'email') = lower('nildeno.aragao@gmail.com'))
--          or ministerio_id in (select id from public.ministerios
--                               where lower(email) = lower(auth.jwt()->>'email')))
--   with check ((lower(auth.jwt()->>'email') = lower('nildeno.aragao@gmail.com'))
--          or ministerio_id in (select id from public.ministerios
--                               where lower(email) = lower(auth.jwt()->>'email')));
-- create policy "leitura somente cadastrados musicas" on public.musicas
--   for select to authenticated
--   using ((lower(auth.jwt()->>'email') = lower('nildeno.aragao@gmail.com'))
--          or exists (select 1 from public.ministerios
--                     where lower(email) = lower(auth.jwt()->>'email')));
-- drop function if exists privado.eh_admin();
-- drop function if exists privado.meus_ministerios();
-- drop schema if exists privado;
-- commit;
-- =============================================================================
