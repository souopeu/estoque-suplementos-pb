import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const ler = (arquivo: string) => readFileSync(raiz + arquivo, 'utf8');
const semComentario = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

/** O cabeçalho do DESIGN.md, com o caminho como nome: "typography.sm.valor.fontSize" → "40px". */
function lerManual(): Map<string, string> {
  const valores = new Map<string, string>();
  const caminho: string[] = [];
  for (const linha of ler('DESIGN.md').split('---')[1].split('\n')) {
    const [, recuo, nome, valor] = /^( *)([\w-]+): ?(.*)$/.exec(linha) ?? [];
    if (!nome) continue;
    caminho.splice(recuo.length / 2, Infinity, nome);
    valores.set(caminho.join('.'), valor.replaceAll('"', ''));
    for (const [, chave, dentro] of valor.matchAll(/([\w-]+): ([^,}]+?)(?=,| })/g)) {
      valores.set([...caminho, chave].join('.'), dentro);
    }
  }
  return valores;
}

const manual = lerManual();
const TOKENS = 'client/src/estilo/tokens.css';
const css = semComentario(ler(TOKENS));
const tokens = new Map(
  [...(/:root \{([^}]*)\}/.exec(css)?.[1] ?? '').matchAll(/--([\w-]+): ([^;]+);/g)].map(([, nome, valor]) => [nome, valor]),
);
const telas = globSync('client/{*.html,src/**/*.{css,ts,tsx}}', { cwd: raiz }).filter((arquivo) => arquivo !== TOKENS);

/** Os nomes logo abaixo de um grupo do manual: "rounded" → p, m, g… */
const nomes = (grupo: string) => [
  ...new Set([...manual.keys()].filter((c) => c.startsWith(`${grupo}.`)).map((c) => c.split('.')[1])),
];

/** O valor final de um nome, com os `var()` trocados pelo que eles guardam. */
function valorDe(nome: string): string {
  const valor = tokens.get(nome);
  assert.ok(valor, `falta --${nome} no tokens.css`);
  return valor.replace(/var\(--([\w-]+)\)/g, (_, dentro: string) => valorDe(dentro));
}

/** Quantos px a medida tem numa tela dessa largura. */
function px(valor: string, largura: number): number {
  const [min, base, vw, max] = /^clamp\((\S+)rem, (\S+)rem \+ (\S+)vw, (\S+)rem\)$/.exec(valor)?.slice(1).map(Number) ?? [];
  if (min) return Math.min(Math.max(min * 16, base * 16 + (vw * largura) / 100), max * 16);
  return parseFloat(valor) * (valor.endsWith('rem') ? 16 : 1);
}

/** A medida vale o do celular em 360 px, o do computador em 1440 px e cresce por igual entre os dois. */
function conferirMedida(nome: string, valor: string, computador: string, celular = computador) {
  const [grande, pequeno] = [parseFloat(computador), parseFloat(celular)];
  for (const [largura, certo] of [[320, pequeno], [360, pequeno], [900, (pequeno + grande) / 2], [1440, grande], [1920, grande]]) {
    assert.ok(Math.abs(px(valor, largura) - certo) < 0.01, `${nome} em ${largura} px: ${px(valor, largura)}, e o manual diz ${certo}`);
  }
}

test('as cores são as do manual, sem nenhuma a mais', () => {
  const doManual = nomes('colors').map((nome) => [`cor-${nome}`, manual.get(`colors.${nome}`)]);
  assert.deepEqual([...tokens].filter(([nome]) => nome.startsWith('cor-')), doManual);
});

test('as letras têm peso, tamanho, entrelinha e família do manual', () => {
  for (const nome of nomes('typography').filter((n) => n !== 'sm')) {
    const diz = (campo: string) => manual.get(`typography.${nome}.${campo}`);
    const [, peso, tamanho, entrelinha, familia] = /^(\d+) (.+)\/(\S+) (.+)$/.exec(valorDe(`letra-${nome}`)) ?? [];
    assert.deepEqual([peso, entrelinha, familia.split(',')[0]], [diz('fontWeight'), diz('lineHeight'), diz('fontFamily')], nome);
    conferirMedida(nome, tamanho, diz('fontSize')!, manual.get(`typography.sm.${nome}.fontSize`));
    const entreletra = nome === 'valor' ? 'entreletra-valor' : 'entreletra-titulo';
    if (diz('letterSpacing')) assert.equal(valorDe(entreletra), diz('letterSpacing'), nome);
  }
});

test('cantos, espaços, fotos e movimento são os do manual', () => {
  for (const nome of nomes('rounded')) conferirMedida(nome, valorDe(`canto-${nome}`), manual.get(`rounded.${nome}`)!);
  for (const nome of nomes('spacing').filter((n) => !/^(sm|md|quebra-.+)$/.test(n))) {
    conferirMedida(nome, valorDe(nome), manual.get(`spacing.${nome}`)!, manual.get(`spacing.sm.${nome}`));
  }
  const fotos = [...tokens].filter(([nome]) => nome.startsWith('foto-'));
  assert.ok(fotos.length > 0, 'não achei as medidas das fotos');
  for (const [nome, valor] of fotos) {
    const lado = nome.endsWith('largura') ? 'width' : 'height';
    conferirMedida(nome, valor, manual.get(`components.${nome.replace(/-(largura|altura)$/, '')}.${lado}`)!);
  }
  const troca = (campo: string) => manual.get(`motion.troca-de-estado.${campo}`);
  assert.equal(valorDe('troca-de-estado'), `${troca('duration')} ${troca('timingFunction')}`);
});

