# Vale das Sombras — Capítulo 1: A Casa de Augusto

Branch `feature/capitulo-1`. TV do mestre, celular de cada personagem e três minigames:
**Caixa azul**, **Carta** e **Relógio de bolso**. O teste multiplayer da raiz do repositório
(e o site no ar, na `main`) não foi mexido.

## Dois modos

- **Celulares e TV separados (internet):** cada aparelho abre o site e escolhe quem é. Os
  eventos passam pelo Supabase (tabela `rpg_events`), com atualização a cada 2 s e aviso na
  hora pelo Realtime. A TV mostra quem está com o celular na sala e tem o botão
  **Convidar** (QR code com o link da sala).
  **Precisa da migração do banco** (`sql/migracao_capitulo1.sql`) para os desafios, pistas
  mostradas ao grupo e vida/coragem. Sem ela, cena, dado e dar item funcionam e o resto
  mostra "Falta aplicar a migração do Capítulo 1".
- **Só este computador (teste):** as telas conversam entre janelas do mesmo navegador, sem
  internet. "Abrir as 4 telas neste computador" abre TV e os três celulares.

Sala padrão: `AUGUSTO1` (separada do protótipo, que usa `SOMBRAS2026`).

## Como jogar em família (depois da migração e da publicação)

1. Na TV (ou notebook ligado nela): abrir o site, escolher "Celulares e TV separados", a
   sala, e **TV do mestre**. Tocar **Tela cheia**.
2. Tocar **Convidar**: cada celular lê o QR code, abre o link e escolhe o personagem.
3. As fichas na TV mostram "Com o celular na sala".
4. O narrador (ChatGPT por voz) conta a história; o mestre troca a cena e envia os
   desafios pelo painel. Os jogadores também acham os desafios tocando nos objetos.

## Os desafios

- **Caixa azul:** três discos na frente da caixa, 8 símbolos cada; toca num disco pequeno
  para trazê-lo grande e gira arrastando ou com ◀ ▶. Começa com sol, lua e estrela no alto,
  igual à arte; a marca embaixo ("Virar a caixa") diz a resposta. Dá 2 pistas e a
  engrenagem de latão.
- **Carta:** três pedaços rasgados com a tinta quase sumida. Arrastar a lente (luz de vela)
  mostra o texto e as estrelinhas escondidas; ▲ ▼ põe os pedaços em ordem. Texto aprovado:
  "Não confiem em tudo o que veem. Procurem a pequena caixa azul. E não deixem que alguém
  esqueça quem é." Dá a pista "A carta inteira".
- **Relógio de bolso:** três eixos com o tamanho marcado; quatro engrenagens (uma com dentes
  quebrados, que trava o mecanismo). Arrastar até o eixo ou tocar na peça e depois no eixo.
  "Dar corda" faz os ponteiros pararem numa hora (`TEXTOS.relogio.hora`, provisória: 11:40,
  o narrador decide). Dá a pista "A hora do relógio de bolso".

Em todos: errar só diz quanto está certo (nunca bloqueia), dicas em 3 degraus com o tempo
ou liberadas pelo mestre, "Resolver para..." no painel, a recompensa sai uma vez só, e o
progresso continua depois de atualizar a página. A TV nunca mostra resposta, posição de peça
nem texto de dica, e nada disso vai para o banco.

## Arquivos

```
index.html                as telas
css/cap1.css              o visual
js/config.js              Project URL e Publishable key (só dados públicos)
js/textos.js              TODOS os textos de história (revisar)
js/enigmas.js             dados dos enigmas (símbolos, respostas, marcas, dicas)
js/cenas.js               cenas em camadas e áreas de toque (em %)
js/estado.js              estado da sala a partir dos eventos
js/rede.js                modo local e modo online (Supabase)
js/caixa.js, carta.js, relogio.js   os minigames (desafio_base.js: dicas e resultado)
js/arte.js, arte_lista.js           arte pronta ou desenho provisório
js/vendor/                supabase-js 2.118.0 e qrcode-generator 1.4.4 (MIT)
sql/                      migração do banco e a explicação
arte_nova/, arte/         originais do ChatGPT e artes prontas
ferramentas/preparar_arte.py
PROMPTS_ARTE.md
teste/navegador.js        modo local: TV e 3 celulares, todos os desafios, telas
teste/online.js           modo online com 4 aparelhos separados e Supabase simulado
                          (MIGRADO=0 simula o banco de hoje)
teste/real.js             modo online contra o Supabase de verdade (sala de teste)
```

## Arte

Já são do ChatGPT: as seis cenas, carta, caixa e porta-retratos da sala, a frente da caixa,
o disco e os retratos. Ainda provisórios: os 8 símbolos, o fundo e a caixa aberta, os ícones
da mochila, as peças do relógio e o papel da carta (ver `PROMPTS_ARTE.md`).
