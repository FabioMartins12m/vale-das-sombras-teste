# Vale das Sombras — teste multiplayer

Protótipo para provar a **sincronização entre aparelhos**: o tablet é a central da
aventura, os celulares são dos jogadores (Pai, Natasha, Vitória e Miguel). Site estático
(HTML, CSS e JavaScript), banco no Supabase, publicado pelo GitHub Pages.

O que já funciona:

- **Sala** por código (padrão `SOMBRAS2026`), com estados Desconectado, Conectando,
  Conectado e Erro de conexão.
- **Cenários** Floresta dos Ecos, Caverna dos Cristais e Casa Abandonada: quem troca,
  troca para todos.
- **D20** com sorteio criptográfico do navegador; o resultado aparece para todos
  ("Miguel rolou D20: 17 — Sucesso.") e fica no histórico.
- **Mochila** de cada jogador (Chave antiga, Lanterna, Cristal azul, Pergaminho): pegar e
  largar, sincronizado, e igual depois de atualizar a página.
- Visões **Central** (cenário grande, quem está na sala, último dado, histórico, todas as
  mochilas) e **Jogador** (cenário, dado, minha mochila, histórico curto).

A sincronização é por consulta a cada 2 segundos. Supabase Realtime fica para depois.

## Como usar

1. Abra o site no Chrome.
2. Preencha a **Project URL** (`https://xxxx.supabase.co`) e a **Publishable key**
   (`sb_publishable_...`). Onde achar: no painel do Supabase, **Project Settings > API Keys**
   (a chave) e **Project Settings > Data API** ou o botão **Connect** (a URL).
3. Escolha quem é você e toque em **Conectar à sala**.
4. Toque em **Copiar link da sala** e mande para os outros aparelhos: o link já leva a
   URL, a chave pública e o código da sala (depois do `#`, que não vai para o servidor do site).

Nunca use aqui a senha do banco, a secret key (`sb_secret_...`) nem a `service_role`.
O site recusa essas chaves se forem coladas.

As configurações ficam guardadas no próprio aparelho (`localStorage`).

## Teste em dois aparelhos

1. No tablet: conectar como **Pai**, visão **Central**.
2. No celular: abrir o link da sala, escolher **Miguel**, **Conectar**.
3. No celular, tocar **Caverna**: o tablet deve trocar em até ~2 s.
4. No celular, **Rolar D20**: o tablet mostra "Miguel rolou D20: N — ..." no histórico.
5. No celular, pegar **Lanterna** duas vezes e largar uma; atualizar a página e conectar
   de novo: a mochila continua com 1 Lanterna. O tablet mostra a mesma coisa.
6. Num terceiro aparelho (ou aba anônima), entrar na sala `OUTRASALA`: não vê nada da
   `SOMBRAS2026`, e vice-versa.
7. Desligar o Wi-Fi de um aparelho: aparece "Erro de conexão" e a faixa vermelha; ao
   religar, volta sozinho.

## Arquivos

```
index.html            telas de entrada e de jogo
css/style.css         visual
js/supabase.js        acesso ao banco (nomes das colunas em COLUNAS)
js/app.js             estado da sala, desenho, dado, mochila
js/vendor/            biblioteca @supabase/supabase-js 2.118.0 (UMD, MIT)
sql/README.md         esquema, políticas e limites de segurança
teste/navegador.js    teste automático com um Supabase simulado
```

## Teste automático

`node teste/navegador.js` (precisa de Playwright e Chromium). Usa um Supabase **falso**,
em memória: prova a lógica do site com tablet e celulares simulados, não o banco real.
`ID=uuid node teste/navegador.js` repete com `id` em uuid.
