# Vale das Sombras — Capítulo 1: A Casa de Augusto

**Fase 1** (branch `feature/capitulo-1`): TV do mestre, celular de cada personagem e o
primeiro minigame, a **Caixa azul**. Abre com duplo clique no `index.html`, sem servidor.
O teste multiplayer da raiz do repositório (e o site no ar, na `main`) não foi mexido.

## Como jogar agora (modo local)

Nesta fase as telas conversam entre **janelas do mesmo navegador**, sem banco de dados.
Isso serve para jogar e revisar tudo num computador:

1. Abra `capitulo1/index.html` no Chrome.
2. Toque em **Abrir as 4 telas neste computador** (o Chrome pode pedir para liberar
   pop-ups), ou abra uma janela para cada papel.
3. Na janela da TV, em **Desafios**, envie "A caixa azul" para o Miguel.
4. Na janela do Miguel: **Investigar**, gire os discos, use **Virar a caixa** para ver a
   marca, **Tentar abrir**.

Celulares e TV em aparelhos separados chegam na **Fase 4**, depois da migração do banco,
que precisa da sua aprovação (o banco hoje só aceita `scene`, `roll` e `item`).

## O que tem

- **TV do mestre:** fichas dos três investigadores (retrato, vida e coragem com + e −,
  o que cada um está fazendo, mochila), a cena grande com áreas de toque, as pistas que o
  grupo mostrou, o último dado e o painel: enviar desafio para um personagem, liberar dica,
  resolver para quem ficou preso, reiniciar, trocar de cena e o registro do que aconteceu.
  **A TV nunca mostra a resposta, a posição dos discos nem o texto das dicas.**
- **Celular de cada personagem:** retrato, vida e coragem; abas Cena (arrasta para os
  lados, toca nos objetos, botão "Mostrar onde tocar"), Mochila (dar item a alguém),
  Diário (pistas próprias, "Mostrar ao grupo", e as que os outros mostraram) e Dado.
- **Caixa azul:** três discos na frente da caixa (como na arte da mesa), cada um com 8
  símbolos; toca num disco pequeno para trazê-lo grande e gira arrastando com o dedo ou
  pelos botões ◀ ▶; a marca embaixo da caixa diz quais símbolos e em que disco. Começa
  com sol, lua e estrela no alto, igual à arte. Errar só diz quantos discos estão certos,
  sem bloqueio. Dicas em 3 degraus (45 s, 100 s e 160 s, ou
  na hora, se o mestre liberar). O mestre pode resolver por alguém: os discos giram sozinhos.
  Resolvida uma vez, a pista não duplica, mesmo com evento repetido ou atualizando a página.
- Qualquer um pode achar a caixa tocando nela na cena, ou o mestre pode enviá-la. Quem
  chega depois vê "já foi aberta por ...". Os desafios não têm dono fixo.
- Som opcional com volume e "Menos movimento" em Ajustes.

## Arquivos

```
index.html               as telas
css/cap1.css             o visual
js/textos.js             TODOS os textos de história (provisórios, para revisar)
js/enigmas.js            dados dos enigmas (símbolos, resposta, marca, dicas)
js/cenas.js              cenas em camadas e áreas de toque (em %)
js/arte.js               carrega a arte pronta ou o desenho provisório
js/arte_lista.js         gerado pelo preparar_arte.py
js/estado.js             estado da sala a partir dos eventos
js/rede.js               modo local (Fase 1); o modo Supabase entra na Fase 4
js/cena.js               desenha a cena e o editor de áreas (?editar=1)
js/caixa.js              o minigame da caixa azul
js/som.js                sons feitos na hora
js/app.js                TV, celular, folhas e ajustes
arte_nova/               originais do ChatGPT (você põe aqui)
arte/                    artes prontas (o script gera)
ferramentas/preparar_arte.py
PROMPTS_ARTE.md          os pedidos para o ChatGPT
teste/navegador.js       teste com a TV e os três celulares
```

## Arte

As cenas, os objetos da sala, a frente da caixa, o disco e os retratos já são arte do
ChatGPT; o que falta (símbolos, fundo e caixa aberta, itens) segue provisório. A arte
vem do ChatGPT pelos pedidos de `PROMPTS_ARTE.md`: salve em `arte_nova/` com o nome da
lista e rode `python3 capitulo1/ferramentas/preparar_arte.py`.

## Teste

`node capitulo1/teste/navegador.js` (Playwright e Chromium): TV a 1920×1080, 1280×720
e 1024×768; celulares a 360, 390 e 412 de largura; confere os critérios de aceite que dá
para conferir sem banco.

## Sobre segredo e resposta

A resposta da caixa está no código (`js/enigmas.js`), porque o celular confere sozinho e
a marca que leva à resposta também precisa estar nele. Num site estático não existe jeito
de esconder isso de quem abrir o código. O que **não** está em lugar nenhum do site: a
verdade do mistério, o culpado e a explicação da Torre. Isso fica com o narrador.
