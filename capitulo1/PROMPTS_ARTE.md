# Prompts de arte — Capítulo 1

Salve cada imagem em `capitulo1/arte_nova/` com o **nome exato** (ex.: `cena_jantar.png`)
e rode `python3 capitulo1/ferramentas/preparar_arte.py`. O script corta, tira o fundo,
encaixa no tamanho certo e liga no jogo. O que ainda não chegou continua provisório.

## Já no jogo

| Nome | De onde veio |
|---|---|
| `cena_chegada`, `cena_fachada`, `cena_corredor`, `cena_carta`, `cena_caixa`, `cena_jantar` | as seis cenas avulsas |
| `obj_carta`, `obj_foto`, `obj_caixa` | objetos soltos da sala de jantar |
| `caixa_tampa` | a frente da caixa com o círculo (o script recorta o quadrado do meio) |
| `caixa_disco` | o disco com 8 encaixes (o mesmo nos três discos) |
| `caixa_centro` | o medalhão de três voltas, recortado da `cena_caixa` |
| `retrato_pai`, `_miguel`, `_vitoria`, `_natasha` | recortados do painel de referência |

**A caixa oficial agora é a de três discos na frente** (`obj_caixa`: sol, lua e estrela no
alto). O minigame começa exatamente assim e a resposta é outra. A caixa de fechadura única
(`cena_caixa`) ficou como o close da cena.

Painéis e a caixa de engrenagens marrom ficaram em `referencia/` (só referência).

## O que falta (por ordem de importância)

1. `simbolos_folha` (os 8 símbolos dos discos: hoje são desenho provisório)
2. `caixa_base` (o fundo da caixa, onde aparece a marca)
3. `caixa_aberta` (a caixa aberta com a engrenagem e o papel)
4. `itens_folha` (os ícones da mochila)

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

## `caixa_base` · quadrada, 1:1
> [ESTILO] O fundo da mesma caixa azul de três discos (anexar a imagem dela), visto de baixo: madeira azul gasta e arranhada,
> borda de latão, manchas de tempo. No centro, uma área mais clara e lisa, gasta, como se
> algo tivesse sido gravado ali. Sem símbolos. Fundo transparente.

## `caixa_aberta` · quadrada, 1:1
> [ESTILO] A mesma caixa azul de três discos (anexar a imagem dela) aberta, vista de cima: interior forrado de veludo bordô
> gasto. Dentro, uma pequena engrenagem de latão e um papel dobrado com o desenho de um
> mostrador de relógio sem ponteiros. Fundo transparente.

## `simbolos_folha` · paisagem 2:1
> [ESTILO] Uma folha com 8 símbolos de latão dourado envelhecido em relevo, organizados
> numa grade de 4 colunas e 2 linhas, bem separados, cada um centralizado no seu espaço,
> nesta ordem: em cima, uma lua crescente, um sol, uma estrela de cinco pontas, um olho
> aberto; embaixo, uma chave antiga, uma torre de relógio, duas ondas, uma folha.
> Silhuetas simples e bem legíveis de longe, de frente, sem moldura. Fundo transparente.

## `itens_folha` · paisagem 3:2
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
