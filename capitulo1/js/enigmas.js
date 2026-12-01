/* Dados dos enigmas (a parte que o celular precisa para conferir a resposta).
 *
 * A resposta fica aqui porque o celular confere sozinho, sem servidor. Num site
 * estático não existe jeito de esconder isso de quem abrir o código: a marca
 * embaixo da caixa (que leva à resposta) também precisa estar no celular.
 * O que NÃO entra aqui, nunca: a verdade do mistério (o narrador guarda).
 * A TV nunca recebe posição de disco nem resposta: só "abriu", "pediu dica" e "concluiu".
 */
window.ENIGMAS = {
  // Os 8 símbolos que aparecem nos discos (ordem no sentido horário, a partir do alto).
  simbolos: ['lua', 'sol', 'estrela', 'olho', 'chave', 'torre', 'onda', 'folha'],
  nomesSimbolos: {
    lua: 'Lua', sol: 'Sol', estrela: 'Estrela', olho: 'Olho',
    chave: 'Chave', torre: 'Torre', onda: 'Onda', folha: 'Folha'
  },

  caixa: {
    // Os três discos da frente da caixa (o nome 'aneis' ficou do primeiro desenho).
    // Cada disco tem os 8 símbolos numa ordem diferente (para não bastar girar tudo junto).
    aneis: [
      ['lua', 'sol', 'estrela', 'olho', 'chave', 'torre', 'onda', 'folha'], // 1: esquerda
      ['olho', 'folha', 'torre', 'sol', 'onda', 'lua', 'estrela', 'chave'], // 2: meio
      ['chave', 'onda', 'sol', 'folha', 'lua', 'estrela', 'olho', 'torre']  // 3: direita
    ],
    // Como a caixa aparece na arte da sala (sol, lua, estrela): o jogo começa assim.
    inicio: ['sol', 'lua', 'estrela'],
    // Símbolo que precisa ficar no alto de cada disco (da esquerda para a direita).
    resposta: ['torre', 'olho', 'lua'],
    // A marca gravada embaixo: os mesmos símbolos, fora de ordem, com os pontinhos.
    marca: [
      { simbolo: 'olho', pontos: 2 },
      { simbolo: 'torre', pontos: 1 },
      { simbolo: 'lua', pontos: 3 }
    ],
    // Pistas que vão para o diário de quem abrir (ids de TEXTOS.pistas).
    recompensa: ['engrenagem', 'mostrador'],
    // Item que vai para a mochila (id de TEXTOS.itens).
    item: 'engrenagem',
    // Segundos até cada dica ficar disponível (contando desde que abriu a caixa).
    dicasEm: [45, 100, 160]
  },

  carta: {
    // Estrelinhas escondidas (só aparecem sob a lente) em cada pedaço, na ordem certa.
    estrelas: [1, 2, 3],
    // Ordem em que os pedaços aparecem no começo (índices de TEXTOS.carta.trechos).
    inicio: [2, 0, 1],
    recompensa: ['carta'],
    item: null,
    dicasEm: [40, 90, 150]
  },

  relogio: {
    // Eixos (x, y e raio em % do mostrador) e a peça que vai em cada um.
    // A manivela fixa fica em (18, 72); os círculos encostam uns nos outros.
    manivela: { x: 20, y: 72, r: 9 },
    eixos: [
      { x: 38, y: 47, r: 21, peca: 'grande' },
      { x: 64, y: 26, r: 11, peca: 'pequena' },
      { x: 73, y: 51, r: 16, peca: 'media' }
    ],
    // Peças na bandeja (a quebrada tem o tamanho da média, mas trava o mecanismo).
    pecas: {
      grande: { r: 21, dentes: 16 },
      pequena: { r: 11, dentes: 9 },
      media: { r: 16, dentes: 12 },
      quebrada: { r: 16, dentes: 12, quebrada: true }
    },
    bandeja: ['media', 'quebrada', 'pequena', 'grande'],
    recompensa: ['registro'],
    item: null,
    dicasEm: [45, 100, 160]
  }
};
