# Banco: tabela `public.rpg_events`

O site grava **um evento por linha** e nunca altera nem apaga linhas. O estado da sala
(cenário, mochilas, último dado) é recalculado lendo os eventos da sala em ordem de `id`.

## Esquema (do `supabase.sql`, conferido no banco real)

```sql
create table if not exists public.rpg_events (
  id bigint generated always as identity primary key,
  room text not null check (char_length(room) between 4 and 20),
  actor text not null check (char_length(actor) between 1 and 40),
  kind text not null check (kind in ('scene','roll','item')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
```

Conferência feita pela API com a chave pública (só leitura): `select=id,room,actor,kind,payload,created_at`
responde 200; uma coluna inexistente responde 400 (`42703`); `UPDATE` e `DELETE` respondem
`permission denied` (42501). Os nomes ficam em `js/supabase.js`, no objeto `COLUNAS`.

## O que o site grava

| `kind` | `payload` | Exemplo no histórico |
|---|---|---|
| `scene` | `{"cena": "floresta" \| "caverna" \| "casa"}` | Pai levou o grupo para: Caverna dos Cristais. |
| `roll` | `{"lados": 20, "valor": 1..20}` | Miguel rolou D20: 17 — Sucesso. |
| `item` | `{"acao": "add" \| "del", "jogador": "...", "item": "..."}` | Vitória pegou: Lanterna. |

O código da sala vai de 4 a 20 letras ou números (a mesma regra do `check` do banco).

**Presença** ("Na sala agora") não usa a tabela: vem do canal de presença do Supabase
Realtime, um por sala. Quem fecha a aba ou perde a conexão some sozinho. Assim não foi
preciso criar um `kind` novo nem mexer no banco.

## Políticas (do `supabase.sql`)

| Operação | Para `anon` | Situação |
|---|---|---|
| `SELECT` | `using (true)` | necessária: ler os eventos |
| `INSERT` | `with check (true)` | necessária: gravar evento |
| `UPDATE` | sem política e sem `grant` | negada (conferido) |
| `DELETE` | sem política e sem `grant` | negada (conferido) |

São só as operações que o teste usa. Nada foi alterado no banco.

## Limite honesto da segurança

Não há login. Quem tiver a Project URL e a Publishable key (que estão no site, porque o
navegador precisa delas) consegue ler **todas** as salas e gravar eventos em qualquer uma
pela API, sem usar o site, inclusive inventar um resultado de dado ou gravar um texto
qualquer no `payload`. O código da sala separa as partidas, mas **não é senha**. O site
mostra tudo como texto (nunca como HTML) e ignora eventos fora do formato acima.

Para o teste em família, sem dados pessoais, isso é aceitável. Antes de abrir ao público:
login (Supabase Auth, mesmo anônimo) e políticas por sala.

Um reforço barato, **não aplicado** (só com sua autorização), é apertar o `INSERT`:

```sql
-- EXEMPLO, não executado.
-- drop policy "prototype_add_events" on public.rpg_events;
-- create policy "prototype_add_events" on public.rpg_events for insert to anon
-- with check (
--   actor in ('Pai','Natasha','Vitória','Miguel')
--   and pg_column_size(payload) < 500
-- );
```

## Limpar os eventos de teste

O teste automático (`teste/real.js`) grava nas salas `TESTECLAUDE1` e `TESTECLAUDE2`.
A chave pública não apaga nada; para limpar, no SQL Editor do Supabase:

```sql
delete from public.rpg_events where room in ('TESTECLAUDE1', 'TESTECLAUDE2');
```
