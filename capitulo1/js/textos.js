/* Vale das Sombras — Capítulo 1: A Casa de Augusto
 * TODOS os textos de história do site ficam aqui, para o Fábio revisar.
 *
 * PROVISÓRIOS. Escritos só com os fatos estabelecidos no LEIA_PRIMEIRO.md:
 * vilarejo com desaparecimentos, Torre do Relógio parada há 37 anos, visita a
 * Augusto, casa vazia com a mesa posta, carta que adverte e cita uma caixa azul
 * e o risco de alguém esquecer quem é, o relógio que toca.
 * Nenhum texto daqui explica os desaparecimentos nem a verdade da Torre: isso é
 * do narrador. As pistas são objetos e observações, não respostas.
 *
 * Pode reescrever à vontade. Só não mude os nomes antes dos dois-pontos (ids).
 */
window.TEXTOS = {

  capitulo: 'Capítulo 1 · A Casa de Augusto',

  // ---------- personagens ----------
  // "papel" é só um apelido de mesa, não é fixo: o mestre distribui os desafios.
  personagens: {
    pai: { nome: 'Pai', papel: 'Mestre da mesa' },
    miguel: { nome: 'Miguel', papel: 'Investigador' },
    vitoria: { nome: 'Vitória', papel: 'Investigadora' },
    natasha: { nome: 'Natasha', papel: 'Investigadora' }
  },

  // ---------- cenas ----------
  cenas: {
    chegada: {
      nome: 'Chegada à vila',
      texto: 'A Torre do Relógio domina a praça. Os ponteiros estão parados há 37 anos.'
    },
    fachada: {
      nome: 'A casa de Augusto',
      texto: 'Janelas escuras, a porta encostada. Ninguém responde ao chamado.'
    },
    jantar: {
      nome: 'Sala de jantar',
      texto: 'A mesa está posta, como se alguém esperasse visitas. A casa está vazia.'
    },
    carta: {
      nome: 'A carta',
      texto: 'Um envelope deixado entre os pratos.'
    },
    caixa: {
      nome: 'A caixa azul',
      texto: 'Uma pequena caixa azul com cantoneiras de latão. Na frente, três discos de latão com símbolos.'
    },
    corredor: {
      nome: 'Corredor',
      texto: 'No fim do corredor, uma porta fechada.'
    }
  },

  // ---------- objetos tocáveis (o que aparece ao tocar) ----------
  objetos: {
    torre: {
      nome: 'Torre do Relógio',
      texto: 'Os ponteiros estão parados. Dizem na vila que não andam há 37 anos.'
    },
    entrada: {
      nome: 'Porta da casa',
      texto: 'A porta de madeira está encostada. Lá dentro, luz de vela.'
    },
    porta: {
      nome: 'Porta fechada',
      texto: 'A porta no fim do corredor está fechada.'
    },
    carta: {
      nome: 'Carta',
      texto: 'Um envelope com o seu nome de família. O papel é antigo, a tinta ainda escura.',
      emBreve: 'A investigação da carta (lente e trechos) chega na próxima fase.'
    },
    caixa: {
      nome: 'Caixa azul',
      texto: 'Pequena, pesada para o tamanho. Na frente, três discos de latão, cada um com um símbolo no alto.'
    },
    foto: {
      nome: 'Porta-retratos',
      texto: 'Um retrato antigo sobre o aparador. O vidro tem uma rachadura no canto.'
    },
    corredor: {
      nome: 'Corredor',
      texto: 'O corredor segue para dentro da casa.',
      aviso: 'Quer ir pelo corredor? Diga ao narrador: quem leva o grupo para outra cena é o mestre.'
    }
  },

  // ---------- desafio: Caixa Azul ----------
  caixa: {
    titulo: 'A caixa azul',
    instrucao: 'Toque num disco para escolher e gire até o símbolo certo ficar no alto, na janela dourada. Faça isso nos três e tente abrir.',
    virar: 'Virar a caixa',
    desvirar: 'Voltar à tampa',
    base: 'Embaixo da caixa há uma marca gravada, gasta pelo tempo.',
    abrir: 'Tentar abrir',
    errou: function (certos) {
      if (certos === 0) return 'A tampa não se mexe. Nenhum disco parece estar no lugar.';
      if (certos === 1) return 'Um estalo baixo... 1 de 3 discos está no lugar.';
      return 'Dois estalos... 2 de 3 discos estão no lugar.';
    },
    abriu: 'Clique! Os três discos travam juntos e a tampa se solta.',
    // O que há dentro: um objeto, não uma explicação.
    dentro: 'Dentro, sobre um forro de veludo gasto, há uma pequena engrenagem de latão e um pedaço de papel dobrado com um único desenho: o mostrador de um relógio sem ponteiros.',
    dicas: [
      'A caixa tem mais de um lado. Já olhou embaixo dela?',
      'Na marca de baixo, os pontinhos contam: um ponto é o disco da esquerda, dois pontos o do meio, três pontos o da direita.',
      'Gire o disco da esquerda até o símbolo de um ponto ficar no alto. Depois os outros dois.'
    ],
    resolvidoMestre: 'O mestre ajudou: os discos giram sozinhos até o lugar certo.',
    jaAberta: function (quem) { return 'Esta caixa já foi aberta por ' + quem + '.'; }
  },

  // ---------- pistas (vão para o diário) ----------
  pistas: {
    engrenagem: {
      titulo: 'Engrenagem de latão',
      texto: 'Achada dentro da caixa azul. Pequena demais para um relógio de torre.'
    },
    mostrador: {
      titulo: 'Desenho de um mostrador',
      texto: 'Papel dobrado dentro da caixa azul: um relógio sem ponteiros.'
    }
  },

  // ---------- itens de mochila ----------
  itens: {
    chave: { nome: 'Chave antiga', texto: 'Ferro escuro, dentes gastos.' },
    lanterna: { nome: 'Lanterna', texto: 'Luz fraca, mas firme.' },
    cristal: { nome: 'Cristal azul', texto: 'Frio ao toque. Brilha de leve no escuro.' },
    pergaminho: { nome: 'Pergaminho', texto: 'Enrolado e amarrado com barbante.' },
    engrenagem: { nome: 'Engrenagem de latão', texto: 'Saiu da caixa azul.' }
  },

  // ---------- avisos da interface ----------
  tv: {
    investigando: function (quem, desafio) { return quem + ' está investigando: ' + desafio; },
    concluiu: function (quem, desafio) { return quem + ' resolveu: ' + desafio; },
    pediuDica: function (quem, n) { return quem + ' pediu a dica ' + n; },
    enviado: function (quem, desafio) { return 'Desafio enviado para ' + quem + ': ' + desafio; }
  }
};
