/* Dados dos enigmas (a parte que o celular precisa para conferir a resposta).
 *
 * A resposta fica aqui porque o celular confere sozinho, sem servidor. Num site
 * estático não existe jeito de esconder isso de quem abrir o código: a marca
 * embaixo da caixa (que leva à resposta) também precisa estar no celular.
 * O que NÃO entra aqui, nunca: a verdade do mistério (o narrador guarda).
 * A TV nunca recebe posição de anel nem resposta: só "abriu", "pediu dica" e "concluiu".
 */
window.ENIGMAS = {
  // Os 8 símbolos que aparecem nos anéis (ordem no sentido horário, a partir da seta).
  simbolos: ['lua', 'sol', 'estrela', 'olho', 'chave', 'torre', 'onda', 'folha'],
  nomesSimbolos: {
    lua: 'Lua', sol: 'Sol', estrela: 'Estrela', olho: 'Olho',
    chave: 'Chave', torre: 'Torre', onda: 'Onda', folha: 'Folha'
  },

  caixa: {
    // Cada anel tem os 8 símbolos numa ordem diferente (para não bastar girar tudo junto).
    aneis: [
      ['lua', 'sol', 'estrela', 'olho', 'chave', 'torre', 'onda', 'folha'], // 1: de fora
      ['olho', 'folha', 'torre', 'sol', 'onda', 'lua', 'estrela', 'chave'], // 2: do meio
      ['chave', 'onda', 'sol', 'folha', 'lua', 'estrela', 'olho', 'torre']  // 3: de dentro
    ],
    // Símbolo que precisa ficar sob a seta em cada anel (de fora para dentro).
    resposta: ['torre', 'lua', 'olho'],
    // A marca gravada embaixo: os mesmos símbolos, fora de ordem, com os pontinhos.
    marca: [
      { simbolo: 'olho', pontos: 3 },
      { simbolo: 'torre', pontos: 1 },
      { simbolo: 'lua', pontos: 2 }
    ],
    // Pistas que vão para o diário de quem abrir (ids de TEXTOS.pistas).
    recompensa: ['engrenagem', 'mostrador'],
    // Item que vai para a mochila (id de TEXTOS.itens).
    item: 'engrenagem',
    // Segundos até cada dica ficar disponível (contando desde que abriu a caixa).
    dicasEm: [45, 100, 160]
  }
};
