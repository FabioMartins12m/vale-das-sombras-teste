#!/usr/bin/env python3
"""Prepara as artes do ChatGPT para o jogo.

Coloque os originais em capitulo1/arte_nova/ com o NOME da lista de prompts
(PROMPTS_ARTE.md), em .png, .webp ou .jpg. Depois rode:

    python3 capitulo1/ferramentas/preparar_arte.py            (todas)
    python3 capitulo1/ferramentas/preparar_arte.py caixa_tampa obj_caixa   (só estas)

O que faz, conforme o tipo (tabela LISTA abaixo):
  cena     corta em 16:9 pelo centro e reduz para 1920x1080 (não tira fundo)
  objeto   tira o fundo, recorta a sobra e reduz (lado maior até 900 px)
  tampa    tira o fundo e corta o quadrado do meio (o círculo da frente da caixa)
  disco    tira o fundo, inclusive o furo do meio, e centraliza em 1000x1000
           (o jogo gira a imagem, então o centro tem que bater)
  quadrado tira o fundo e centraliza num quadro 1000x1000 (tampa, base, aberta)
  retrato  corta um quadrado pelo centro-alto e reduz para 512x512
  icone    tira o fundo, recorta e centraliza num quadro 256x256

Fundo: se a imagem já vem transparente, usa a transparência. Senão, apaga a cor
da borda (a que mais aparece nos cantos) espalhando a partir das bordas; se a borda
for o xadrez cinza e branco pintado, apaga o xadrez.
Salva em capitulo1/arte/<nome>.webp e reescreve js/arte_lista.js (o jogo só
carrega o que está na lista; o resto continua provisório).
"""
import json
import os
import sys
from collections import Counter, deque

from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENTRADA = os.path.join(RAIZ, 'arte_nova')
SAIDA = os.path.join(RAIZ, 'arte')
LISTA_JS = os.path.join(RAIZ, 'js', 'arte_lista.js')


LISTA = {
    # cenários
    'cena_chegada': 'cena', 'cena_fachada': 'cena', 'cena_jantar': 'cena',
    'cena_carta': 'cena', 'cena_caixa': 'cena', 'cena_corredor': 'cena',
    # objetos da sala de jantar (camadas por cima do cenário)
    'obj_carta': 'objeto', 'obj_caixa': 'objeto', 'obj_foto': 'objeto',
    # retratos
    'retrato_pai': 'retrato', 'retrato_miguel': 'retrato', 'retrato_vitoria': 'retrato', 'retrato_natasha': 'retrato',
    # caixa azul: a frente com o círculo, o disco (usado nos três) e o medalhão do meio
    'caixa_tampa': 'tampa', 'caixa_disco': 'disco', 'caixa_centro': 'quadrado',
    'caixa_base': 'quadrado', 'caixa_aberta': 'quadrado',
    # relógio de bolso
    'relogio_fundo': 'quadrado', 'relogio_face': 'quadrado',
    'eng_grande': 'quadrado', 'eng_media': 'quadrado', 'eng_pequena': 'quadrado',
    'eng_quebrada': 'quadrado', 'eng_manivela': 'quadrado',
    # símbolos dos discos
    'simb_lua': 'icone', 'simb_sol': 'icone', 'simb_estrela': 'icone', 'simb_olho': 'icone',
    'simb_chave': 'icone', 'simb_torre': 'icone', 'simb_onda': 'icone', 'simb_folha': 'icone',
    # itens
    'item_chave': 'icone', 'item_lanterna': 'icone', 'item_cristal': 'icone',
    'item_pergaminho': 'icone', 'item_engrenagem': 'icone',
}


# Folhas com várias peças em grade (colunas x linhas), lidas da esquerda para a
# direita e de cima para baixo. Cada pedaço vira um original em arte_nova/.
FOLHAS = {
    'simbolos_folha': (4, 2, ['simb_lua', 'simb_sol', 'simb_estrela', 'simb_olho',
                              'simb_chave', 'simb_torre', 'simb_onda', 'simb_folha']),
    'itens_folha': (3, 2, ['item_chave', 'item_lanterna', 'item_cristal',
                           'item_pergaminho', 'item_engrenagem']),
}


