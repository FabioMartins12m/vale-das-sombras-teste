/* Cenas em camadas e áreas tocáveis.
 *
 * Coordenadas em PORCENTAGEM do quadro 16:9 da cena (0 a 100), então valem em
 * qualquer tamanho de tela. Para acertar depois que a arte chegar, abra o site com
 * ?editar=1, arraste e redimensione as áreas e copie o resultado (botão "Copiar").
 *
 * camadas: imagens empilhadas (a primeira é o fundo). Cada camada de objeto tem a
 *   caixa onde ela fica (x, y, l = largura; a altura vem da proporção da imagem).
 * areas: o que dá para tocar. acao:
 *   'desafio:<id>'  abre o desafio (minigame)
 *   'olhar:<id>'    mostra o texto de TEXTOS.objetos[id]
 *   'ir:<id>'       pede ao narrador para ir à cena <id> (só o mestre troca a cena)
 *   'embreve:<id>'  objeto com desafio ainda não feito
 */
window.CENAS = {
  ordem: ['chegada', 'fachada', 'jantar', 'carta', 'caixa', 'corredor'],

  chegada: { camadas: [{ arte: 'cena_chegada' }], areas: [{ id: 'torre', acao: 'olhar:torre', x: 68, y: 2, l: 15, a: 38 }] },
  fachada: { camadas: [{ arte: 'cena_fachada' }], areas: [{ id: 'porta', acao: 'olhar:entrada', x: 29, y: 44, l: 10, a: 21 }] },

  jantar: {
    camadas: [
      { arte: 'cena_jantar' },
      { arte: 'obj_foto', x: 12.5, y: 31, l: 7, objeto: 'foto' },
      { arte: 'obj_carta', x: 40, y: 63, l: 10, objeto: 'carta' },
      { arte: 'obj_caixa', x: 56, y: 55, l: 10.5, objeto: 'caixa' }
    ],
    areas: [
      { id: 'foto', acao: 'olhar:foto', x: 11, y: 29, l: 10, a: 22 },
      { id: 'carta', acao: 'desafio:carta', x: 38.5, y: 61, l: 13, a: 16 },
      { id: 'caixa', acao: 'desafio:caixa', x: 54.5, y: 52, l: 13.5, a: 19 },
      { id: 'corredor', acao: 'ir:corredor', x: 86, y: 24, l: 13, a: 55 }
    ]
  },

  carta: {
    camadas: [{ arte: 'cena_carta' }],
    areas: [
      { id: 'carta', acao: 'desafio:carta', x: 22, y: 24, l: 54, a: 62 },
      { id: 'relogio', acao: 'desafio:relogio', x: 82, y: 41, l: 17, a: 24 }
    ]
  },
  caixa: { camadas: [{ arte: 'cena_caixa' }], areas: [{ id: 'caixa', acao: 'desafio:caixa', x: 27, y: 18, l: 50, a: 54 }] },
  corredor: { camadas: [{ arte: 'cena_corredor' }], areas: [{ id: 'porta', acao: 'olhar:porta', x: 49, y: 33, l: 10, a: 32 }] }
};

// Desafios que existem no capítulo (os outros entram nas próximas fases).
window.DESAFIOS = {
  caixa: { nome: 'A caixa azul', pronto: true },
  carta: { nome: 'A carta', pronto: true },
  relogio: { nome: 'O relógio de bolso', pronto: true }
};
