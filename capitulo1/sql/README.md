# Migração do banco para o Capítulo 1

**Status: preparada, NÃO executada.** O arquivo é `migracao_capitulo1.sql`.

## Por que precisa

Hoje a tabela `public.rpg_events` só aceita três tipos de evento na coluna `kind`:
`scene`, `roll` e `item`. O Capítulo 1 precisa avisar a TV e os celulares de mais coisas:

| Tipo novo | Quando acontece | Exemplo do que vai no `payload` |
|---|---|---|
| `challenge` | o mestre envia, cancela, resolve ou reinicia um desafio, ou libera uma dica | `{"acao":"desafio_enviar","desafio":"caixa","para":"miguel"}` |
| `progress` | o jogador abre, fecha, pede dica ou conclui um desafio | `{"acao":"desafio_concluiu","desafio":"carta"}` |
| `clue` | alguém mostra uma pista ao grupo | `{"pista":"carta"}` |
| `status` | o mestre muda vida ou coragem | `{"jogador":"natasha","coragem":9}` |

Os três de hoje continuam: `scene` (cena), `roll` (dado), `item` (dar item a alguém).

**O que nunca vai para o banco:** posição dos discos, ordem dos pedaços da carta,
engrenagens encaixadas, resposta de enigma e texto das dicas. Isso fica só no celular
de quem joga. O banco só sabe "Miguel abriu a caixa", "pediu a dica 2", "concluiu".

## O que a migração muda

1. **Troca a regra da coluna `kind`** para aceitar os sete tipos (os três de hoje e os quatro novos).
2. **Põe um limite de tamanho no `payload`** (2000 bytes). Os eventos do jogo têm umas
   dezenas de bytes; o limite só impede alguém de encher a tabela com texto gigante.

Os dois passos rodam juntos (`begin` / `commit`): ou entram os dois, ou nenhum.

## O que NÃO muda

- **As políticas RLS ficam iguais.** A chave pública continua podendo só **ler** e **inserir**.
  Não pode alterar nem apagar (conferido no banco real: `UPDATE` e `DELETE` dão
  `permission denied`). A política de inserir já aceita qualquer `kind`; quem bloqueia hoje é
  a regra da coluna, e é só ela que a migração troca.
- **RLS continua ligado.** Nada é desligado para contornar erro.
- O protótipo da `main` continua funcionando: ele só usa `scene`, `roll` e `item`.

## Passo opcional (não incluído)

No fim do arquivo há um bloco **comentado** que aperta a política de inserir: só aceita os
nomes dos jogadores e códigos de sala com letras, números, `-` e `_`. Ajuda contra bagunça,
mas **não é segurança de verdade**: quem tiver a chave pública ainda pode gravar como "pai".

## O limite honesto

Sem login, o código da sala não é senha. Quem tiver o endereço do site lê qualquer sala e
pode gravar eventos (até se passar pelo mestre ou "concluir" um desafio pela API, sem jogar).
Para jogo em família, sem dado pessoal, está aceitável. Para abrir ao público, o caminho é
login (Supabase Auth, mesmo anônimo) e políticas por sala.

## Como aplicar (quando você aprovar)

1. Supabase → projeto `vale-das-sombras` → **SQL Editor**.
2. Rode só o **passo 0** e confira se aparece `rpg_events_kind_check`.
3. Rode o bloco `begin ... commit` (passos 1 e 2).
4. Abra o Capítulo 1 em modo online e envie um desafio: deve chegar no celular.

Para desfazer, há um bloco **DESFAZER** comentado no fim do arquivo.
