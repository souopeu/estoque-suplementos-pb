/**
 * Roda dentro da página: não pode usar nada de fora dela.
 * Diz o que está cortado, encostado, partido no meio, pequeno para tocar ou difícil de ler.
 */
export function acharDefeitos(): string[] {
  const ALVO_MINIMO = 24;
  const ALVO = 44;
  const LETRA_DO_IPHONE = 16; // com menos que isso no campo, o iPhone aproxima a tela sozinho
  const FOLGA = 4;
  const PECAS = '.botao, .etiqueta, .campo input, .campo select, .filtros button, .passo, .contador';

  const achados = new Set<string>();
  const nome = (el: Element) => {
    const texto = el.textContent?.trim() || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '';
    return `${el.tagName.toLowerCase()}${el.classList.length ? `.${[...el.classList].join('.')}` : ''} "${texto.slice(0, 32)}"`;
  };
  const aparece = (el: Element) => el.checkVisibility({ visibilityProperty: true }) && !el.closest('.so-leitor, option');
  const ler = (cor: string) => {
    const [r, g, b, a = 1] = cor.match(/[\d.]+/g)!.map(Number);
    return { r, g, b, a };
  };
  const luz = ({ r, g, b }: { r: number; g: number; b: number }) => {
    const [x, y, z] = [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * x + 0.7152 * y + 0.0722 * z + 0.05;
  };
  /** Os elementos em volta, até a tela ou até o que flutua sobre ela. */
  const emVolta = (el: Element) => {
    const lista: Element[] = [];
    for (let e: Element | null = el; e; e = e.parentElement) {
      lista.push(e);
      if (getComputedStyle(e).position === 'fixed') break;
    }
    return lista;
  };

  /** O que rola ou flutua passa por cima do resto de propósito: só se compara dentro da mesma camada. */
  const camada = (el: Element) =>
    emVolta(el).find((e) => {
      const { overflowY, position } = getComputedStyle(e);
      return /auto|scroll/.test(overflowY) || position === 'fixed';
    });

  const textos: { el: Element; dono: Element; camada?: Element; caixa: DOMRect }[] = [];
  const andar = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let no = andar.nextNode(); no; no = andar.nextNode()) {
    const el = no.parentElement!;
    if (!no.textContent!.trim() || !aparece(el)) continue;
    const trecho = document.createRange();
    trecho.selectNodeContents(no);
    const dono = emVolta(el).find((e) => !['inline', 'contents'].includes(getComputedStyle(e).display)) ?? document.body;
    for (const caixa of trecho.getClientRects()) if (caixa.width) textos.push({ el, dono, camada: camada(el), caixa });
    for (const { 0: palavra, index } of no.textContent!.matchAll(/[\p{L}\p{N}]{2,}/gu)) {
      trecho.setStart(no, index);
      trecho.setEnd(no, index + palavra.length);
      if (trecho.getClientRects().length > 1) achados.add(`${nome(el)} parte a palavra "${palavra}"`);
    }
  }

  for (const { el, caixa } of textos) {
    let rola = false; // de um bloco que rola em diante, estar mais embaixo é normal
    for (const e of emVolta(el)) {
      const { backgroundColor, borderTopWidth, overflowX, overflowY } = getComputedStyle(e);
      const fora = e.getBoundingClientRect();
      rola ||= /auto|scroll/.test(overflowY) || e === document.body;
      const temBeira = ler(backgroundColor).a > 0 || parseFloat(borderTopWidth) > 0 || overflowX !== 'visible';
      if (!temBeira) continue;
      if (caixa.left < fora.left - 1 || caixa.right > fora.right + 1) achados.add(`${nome(el)} sai de lado de ${nome(e)}`);
      if (!rola && (caixa.top < fora.top - 2 || caixa.bottom > fora.bottom + 2)) achados.add(`${nome(el)} sai por cima ou por baixo de ${nome(e)}`);
    }
    if (el.closest(':disabled')) continue;
    const { color, fontSize, fontWeight } = getComputedStyle(el);
    const fundo = emVolta(el).map((e) => ler(getComputedStyle(e).backgroundColor)).find((cor) => cor.a > 0.98) ?? { r: 255, g: 255, b: 255 };
    const contraste = Math.max(luz(ler(color)) / luz(fundo), luz(fundo) / luz(ler(color)));
    const letraGrande = parseFloat(fontSize) >= 24 || (parseFloat(fontSize) >= 18.66 && Number(fontWeight) >= 700);
    if (contraste < (letraGrande ? 3 : 4.5)) achados.add(`${nome(el)} tem contraste ${contraste.toFixed(2)}`);
  }

  /** Lado a lado na mesma linha com menos de 4 px entre um e outro, ou um em cima do outro. */
  const encostam = (a: DOMRect, b: DOMRect) => {
    const naMesmaLinha = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) * 0.3;
    return naMesmaLinha && Math.max(a.left, b.left) - Math.min(a.right, b.right) < FOLGA - 0.5;
  };
  textos.forEach((a, i) => {
    for (const b of textos.slice(i + 1)) {
      if (a.dono !== b.dono && a.camada === b.camada && encostam(a.caixa, b.caixa)) achados.add(`${nome(a.el)} encosta em ${nome(b.el)}`);
    }
  });
  const pecas = [...document.querySelectorAll(PECAS)].filter(aparece);
  pecas.forEach((a, i) => {
    for (const b of pecas.slice(i + 1)) {
      if (!a.contains(b) && camada(a) === camada(b) && encostam(a.getBoundingClientRect(), b.getBoundingClientRect())) achados.add(`${nome(a)} encosta em ${nome(b)}`);
    }
  });

  for (const el of [...document.querySelectorAll('*')].filter(aparece)) {
    if (getComputedStyle(el).overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1) {
      achados.add(`${nome(el)} é ${el.scrollWidth - el.clientWidth} px mais largo que o lugar dele`);
    }
  }

  const caneta = document.createElement('canvas').getContext('2d')!;
  for (const campo of [...document.querySelectorAll<HTMLInputElement>('input')].filter(aparece)) {
    const { font, fontSize, paddingLeft, paddingRight } = getComputedStyle(campo);
    caneta.font = font;
    const sobra = campo.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight) - caneta.measureText(campo.value || campo.placeholder).width;
    if (campo.type !== 'date' && sobra < 0) achados.add(`${nome(campo)}: o texto não cabe no campo`);
    if (innerWidth <= 1020 && parseFloat(fontSize) < LETRA_DO_IPHONE) achados.add(`${nome(campo)}: letra de ${fontSize}`);
  }

  for (const el of [...document.querySelectorAll('a[href], button, input, select')].filter(aparece)) {
    const { width, height } = el.getBoundingClientRect();
    const minimo = el.matches('.botao, .campo *, .passo *') ? ALVO : ALVO_MINIMO;
    if (width < ALVO_MINIMO - 0.5 || height < minimo - 0.5) achados.add(`${nome(el)}: ${Math.round(width)} por ${Math.round(height)} px, pequeno para tocar`);
  }
  return [...achados];
}
