# Banco: tabela `public.rpg_events`

O site grava **um evento por linha** e nunca altera nem apaga linhas. O estado da sala
(cenário, mochilas, último dado) é recalculado lendo os eventos da sala em ordem.

## Colunas que o site usa

Ficam todas em `js/supabase.js`, no objeto `COLUNAS`:

| Papel | Coluna esperada | Situação |
|---|---|---|
| identificador | `id` | confirmada |
| sala | `room` | confirmada |
| quem fez | `actor` | confirmada |
| tipo do evento | `event_type` | **a confirmar** |
| dados do evento (JSON) | `payload` (jsonb) | **a confirmar** |
| hora | `created_at` | **a confirmar** (opcional) |

Se o nome for outro, troque só em `COLUNAS`. Se a coluna errada for usada, o site mostra
"A tabela não tem uma coluna que o site usa (...)".

Tipos de evento gravados: `entrou`, `ping` (presença, a cada 30 s), `cena`, `dado`,
`item_add`, `item_del`.

## Conferir o esquema e as políticas (só leitura)

No Supabase: **SQL Editor**, cole e rode (não altera nada):

```sql
-- colunas
select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'rpg_events'
order by ordinal_position;

-- RLS ligado?
select relname, relrowsecurity from pg_class where relname = 'rpg_events';

-- políticas
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public' and tablename = 'rpg_events';
```

## O que as políticas precisam permitir (e nada mais)

| Operação | Para quem | Precisa? |
|---|---|---|
| `SELECT` | `anon` | sim (ler os eventos da sala) |
| `INSERT` | `anon` | sim (gravar evento) |
| `UPDATE` | ninguém | **não** |
| `DELETE` | ninguém | **não** |

O site faz o `INSERT` sem pedir a linha de volta, então não depende de `RETURNING`.

## Limite honesto da segurança

Não há login. Quem tiver a Project URL e a Publishable key consegue ler **todas** as salas
e gravar eventos em qualquer uma, inclusive pela API, sem usar o site (e, com isso, inventar
um resultado de dado). O código da sala separa as partidas, mas **não é senha**. Para um
teste em família, sem dados pessoais, isso é aceitável. Para algo aberto ao público, o
caminho é login (Supabase Auth, mesmo anônimo) e políticas por sala.

Um reforço barato, que **não** foi aplicado (só com sua autorização), é limitar o que o
`INSERT` aceita, por exemplo:

```sql
-- EXEMPLO, não executado. Ajuste o nome da política existente antes.
-- with check (
--   char_length(room) between 1 and 32
--   and actor in ('Pai','Natasha','Vitória','Miguel')
--   and event_type in ('entrou','ping','cena','dado','item_add','item_del')
-- )
```