def so_o_maior(im):
    """Apaga o que estiver solto longe do objeto principal (fiapo do vizinho na grade)."""
    if im.mode != 'RGBA' or not tem_transparencia(im):
        return im
    passo = 4
    w, h = im.width // passo, im.height // passo
    a = im.getchannel('A').resize((w, h))
    px = a.load()
    rotulo = [[0] * w for _ in range(h)]
    tamanhos = {}
    n = 0
    for y in range(h):
        for x in range(w):
            if px[x, y] > 40 and not rotulo[y][x]:
                n += 1
                fila = deque([(x, y)]); rotulo[y][x] = n; t = 0
                while fila:
                    cx, cy = fila.popleft(); t += 1
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h and not rotulo[ny][nx] and px[nx, ny] > 40:
                            rotulo[ny][nx] = n; fila.append((nx, ny))
                tamanhos[n] = t
    if len(tamanhos) < 2:
        return im
    maior = max(tamanhos, key=tamanhos.get)
    # mantém o maior e os pedaços grandes (mais de 15% dele); apaga os fiapos
    manter = {k for k, t in tamanhos.items() if k == maior or t > 0.15 * tamanhos[maior]}
    mascara = Image.new('L', (w, h), 0)
    mp = mascara.load()
    for y in range(h):
        for x in range(w):
            if rotulo[y][x] in manter:
                mp[x, y] = 255
    from PIL import ImageFilter
    mascara = mascara.filter(ImageFilter.MaxFilter(5)).resize(im.size)
    alfa = Image.composite(im.getchannel('A'), Image.new('L', im.size, 0), mascara)
    im = im.copy(); im.putalpha(alfa)
    return im


def separar_folhas():
    for folha, (cols, lins, nomes) in FOLHAS.items():
        origem = achar_original(folha)
        if not origem:
            continue
        im = Image.open(origem).convert('RGBA')
        w, h = im.width / cols, im.height / lins
        for i, nome in enumerate(nomes):
            c, l = i % cols, i // cols
            # margem de 3% para não pegar pedaço do vizinho
            m = 0.03
            pedaco = im.crop((int((c + m) * w), int((l + m) * h), int((c + 1 - m) * w), int((l + 1 - m) * h)))
            pedaco = so_o_maior(pedaco)
            pedaco.save(os.path.join(ENTRADA, nome + '.png'))
        print('  ok ' + folha + ': separada em ' + str(len(nomes)) + ' peças')


def achar_original(nome):
    for ext in ('.png', '.webp', '.jpg', '.jpeg', '.PNG', '.WEBP', '.JPG'):
        p = os.path.join(ENTRADA, nome + ext)
        if os.path.exists(p):
            return p
    return None


def tem_transparencia(im):
    if im.mode != 'RGBA':
        return False
    a = im.getchannel('A')
    return a.getextrema()[0] < 250


def neutro_claro(c):
    # branco ou cinza claro sem cor: o "xadrez de transparência" que o ChatGPT às vezes pinta
    return max(c[:3]) - min(c[:3]) <= 16 and min(c[:3]) >= 190


