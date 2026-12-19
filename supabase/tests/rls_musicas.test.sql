-- =============================================================================
-- Testes das políticas RLS de public.musicas
-- Pré-requisito: migração 20261219120000_corrige_rls_musicas.sql já aplicada
--                (de preferência numa branch / projeto de teste).
--
-- Como rodar: SQL Editor do Supabase (usuário postgres), o arquivo inteiro.
-- Tudo roda numa transação que termina em ROLLBACK: nenhum dado fica gravado.
-- Cada teste emite "OK: ..." (NOTICE). No primeiro "FALHOU: ..." a execução
-- para e a transação é desfeita.
--
-- Observação: as linhas de teste usam só titulo, tom_original, conteudo e
-- ministerio_id. Se a tabela musicas ganhar outra coluna NOT NULL sem default,
-- inclua-a nos INSERTs.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 0.1 Pré-checagem: a migração precisa estar aplicada neste banco
-- -----------------------------------------------------------------------------
do $$
declare v_pol text[];
begin
  if to_regprocedure('privado.meus_ministerios()') is null then
    raise exception 'ABORTADO 0.1: migração não aplicada (privado.meus_ministerios não existe)';
  end if;
  select array_agg(policyname::text order by policyname) into v_pol
  from pg_policies where schemaname = 'public' and tablename = 'musicas';
  if v_pol is distinct from array['musicas_delete','musicas_guarda_posse_insert',
       'musicas_guarda_posse_update','musicas_insert','musicas_select','musicas_update'] then
    raise exception 'ABORTADO 0.1: políticas inesperadas em musicas: %', v_pol;
  end if;
  raise notice 'OK 0.1: migração aplicada e só as 6 políticas esperadas';
end $$;

-- -----------------------------------------------------------------------------
-- Preparação (como postgres): 2 ministérios fictícios e 3 músicas
-- -----------------------------------------------------------------------------
insert into public.ministerios (id, nome, email) values
  ('00000000-0000-0000-0000-00000000000a', '[TESTE RLS] Ministério A', 'teste-a@exemplo.invalid'),
  ('00000000-0000-0000-0000-00000000000b', '[TESTE RLS] Ministério B', 'teste-b@exemplo.invalid');

do $$
declare v bigint;
begin
  insert into public.musicas (titulo, tom_original, conteudo, ministerio_id)
    values ('[TESTE RLS] oficial', 'C', '<p>C</p>', null) returning id into v;
  perform set_config('teste.mus_oficial', v::text, true);

  insert into public.musicas (titulo, tom_original, conteudo, ministerio_id)
    values ('[TESTE RLS] de A', 'C', '<p>D</p>', '00000000-0000-0000-0000-00000000000a') returning id into v;
  perform set_config('teste.mus_a', v::text, true);

  insert into public.musicas (titulo, tom_original, conteudo, ministerio_id)
    values ('[TESTE RLS] de B', 'C', '<p>E</p>', '00000000-0000-0000-0000-00000000000b') returning id into v;
  perform set_config('teste.mus_b', v::text, true);
end
$$;

-- A partir daqui, tudo roda como usuário logado comum
set local role authenticated;

-- =============================================================================
-- 1) ADMIN
-- =============================================================================
select set_config('request.jwt.claims',
  '{"role":"authenticated","email":"nildeno.aragao@gmail.com"}', true);

-- 1.1 lê as três músicas de teste
do $$ declare n int; begin
  select count(*) into n from public.musicas
   where id in (current_setting('teste.mus_oficial')::bigint,
                current_setting('teste.mus_a')::bigint,
                current_setting('teste.mus_b')::bigint);
  if n <> 3 then raise exception 'FALHOU 1.1: admin viu % de 3', n; end if;
  raise notice 'OK 1.1: admin lê todo o acervo';
end $$;

-- 1.2 cria música "oficial" (ministerio_id NULL) = aprovação de solicitação 'nova'
do $$ declare v bigint; begin
  insert into public.musicas (titulo, tom_original, conteudo)
    values ('[TESTE RLS] aprovada pelo admin', 'C', '<p>G</p>') returning id into v;
  perform set_config('teste.mus_admin_nova', v::text, true);
  raise notice 'OK 1.2: admin insere música oficial (aprovação de solicitação nova)';
end $$;

-- 1.3 edita música de ministério = aprovação de solicitação 'edicao'
do $$ declare n int; begin
  update public.musicas set conteudo = '<p>E7</p>'
   where id = current_setting('teste.mus_b')::bigint;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALHOU 1.3: admin não editou música de B'; end if;
  raise notice 'OK 1.3: admin edita música de ministério (aprovação de edição)';