test('a coluna da venda estreita junto com as outras, e quem pede menos movimento não vê a troca', () => {
  const estreita = new RegExp(`@media \\(max-width: ${manual.get('spacing.quebra-colunas')}\\) \\{\\s*:root \\{\\s*--coluna-venda: (\\S+);`);
  assert.equal(px(estreita.exec(css)?.[1] ?? '', 1000), parseFloat(manual.get('spacing.md.coluna-venda')!));
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*:root \{\s*--troca-de-estado: 0s;/);
});

/** Contraste entre duas cores, pela conta das WCAG. */
function contraste(a: string, b: string): number {
  const luz = (nome: string) => {
    const [r, g, z] = [1, 3, 5].map((i) => {
      const canal = parseInt(valorDe(`cor-${nome}`).slice(i, i + 2), 16) / 255;
      return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * z + 0.05;
  };
  return Math.max(luz(a) / luz(b), luz(b) / luz(a));
}

test('todo texto se lê sobre o fundo dele, e todo contorno se enxerga', () => {
  const TEXTOS = {
    texto: ['papel', 'fundo', 'passar', 'principal-suave'],
    'texto-fraco': ['papel', 'fundo', 'passar', 'principal-suave'],
    papel: ['principal', 'principal-forte', 'menu', 'perigo', 'texto'],
    principal: ['papel', 'fundo', 'principal-suave'],
    perigo: ['papel', 'perigo-fundo'],
    atencao: ['atencao-fundo'],
    'menu-texto': ['menu', 'menu-passar'],
    'sobre-destaque': ['destaque'],
  };
  const CONTORNOS = { borda: ['papel', 'fundo'], principal: ['papel', 'fundo'], destaque: ['menu'] };
  for (const [minimo, pares] of [[4.5, TEXTOS], [3, CONTORNOS]] as const) {
    for (const [frente, fundos] of Object.entries(pares)) {
      for (const fundo of fundos) {
        const tem = contraste(frente, fundo);
        assert.ok(tem >= minimo, `${frente} sobre ${fundo} tem contraste ${tem.toFixed(2)}, e o mínimo é ${minimo}`);
      }
    }
  }
});

const NOMES_DE_COR =
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.replaceAll(' ', '|');
const VALOR = String.raw`#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)\(|(?<![\w.-])[\d.]+(?:px|r?em|pt|cm|mm|in|ch|ex|m?s)\b`;

/** Cor, tamanho ou tempo escritos à mão. No CSS olha só o que vem depois dos dois-pontos. */
function acharSoltos(arquivo: string, texto: string): string[] {
  if (!arquivo.endsWith('.css')) {
    return [...texto.matchAll(new RegExp(`${VALOR}|(?<=["'])(?:${NOMES_DE_COR})(?=["'])`, 'gi'))].map(([achado]) => achado);
  }
  return [...semComentario(texto).matchAll(/[\w-]+\s*:([^;{}]+)(?=[;}])/g)].flatMap(([, valor]) =>
    [...valor.matchAll(new RegExp(`${VALOR}|(?<![\\w-])(?:${NOMES_DE_COR})(?![\\w-])`, 'gi'))].map(([achado]) => achado),
  );
}

test('quem procura valor solto acha o que foi plantado', () => {
  const ruim = 'a:hover{color:#fff;margin:0 10px;border:var(--traco) solid White} @media (max-width: 820px){b{transition:color .2s;fill:rgb(0 0 0)}}';
  assert.deepEqual(acharSoltos('ruim.css', ruim), ['#fff', '10px', 'White', '.2s', 'rgb(']);
  assert.deepEqual(acharSoltos('ruim.tsx', `<i style={{ color: 'white', width: '1.5rem' }} />`), ['white', '1.5rem']);
  assert.deepEqual(acharSoltos('bom.css', 'a:hover{color:var(--cor-texto);margin:0 auto;width:100%;height:100dvh;z-index:2} /* #fff */'), []);
});

test('nenhuma tela tem cor, tamanho ou tempo escrito à mão', () => {
  assert.ok(telas.length > 2, 'não achei os arquivos das telas');
  assert.deepEqual(telas.flatMap((arquivo) => acharSoltos(arquivo, ler(arquivo)).map((achado) => `${arquivo}: ${achado}`)), []);
});

test('a tela só muda de forma nas larguras do manual, e todo nome usado existe', () => {
  const certas = ['celular', 'colunas', 'tabela'].map((nome) => parseFloat(manual.get(`spacing.quebra-${nome}`)!)).flatMap((l) => [l, l + 1]);
  for (const arquivo of [TOKENS, ...telas]) {
    const texto = semComentario(ler(arquivo));
    for (const [, largura] of texto.matchAll(/@media[^{]*?(\d+)px/g)) assert.ok(certas.includes(Number(largura)), `${arquivo}: ${largura}px`);
    for (const [, nome] of texto.matchAll(/var\(--([\w-]+)/g)) assert.ok(tokens.has(nome), `${arquivo}: --${nome} não existe`);
  }
});
