# Prompts de arte — Capítulo 1 (Fase 1)

Gere cada imagem no ChatGPT e salve em `capitulo1/arte_nova/` com o **nome exato** da
lista (ex.: `caixa_anel_1.png`). Depois rode:

```
python3 capitulo1/ferramentas/preparar_arte.py
```

O script corta, tira o fundo, encaixa no tamanho certo e liga a imagem no jogo. Imagem
que ainda não chegou continua com o desenho provisório; nada quebra.

## Regras para todas

1. **Cole o ESTILO (abaixo) no começo de cada pedido** e, se puder, anexe a imagem de
   referência visual e uma arte já aprovada, para manter a mesma mão.
2. **Nenhuma letra, número ou palavra dentro da imagem.** Todo texto do jogo é HTML.
3. Objetos, símbolos e itens: **um objeto só, centralizado, fundo transparente** (ou, se
   não der, fundo **branco liso** sem sombra no chão). Nada encostando na borda.
4. Vistos **de frente e de cima** quando o pedido disser: o jogo gira algumas peças.
5. Retratos: personagens **inventados**, no estilo do jogo. **Não use fotos dos seus
   filhos** para gerar os retratos (é dado pessoal de criança indo para um serviço de fora).

## ESTILO (colar no começo de cada pedido)

> Ilustração digital pintada, fantasia sombria para família, no estilo de jogos de
> investigação e objetos escondidos. Noite, azul-marinho profundo, detalhes em dourado
> envelhecido, luz quente de vela contrastando com o azul. Texturas ricas (madeira, latão,
> veludo, papel antigo), cantos escuros, atmosfera de mistério sem sustos, sem sangue, sem
> violência. Sem nenhum texto, letra ou número na imagem.

---

## Lote 1 — Caixa azul (prioridade: é o primeiro minigame)

O jogo monta a caixa em camadas: tampa embaixo, três anéis soltos por cima (que giram) e
os símbolos colocados pelo código nos encaixes. Por isso os anéis vêm **sem símbolos**.

**`caixa_tampa`** · quadrada, 1:1
> [ESTILO] Tampa de uma pequena caixa de madeira laqueada em azul profundo, vista
> exatamente de cima, quadrada, ocupando a imagem inteira, cantos com cantoneiras de latão
> dourado, borda dourada ornamentada. O centro da tampa é liso e escuro (lá vão peças
> separadas). Iluminação de vela vinda de cima à esquerda. Fundo transparente.

**`caixa_anel_1`** · quadrada, 1:1 (anel de fora)
> [ESTILO] Um anel circular de latão e esmalte azul-escuro, visto exatamente de cima,
> perfeitamente redondo e centralizado, como uma peça de cofre antigo. O anel é largo: o
> furo do meio tem cerca de 3/4 do diâmetro externo. Sobre a faixa do anel, 8 encaixes
> redondos vazios, igualmente espaçados (um no topo, um embaixo, um em cada lado e quatro
> nas diagonais). Sem símbolos, sem desenhos dentro dos encaixes. Furo do meio vazio. Fundo
> transparente.

**`caixa_anel_2`** · quadrada, 1:1 (anel do meio)
> Igual ao anterior, mesma peça e mesmo material, mas o furo do meio tem cerca de 2/3 do
> diâmetro externo. 8 encaixes vazios igualmente espaçados. Fundo transparente.

**`caixa_anel_3`** · quadrada, 1:1 (anel de dentro)
> Igual aos anteriores, menor e mais grosso: o furo do meio tem cerca de metade do diâmetro
> externo. 8 encaixes vazios igualmente espaçados. Fundo transparente.

**`caixa_centro`** · quadrada, 1:1
> [ESTILO] Botão central redondo de latão polido, com um pequeno cristal azul no meio,
> visto de cima, centralizado. Fundo transparente.

**`caixa_base`** · quadrada, 1:1
> [ESTILO] O fundo da mesma caixa azul, visto de baixo: madeira azul gasta e arranhada,
> borda de latão, manchas de tempo. O centro tem uma área mais clara e lisa, gasta, como se
> algo tivesse sido gravado ali (o jogo desenha a marca por cima). Sem símbolos. Fundo
> transparente.

