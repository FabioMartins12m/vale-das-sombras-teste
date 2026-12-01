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

Também já no jogo (lote 2): `simbolos_folha` (os 8 símbolos), `itens_folha` (5 ícones da
mochila), `caixa_base` e `caixa_aberta`.

## O que falta

Só as peças do **relógio de bolso** (hoje desenho provisório):

1. `relogio_fundo` · quadrada: o relógio de bolso aberto, visto de frente, só a caixa de
   latão e a placa escura de dentro, **sem engrenagens** (o jogo põe por cima), com alguns
   rubis. Fundo transparente.
2. `relogio_face` · quadrada: o mostrador do relógio, de frente, com os números, **sem
   ponteiros** (o jogo desenha os ponteiros). Fundo transparente.
3. `eng_grande`, `eng_media`, `eng_pequena`, `eng_quebrada`, `eng_manivela` · quadradas:
   engrenagens de latão vistas de frente, centralizadas, fundo transparente. A grande com
   16 dentes, a média com 12, a pequena com 9, a manivela com 8 e mais escura; a
   **quebrada é igual à média, mas com três dentes seguidos faltando e uma rachadura**
   (tem que dar para ver a diferença de longe).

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

## Opcional: retratos avulsos (`retrato_pai`, `retrato_miguel`, `retrato_vitoria`, `retrato_natasha`)
Os recortes do painel já funcionam. Se quiser mais nitidez, peça cada um separado, anexando o
painel: "o mesmo personagem da imagem anexada, retrato de busto, de frente, quadrado, fundo
azul-marinho escuro liso, sem moldura e sem nome".

Depois que a `cena_jantar` chegar, abra o jogo com `?editar=1` e ajuste as áreas de toque
em cima dos objetos (arrastar e puxar o canto); o botão "Copiar" dá o trecho para `js/cenas.js`.
