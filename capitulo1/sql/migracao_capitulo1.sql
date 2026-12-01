-- =====================================================================
-- Vale das Sombras · Capítulo 1 · migração do banco
-- NÃO FOI EXECUTADA. Rode no Supabase (SQL Editor) só depois de revisar.
-- Explicação completa em capitulo1/sql/README.md.
-- =====================================================================

-- 0) CONFERIR ANTES (só leitura): o nome da regra que hoje limita a coluna kind.
--    O esperado é rpg_events_kind_check. Se vier outro nome, troque no passo 1.
select conname, pg_get_constraintdef(oid) as regra
from pg_constraint
where conrelid = 'public.rpg_events'::regclass and contype = 'c';

-- 1) e 2) A MIGRAÇÃO (tudo ou nada: se um passo falhar, nada muda)
begin;

-- 1) Aceitar os tipos de evento do Capítulo 1, mantendo os três de hoje.
--    status    = vida e coragem que o mestre muda
--    clue      = pista que alguém mostra ao grupo
--    challenge = o mestre envia, cancela, resolve, reinicia desafio, libera dica
--    progress  = o jogador abriu, fechou, pediu dica, concluiu um desafio
alter table public.rpg_events drop constraint if exists rpg_events_kind_check;
alter table public.rpg_events add constraint rpg_events_kind_check
  check (kind in ('scene', 'roll', 'item', 'status', 'clue', 'challenge', 'progress'));

-- 2) Limite de tamanho do payload: o jogo manda no máximo umas dezenas de bytes;
--    2000 bytes deixa folga e impede alguém de encher a tabela com texto enorme.
--    "not valid" = não confere as linhas antigas, só as novas.
alter table public.rpg_events add constraint rpg_events_payload_tamanho
  check (pg_column_size(payload) <= 2000) not valid;

commit;

-- As políticas RLS NÃO mudam: continuam só "ler" (select) e "inserir" (insert)
-- para a chave pública. Ninguém pela chave pública consegue alterar ou apagar.

-- ---------------------------------------------------------------------
-- 3) OPCIONAL (não faz parte da migração; só se você quiser apertar mais):
--    aceitar só os nomes dos jogadores e salas com letras, números, - e _.
--    Os nomes antigos (Pai, Miguel...) ficam para o protótipo da main continuar.
-- ---------------------------------------------------------------------
-- begin;
-- drop policy "prototype_add_events" on public.rpg_events;
-- create policy "prototype_add_events" on public.rpg_events for insert to anon
--   with check (
--     actor in ('pai', 'miguel', 'vitoria', 'natasha', 'Pai', 'Miguel', 'Vitória', 'Natasha')
--     and room ~ '^[A-Z0-9_-]{4,20}$'
--   );
-- commit;

-- ---------------------------------------------------------------------
-- DESFAZER (só se precisar voltar ao banco de antes). Os eventos novos
-- precisam sair antes, senão a regra antiga não aceita a tabela como está.
-- ---------------------------------------------------------------------
-- begin;
-- delete from public.rpg_events where kind in ('status', 'clue', 'challenge', 'progress');
-- alter table public.rpg_events drop constraint if exists rpg_events_payload_tamanho;
-- alter table public.rpg_events drop constraint if exists rpg_events_kind_check;
-- alter table public.rpg_events add constraint rpg_events_kind_check
--   check (kind in ('scene', 'roll', 'item'));
-- commit;