**`caixa_aberta`** · quadrada, 1:1
> [ESTILO] A mesma caixa azul aberta, vista de cima: interior forrado de veludo bordô
> gasto. Dentro, uma pequena engrenagem de latão e um papel dobrado com o desenho de um
> mostrador de relógio sem ponteiros. Fundo transparente.

**Símbolos dos anéis** · quadrada, 1:1, cada um num pedido (ou peça os 8 numa folha e
recorte cada um; nomes `simb_lua`, `simb_sol`, `simb_estrela`, `simb_olho`, `simb_chave`,
`simb_torre`, `simb_onda`, `simb_folha`)
> [ESTILO] Um símbolo gravado em relevo de latão dourado envelhecido: **uma lua crescente**
> (troque por: um sol, uma estrela de cinco pontas, um olho aberto, uma chave antiga, uma
> torre de relógio, duas ondas, uma folha). Silhueta simples e bem legível de longe, de
> frente, centralizado, sem moldura e sem fundo. Fundo transparente.

## Lote 2 — Sala de jantar (cena com camadas)

A cena é o **fundo sem os objetos tocáveis**; a carta, a caixa e o porta-retratos vêm
separados e o jogo põe por cima (assim eles podem brilhar, sumir quando pegos, etc.).

**`cena_jantar`** · paisagem 16:9
> [ESTILO] Sala de jantar de uma casa antiga de vilarejo, à noite, vista de frente, um
> pouco de cima. Mesa comprida no centro com toalha bordô, pratos e talheres postos para
> visitas, três castiçais acesos. À esquerda, um aparador de madeira encostado na parede
> (vazio em cima). Ao fundo, janela alta com a lua. À direita, a entrada escura de um
> corredor. A casa está vazia, silenciosa. **Não desenhe carta, caixa nem porta-retratos.**
> Deixe espaço livre na mesa, no centro e um pouco à direita do centro.

**`obj_carta`** · retrato ou quadrada
> [ESTILO] Um envelope antigo, levemente amassado, com lacre de cera vermelha, visto de
> cima em ângulo, como se estivesse sobre a mesa. Fundo transparente.

**`obj_caixa`** · quadrada
> [ESTILO] A pequena caixa azul laqueada com cantoneiras de latão e três anéis na tampa,
> vista de cima em ângulo de três quartos, sobre a mesa. Fundo transparente.

**`obj_foto`** · retrato
> [ESTILO] Um porta-retratos antigo de moldura dourada, em pé, com o vidro rachado num
> canto; a foto dentro é escura e indistinta (só silhuetas). Fundo transparente.

Depois que a cena chegar, abra o jogo com `?editar=1` e ajuste as áreas de toque em cima
dos objetos (arrastar e puxar o canto); o botão "Copiar" dá o trecho para `js/cenas.js`.

## Lote 3 — Retratos (para a TV e os celulares)

Quadrados, busto, de frente, fundo escuro azul liso (o jogo recorta em círculo).
`retrato_pai`, `retrato_miguel`, `retrato_vitoria`, `retrato_natasha`.
> [ESTILO] Retrato de busto de um personagem de RPG de fantasia: [descreva o personagem:
> idade aparente, roupa de viagem, um detalhe marcante]. Olhar curioso e corajoso, luz de
> vela de um lado. Fundo azul-marinho escuro liso.

## Lote 4 — Outras cenas e itens

`cena_chegada` (vila à noite, a Torre do Relógio com os ponteiros parados dominando a
praça), `cena_fachada` (a casa de Augusto, janelas escuras, porta encostada),
`cena_carta` (close da carta aberta sobre a mesa, linhas manuscritas ilegíveis),
`cena_caixa` (close da caixa azul sobre a toalha), `cena_corredor` (corredor estreito com
uma porta fechada no fim), todas 16:9 com o ESTILO.

Itens, quadrados, fundo transparente: `item_chave` (chave antiga de ferro),
`item_lanterna` (lanterna de mão antiga), `item_cristal` (cristal azul que brilha de leve),
`item_pergaminho` (pergaminho enrolado com barbante), `item_engrenagem` (pequena
engrenagem de latão).
