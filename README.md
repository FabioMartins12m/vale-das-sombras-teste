# Vale das Sombras — teste multiplayer

Protótipo para provar a **sincronização entre aparelhos**: o tablet é a central da
aventura, os celulares são dos jogadores (Pai, Natasha, Vitória e Miguel). Site estático
(HTML, CSS e JavaScript), banco no Supabase (projeto `vale-das-sombras`), publicado pelo
GitHub Pages.

O que funciona:

- **Sala** por código (padrão `SOMBRAS2026`, de 4 a 20 letras ou números), com estados
  Desconectado, Conectando, Conectado e Erro de conexão.
- **Cenários** Floresta dos Ecos, Caverna dos Cristais e Casa Abandonada: quem troca,
  troca para todos (consulta ao banco a cada 2 s).
- **D20** com sorteio criptográfico do navegador; o resultado aparece para todos
  ("Miguel rolou D20: 17 — Sucesso.") e fica no histórico.
- **Mochila** de cada jogador (Chave antiga, Lanterna, Cristal azul, Pergaminho): pegar e
  largar, sincronizado, e igual depois de atualizar a página.
- **Na sala agora**: quem está com o site aberto, pela presença do Supabase Realtime.
- Visões **Central** (cenário grande, presença, último dado, histórico, todas as mochilas)
  e **Jogador** (cenário, dado, minha mochila, histórico curto).

## Como entrar

A Project URL e a Publishable key já vêm preenchidas (`js/config.js`). Basta:

1. Abrir o site no Chrome.
2. Conferir o código da sala (`SOMBRAS2026`).
3. Escolher quem é você e tocar em **Conectar à sala**.

Para outro projeto Supabase, troque a URL e a chave na tela de entrada (fica guardado no
aparelho) ou em `js/config.js`. A chave fica em **Project Settings > API Keys** e a URL no
botão **Connect** do painel. Use **só** a Publishable key (`sb_publishable_...`): nunca a
senha do banco, a secret key (`sb_secret_...`) nem a `service_role`. O site recusa essas
chaves se forem coladas.

**Copiar link da sala** gera um link com a sala, a URL e a chave pública (depois do `#`,
que não vai para o servidor do site) para mandar aos outros aparelhos.

## Teste em dois aparelhos

1. No tablet: abrir o site, escolher **Pai**, **Conectar à sala**, tocar em **Central**.
2. No celular: abrir o mesmo site (ou o link copiado), escolher **Miguel**, **Conectar**.
3. Em "Na sala agora", no tablet, Pai e Miguel ficam verdes.
4. No celular, tocar **Caverna**: o tablet troca em até ~2 s.
5. No celular, **Rolar D20**: o tablet mostra "Miguel rolou D20: N — ..." no histórico e
   no "Último dado".
6. No celular, tocar **+** na Lanterna duas vezes e **−** uma; atualizar a página e
   conectar de novo: continua 1 Lanterna. O tablet mostra o mesmo em "Mochilas".
7. Num terceiro aparelho (ou aba anônima), entrar na sala `OUTRASALA`: não vê nada da
   `SOMBRAS2026`, e vice-versa.
8. Desligar o Wi-Fi de um aparelho: aparece "Erro de conexão" e a faixa vermelha; ao
   religar, volta sozinho.

## Segurança

O código da sala **não é senha**: quem tiver o endereço do site lê e grava em qualquer
sala. Não coloque dados pessoais. Detalhes em `sql/README.md`.

## Arquivos

```
index.html            telas de entrada e de jogo
css/style.css         visual
js/config.js          Project URL e Publishable key (só dados públicos)
js/supabase.js        acesso ao banco (nomes das colunas em COLUNAS) e presença
js/app.js             estado da sala, desenho, dado, mochila
js/vendor/            @supabase/supabase-js 2.118.0 (UMD, licença MIT)
sql/README.md         esquema, políticas e limites de segurança
teste/navegador.js    teste com um Supabase simulado (erros, queda de conexão, telas)
teste/real.js         teste contra o Supabase de verdade (salas TESTECLAUDE1 e 2)
```

Os testes precisam de Playwright e Chromium: `node teste/navegador.js`,
`node teste/real.js` ou `node teste/real.js https://endereco-do-site/`.