end $$;

-- 1.4 exclui qualquer música
do $$ declare n int; begin
  delete from public.musicas where id = current_setting('teste.mus_admin_nova')::bigint;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALHOU 1.4: admin não excluiu'; end if;
  raise notice 'OK 1.4: admin exclui música';
end $$;

-- =============================================================================
-- 2) MINISTÉRIO APROVADO (A)
-- =============================================================================
select set_config('request.jwt.claims',
  '{"role":"authenticated","email":"teste-a@exemplo.invalid"}', true);

-- 0.2 Pré-checagem: RLS valendo (papel authenticated) e JWT identifica só A
do $$ begin
  if current_user <> 'authenticated' then
    raise exception 'ABORTADO 0.2: papel atual é % (RLS seria ignorado)', current_user;
  end if;
  if privado.eh_admin() then
    raise exception 'ABORTADO 0.2: Ministério A foi reconhecido como admin';
  end if;
  if (select array_agg(x) from privado.meus_ministerios() x)
     is distinct from array['00000000-0000-0000-0000-00000000000a'::uuid] then
    raise exception 'ABORTADO 0.2: JWT/meus_ministerios não identificou só o Ministério A';
  end if;
  raise notice 'OK 0.2: RLS ativo e JWT do Ministério A lido corretamente';
end $$;

-- 2.1 lê o acervo compartilhado (inclusive de B e oficial)
do $$ declare n int; begin
  select count(*) into n from public.musicas
   where id in (current_setting('teste.mus_oficial')::bigint,
                current_setting('teste.mus_a')::bigint,
                current_setting('teste.mus_b')::bigint);
  if n <> 3 then raise exception 'FALHOU 2.1: ministério viu % de 3', n; end if;
  raise notice 'OK 2.1: ministério lê o acervo compartilhado';
end $$;

-- 2.2 cria música própria (também cobre "copiar para Minhas músicas")
do $$ declare v bigint; begin
  insert into public.musicas (titulo, tom_original, conteudo, ministerio_id)
    values ('[TESTE RLS] nova de A', 'C', '<p>A</p>', '00000000-0000-0000-0000-00000000000a')
    returning id into v;
  perform set_config('teste.mus_a_nova', v::text, true);
  raise notice 'OK 2.2: ministério cria/copia música própria';
end $$;

-- 2.3 NÃO cria música em nome de B
do $$ begin
  insert into public.musicas (titulo, tom_original, conteudo, ministerio_id)
    values ('[TESTE RLS] falsa de B', 'C', '<p>x</p>', '00000000-0000-0000-0000-00000000000b');
  raise exception 'FALHOU 2.3: ministério A inseriu em nome de B';
exception when insufficient_privilege then
  raise notice 'OK 2.3: ministério não insere em nome de outro';
end $$;

-- 2.4 NÃO cria música "oficial" (NULL)
do $$ begin
  insert into public.musicas (titulo, tom_original, conteudo, ministerio_id)
    values ('[TESTE RLS] falsa oficial', 'C', '<p>x</p>', null);
  raise exception 'FALHOU 2.4: ministério inseriu música oficial';
exception when insufficient_privilege then
  raise notice 'OK 2.4: ministério não se passa pelo admin';
end $$;

-- 2.5 edita música própria
do $$ declare n int; begin
  update public.musicas set conteudo = '<p>D7</p>'
   where id = current_setting('teste.mus_a')::bigint;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALHOU 2.5: ministério não editou a própria'; end if;
  raise notice 'OK 2.5: ministério edita música própria';
end $$;

-- 2.6 NÃO edita música de B (linha invisível para UPDATE => 0 linhas)
do $$ declare n int; begin
  update public.musicas set conteudo = '<p>hack</p>'
   where id = current_setting('teste.mus_b')::bigint;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALHOU 2.6: ministério A editou música de B'; end if;
  raise notice 'OK 2.6: ministério não edita música de outro';
end $$;

-- 2.7 NÃO edita música oficial
do $$ declare n int; begin
  update public.musicas set conteudo = '<p>hack</p>'
   where id = current_setting('teste.mus_oficial')::bigint;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALHOU 2.7: ministério editou música oficial'; end if;
  raise notice 'OK 2.7: ministério não edita música oficial';
end $$;

