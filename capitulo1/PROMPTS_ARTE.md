# Prompts de arte — Capítulo 1

Salve cada imagem em `capitulo1/arte_nova/` com o **nome exato** (ex.: `cena_jantar.png`)
e rode `python3 capitulo1/ferramentas/preparar_arte.py`. O script corta, tira o fundo,
encaixa no tamanho certo e liga no jogo. O que ainda não chegou continua provisório.

## Já no jogo

| Nome | De onde veio |
|---|---|
| `cena_chegada` | vilarejo e Torre do Relógio |
| `cena_fachada` | casa de Augusto com o portão |
| `cena_corredor` | corredor com a porta fechada no fim |
| `cena_carta` | close da carta com lacre |
| `cena_caixa` | close da caixa azul (esta é a **caixa oficial**: fechadura redonda na frente) |
| `retrato_pai`, `_miguel`, `_vitoria`, `_natasha` | recortados do painel de referência (servem; versões avulsas melhorariam a nitidez) |

Painéis e a caixa de engrenagens marrom ficaram em `referencia/` (só referência: têm texto
gravado ou não combinam com a caixa oficial).

## Regras para todas

1. **Cole o ESTILO no começo de cada pedido** e anexe a imagem indicada, para manter a mesma casa e a mesma caixa.
2. **Nenhuma letra, número ou palavra dentro da imagem.** Todo texto do jogo é HTML.
3. Peças soltas: **fundo transparente** (se não der, branco liso, sem sombra no chão), nada encostando na borda.
4. Os símbolos e textos da arte **não decidem nada**: a resposta do enigma é do jogo.

**ESTILO**
> Ilustração digital pintada, fantasia sombria para família, no estilo de jogos de
> investigação e objetos escondidos. Noite, azul-marinho profundo, detalhes em dourado
> envelhecido, luz quente de vela contrastando com o azul, madeira envelhecida, latão,
> veludo bordô, papel antigo. Mistério sem sustos, sem sangue. Sem nenhum texto, letra ou
> número na imagem.

## 1. `cena_jantar` · 16:9 (anexar a imagem do corredor)
> [ESTILO] Sala de jantar da mesma casa da imagem anexada, à noite, vista de frente, um
> pouco de cima. Mesa comprida no centro com toalha bordô, pratos e talheres postos para
> visitas, três castiçais acesos. À esquerda, um aparador de madeira encostado na parede,
> com o tampo vazio. Ao fundo, uma janela alta com a lua e, ao longe, a Torre do Relógio.
> À direita, a entrada escura de um corredor. A casa está vazia e silenciosa. Não desenhe
> carta, caixa nem porta-retratos. Deixe espaço livre na mesa, no centro e um pouco à
> direita do centro.

## 2. `obj_caixa` · quadrada (anexar a imagem da caixa azul)
> [ESTILO] A mesma pequena caixa azul da imagem anexada, com as cantoneiras de latão e a
> fechadura redonda na frente, sozinha, vista de três quartos e um pouco de cima, como se
> estivesse sobre uma mesa. Fundo transparente.

## 3. `obj_carta` · quadrada
> [ESTILO] Um envelope antigo levemente amassado, fechado com lacre de cera vermelha,
> visto de cima em ângulo, sozinho. Fundo transparente.

## 4. `obj_foto` · retrato
> [ESTILO] Um porta-retratos antigo de moldura dourada, em pé, com o vidro rachado num
> canto; a foto dentro é escura e indistinta, só silhuetas. Fundo transparente.

## 5. `caixa_tampa` · quadrada, 1:1 (anexar a imagem da caixa azul)
> [ESTILO] A frente da mesma caixa azul da imagem anexada, vista exatamente de frente,
> reta, sem perspectiva, ocupando a imagem inteira, com as cantoneiras de latão nos quatro
> cantos. No centro, um grande círculo vazio e liso, quase da largura da frente, sem
> fechadura e sem desenhos (lá o jogo encaixa as peças). Fundo transparente.

## 6. `caixa_anel_1` · quadrada, 1:1
> [ESTILO] Um anel circular de latão envelhecido e esmalte azul-escuro, visto exatamente
> de frente, perfeitamente redondo e centralizado, como peça de uma fechadura antiga. O
> anel é largo: o furo do meio tem cerca de 3/4 do diâmetro externo. Sobre a faixa do anel,
> 8 encaixes redondos vazios, igualmente espaçados (um em cima, um embaixo, um de cada lado
> e quatro nas diagonais). Sem símbolos, encaixes vazios, furo do meio vazio. Fundo transparente.

## 7. `caixa_anel_2` · quadrada, 1:1
> Igual ao anterior, mesma peça e mesmo material, mas o furo do meio tem cerca de 2/3 do
> diâmetro externo. 8 encaixes vazios igualmente espaçados. Fundo transparente.

## 8. `caixa_anel_3` · quadrada, 1:1
> Igual aos anteriores, menor: o furo do meio tem cerca de metade do diâmetro externo.
> 8 encaixes vazios igualmente espaçados. Fundo transparente.

## 9. `caixa_centro` · quadrada, 1:1 (anexar a imagem da caixa azul)
> [ESTILO] O medalhão redondo de latão do centro da fechadura da imagem anexada, com o
> símbolo de três voltas em relevo, visto exatamente de frente, centralizado. Fundo transparente.

## 10. `caixa_base` · quadrada, 1:1
> [ESTILO] O fundo da mesma caixa azul, visto de baixo: madeira azul gasta e arranhada,
> borda de latão, manchas de tempo. No centro, uma área mais clara e lisa, gasta, como se
> algo tivesse sido gravado ali. Sem símbolos. Fundo transparente.

## 11. `caixa_aberta` · quadrada, 1:1
> [ESTILO] A mesma caixa azul aberta, vista de cima: interior forrado de veludo bordô
> gasto. Dentro, uma pequena engrenagem de latão e um papel dobrado com o desenho de um
> mostrador de relógio sem ponteiros. Fundo transparente.

## 12. `simbolos_folha` · paisagem 2:1
> [ESTILO] Uma folha com 8 símbolos de latão dourado envelhecido em relevo, organizados
> numa grade de 4 colunas e 2 linhas, bem separados, cada um centralizado no seu espaço,
> nesta ordem: em cima, uma lua crescente, um sol, uma estrela de cinco pontas, um olho
> aberto; embaixo, uma chave antiga, uma torre de relógio, duas ondas, uma folha.
> Silhuetas simples e bem legíveis de longe, de frente, sem moldura. Fundo transparente.

## 13. `itens_folha` · paisagem 3:2
> [ESTILO] Uma folha com 5 objetos de inventário de RPG, numa grade de 3 colunas e
> 2 linhas, bem separados, cada um centralizado no seu espaço, nesta ordem: em cima, uma
> chave antiga de ferro, uma lanterna de mão antiga acesa, um cristal azul que brilha de
> leve; embaixo, um pergaminho enrolado com barbante, uma pequena engrenagem de latão; o
> último espaço fica vazio. Fundo transparente.

## Opcional: retratos avulsos (`retrato_pai`, `retrato_miguel`, `retrato_vitoria`, `retrato_natasha`)
Os recortes do painel já funcionam. Se quiser mais nitidez, peça cada um separado, anexando o
painel: "o mesmo personagem da imagem anexada, retrato de busto, de frente, quadrado, fundo
azul-marinho escuro liso, sem moldura e sem nome".

Depois que a `cena_jantar` chegar, abra o jogo com `?editar=1` e ajuste as áreas de toque
em cima dos objetos (arrastar e puxar o canto); o botão "Copiar" dá o trecho para `js/cenas.js`.
