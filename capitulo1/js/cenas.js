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

  chegada: { camadas: [{ arte: 'cena_chegada' }], areas: [] },
  fachada: { camadas: [{ arte: 'cena_fachada' }], areas: [] },

  jantar: {
    camadas: [
      { arte: 'cena_jantar' },
      { arte: 'obj_foto', x: 8, y: 30, l: 9, objeto: 'foto' },
      { arte: 'obj_carta', x: 40, y: 64, l: 10, objeto: 'carta' },
      { arte: 'obj_caixa', x: 56, y: 58, l: 9, objeto: 'caixa' }
    ],
    areas: [
      { id: 'foto', acao: 'olhar:foto', x: 6, y: 26, l: 13, a: 24 },
      { id: 'carta', acao: 'embreve:carta', x: 38, y: 60, l: 14, a: 16 },
      { id: 'caixa', acao: 'desafio:caixa', x: 54, y: 52, l: 13, a: 20 },
      { id: 'corredor', acao: 'ir:corredor', x: 80, y: 20, l: 15, a: 58 }
    ]
  },

  carta: { camadas: [{ arte: 'cena_carta' }], areas: [] },
  caixa: { camadas: [{ arte: 'cena_caixa' }], areas: [{ id: 'caixa', acao: 'desafio:caixa', x: 30, y: 20, l: 40, a: 60 }] },
  corredor: { camadas: [{ arte: 'cena_corredor' }], areas: [] }
};

// Desafios que existem no capítulo (os outros entram nas próximas fases).
window.DESAFIOS = {
  caixa: { nome: 'A caixa azul', pronto: true },
  carta: { nome: 'A carta', pronto: false },
  relogio: { nome: 'O relógio de bolso', pronto: false }
};