-- 2.8 NÃO transfere a própria música para B
do $$ begin
  update public.musicas set ministerio_id = '00000000-0000-0000-0000-00000000000b'
   where id = current_setting('teste.mus_a')::bigint;
  raise exception 'FALHOU 2.8: ministério transferiu música para B';
exception when insufficient_privilege then
  raise notice 'OK 2.8: ministério não transfere música para outro';
end $$;

-- 2.9 NÃO torna a própria música "oficial"
do $$ begin
  update public.musicas set ministerio_id = null
   where id = current_setting('teste.mus_a')::bigint;
  raise exception 'FALHOU 2.9: ministério tornou música oficial';
exception when insufficient_privilege then
  raise notice 'OK 2.9: ministério não torna música oficial';
end $$;

-- 2.10 NÃO exclui música de B nem oficial
do $$ declare n int; begin
  delete from public.musicas
   where id in (current_setting('teste.mus_b')::bigint,
                current_setting('teste.mus_oficial')::bigint);
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALHOU 2.10: ministério excluiu % música(s) alheia(s)', n; end if;
  raise notice 'OK 2.10: ministério não exclui música de outro';
end $$;

-- 2.11 exclui a própria versão
do $$ declare n int; begin
  delete from public.musicas where id = current_setting('teste.mus_a_nova')::bigint;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALHOU 2.11: ministério não excluiu a própria'; end if;
  raise notice 'OK 2.11: ministério exclui a própria versão';
end $$;

-- =============================================================================
-- 3) USUÁRIO LOGADO SEM MINISTÉRIO (pendente, rejeitado ou cadastro qualquer)
-- =============================================================================
select set_config('request.jwt.claims',
  '{"role":"authenticated","email":"intruso@exemplo.invalid"}', true);

-- 3.1 não lê nada
do $$ declare n int; begin
  select count(*) into n from public.musicas
   where id in (current_setting('teste.mus_oficial')::bigint,
                current_setting('teste.mus_a')::bigint,
                current_setting('teste.mus_b')::bigint);
  if n <> 0 then raise exception 'FALHOU 3.1: sem ministério viu % música(s)', n; end if;
  raise notice 'OK 3.1: sem ministério não lê o acervo';
end $$;

-- 3.2 NÃO insere (o furo original)
do $$ begin
  insert into public.musicas (titulo, tom_original, conteudo)
    values ('[TESTE RLS] intruso', 'C', '<img src=x onerror=alert(1)>');
  raise exception 'FALHOU 3.2: usuário sem ministério inseriu música';
exception when insufficient_privilege then
  raise notice 'OK 3.2: sem ministério não insere (furo corrigido)';
end $$;

-- 3.3 NÃO insere usando o id de um ministério
do $$ begin
  insert into public.musicas (titulo, tom_original, conteudo, ministerio_id)
    values ('[TESTE RLS] intruso em A', 'C', '<p>x</p>', '00000000-0000-0000-0000-00000000000a');
  raise exception 'FALHOU 3.3: sem ministério inseriu em nome de A';
exception when insufficient_privilege then
  raise notice 'OK 3.3: sem ministério não insere em nome de outro';
end $$;

-- 3.4 NÃO edita nem exclui
do $$ declare n int; m int; begin
  update public.musicas set conteudo = '<p>hack</p>'
   where id = current_setting('teste.mus_a')::bigint;
  get diagnostics n = row_count;
  delete from public.musicas where id = current_setting('teste.mus_a')::bigint;
  get diagnostics m = row_count;
  if n + m <> 0 then raise exception 'FALHOU 3.4: sem ministério alterou/excluiu'; end if;
  raise notice 'OK 3.4: sem ministério não edita nem exclui';
end $$;

-- =============================================================================
-- 4) VISITANTE NÃO LOGADO (anon)
-- =============================================================================
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

do $$ declare n int; begin
  select count(*) into n from public.musicas;
  if n <> 0 then raise exception 'FALHOU 4.1: anon viu % música(s)', n; end if;
  raise notice 'OK 4.1: anon não lê';
end $$;

do $$ begin
  insert into public.musicas (titulo, tom_original, conteudo) values ('[TESTE RLS] anon', 'C', '<p>x</p>');
  raise exception 'FALHOU 4.2: anon inseriu música';
exception when insufficient_privilege then
  raise notice 'OK 4.2: anon não insere';
end $$;

-- =============================================================================
reset role;
rollback;   -- desfaz TUDO: ministérios, músicas e configurações de teste