def tirar_fundo(im, tolerancia=38, centro=False):
    im = im.convert('RGBA')
    if tem_transparencia(im):
        return im
    w, h = im.size
    px = im.load()
    borda = [px[x, 0][:3] for x in range(0, w, 4)] + [px[x, h - 1][:3] for x in range(0, w, 4)] + \
            [px[0, y][:3] for y in range(0, h, 4)] + [px[w - 1, y][:3] for y in range(0, h, 4)]
    xadrez = sum(1 for c in borda if neutro_claro(c)) > 0.85 * len(borda)
    # cor de fundo: a mais comum na borda (arredondada, para juntar tons parecidos)
    fundo = Counter(tuple(c // 8 * 8 for c in cor) for cor in borda).most_common(1)[0][0]

    def perto(c):
        if xadrez:
            return neutro_claro(c)
        return sum(abs(c[i] - fundo[i]) for i in range(3)) <= tolerancia * 3

    visto = bytearray(w * h)
    fila = deque()
    for x in range(w):
        fila.append((x, 0)); fila.append((x, h - 1))
    for y in range(h):
        fila.append((0, y)); fila.append((w - 1, y))
    if centro:
        fila.append((w // 2, h // 2))
    while fila:
        x, y = fila.popleft()
        i = y * w + x
        if visto[i]:
            continue
        visto[i] = 1
        c = px[x, y]
        if not perto(c):
            continue
        px[x, y] = (c[0], c[1], c[2], 0)
        if x > 0: fila.append((x - 1, y))
        if x < w - 1: fila.append((x + 1, y))
        if y > 0: fila.append((x, y - 1))
        if y < h - 1: fila.append((x, y + 1))
    # franja: pixel claro e sem cor encostado no fundo apagado também sai
    if xadrez:
        apagar = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                c = px[x, y]
                if c[3] and max(c[:3]) - min(c[:3]) <= 22 and min(c[:3]) >= 150 and \
                        (px[x - 1, y][3] == 0 or px[x + 1, y][3] == 0 or px[x, y - 1][3] == 0 or px[x, y + 1][3] == 0):
                    apagar.append((x, y))
        for x, y in apagar:
            c = px[x, y]
            px[x, y] = (c[0], c[1], c[2], 0)
    return im


def recortar(im):
    caixa = im.getchannel('A').point(lambda a: 255 if a > 16 else 0).getbbox()
    return im.crop(caixa) if caixa else im


def no_quadro(im, lado, diametro=None):
    """Centraliza im num quadro lado x lado. diametro: fração do lado para o maior lado de im."""
    alvo = int(lado * (diametro or 0.96))
    esc = alvo / max(im.size)
    im = im.resize((max(1, round(im.width * esc)), max(1, round(im.height * esc))), Image.LANCZOS)
    q = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    q.paste(im, ((lado - im.width) // 2, (lado - im.height) // 2), im)
    return q


def preparar(nome, tipo, origem):
    im = Image.open(origem)
    if tipo == 'cena':
        im = im.convert('RGB')
        w, h = im.size
        if w / h > 16 / 9:
            nw = round(h * 16 / 9); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
        else:
            nh = round(w * 9 / 16); im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
        return im.resize((1920, 1080), Image.LANCZOS)
    if tipo == 'retrato':
        im = im.convert('RGBA')
        w, h = im.size
        lado = min(w, h)
        top = max(0, int((h - lado) * 0.25))
        im = im.crop(((w - lado) // 2, top, (w - lado) // 2 + lado, top + lado))
        return im.resize((512, 512), Image.LANCZOS)
    im = recortar(tirar_fundo(im, centro=(tipo == 'disco')))
    if tipo == 'tampa':
        # frente da caixa: quadrado do tamanho da altura, pelo centro (onde está o círculo)
        lado = min(im.size)
        x0, y0 = (im.width - lado) // 2, (im.height - lado) // 2
        return im.crop((x0, y0, x0 + lado, y0 + lado)).resize((1000, 1000), Image.LANCZOS)
    if tipo == 'disco':
        return no_quadro(im, 1000, 0.98)
    if tipo == 'objeto':
        esc = min(1, 900 / max(im.size))
        return im.resize((round(im.width * esc), round(im.height * esc)), Image.LANCZOS)
    if tipo == 'quadrado':
        return no_quadro(im, 1000, 0.98)
    if tipo == 'icone':
        return no_quadro(im, 256, 0.9)
    raise ValueError(tipo)


def escrever_lista():
    prontas = {}
    for nome in sorted(LISTA):
        p = os.path.join(SAIDA, nome + '.webp')
        if os.path.exists(p):
            prontas[nome] = nome + '.webp?v=' + str(int(os.path.getmtime(p)))
    with open(LISTA_JS, 'w', encoding='utf-8') as f:
        f.write('/* Gerado por ferramentas/preparar_arte.py: artes prontas em arte/. Vazio = tudo provisório. */\n')
        f.write('window.ARTE_LISTA = ' + json.dumps(prontas, indent=1, ensure_ascii=False) + ';\n')
    return prontas


def main():
    os.makedirs(SAIDA, exist_ok=True)
    separar_folhas()
    pedidos = sys.argv[1:] or sorted(LISTA)
    for nome in pedidos:
        if nome not in LISTA:
            print('  ?  ' + nome + ': não está na LISTA (veja PROMPTS_ARTE.md)')
            continue
        origem = achar_original(nome)
        if not origem:
            if sys.argv[1:]:
                print('  -  ' + nome + ': não achei em arte_nova/')
            continue
        im = preparar(nome, LISTA[nome], origem)
        destino = os.path.join(SAIDA, nome + '.webp')
        im.save(destino, 'WEBP', quality=86, method=6)
        print('  ok ' + nome + ' (' + LISTA[nome] + ') ' + str(im.size[0]) + 'x' + str(im.size[1]))
    prontas = escrever_lista()
    print(str(len(prontas)) + ' de ' + str(len(LISTA)) + ' artes prontas; o resto continua provisório.')


if __name__ == '__main__':
    main()
