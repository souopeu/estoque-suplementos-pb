import { basename } from 'node:path';
import { type TestContext, after } from 'node:test';
import { fileURLToPath } from 'node:url';
import { type Page, chromium } from 'playwright-core';
import { createServer } from 'vite';
import { acharDefeitos } from './defeitos.ts';

/*
 * Abre as telas no Chrome deste computador, servidas pelo Vite. O GitHub também tem o Chrome.
 * Todo teste de tela usa `abrir`; o Chrome e o Vite ligam uma vez por arquivo.
 */
const vite = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  // Um lugar para cada arquivo de teste: eles rodam ao mesmo tempo.
  cacheDir: `node_modules/.vite-teste/${basename(process.argv[1])}`,
  logLevel: 'error',
  server: { port: 0, hmr: false },
});
await vite.listen();
const chrome = await chromium.launch({ channel: 'chrome', ignoreDefaultArgs: ['--hide-scrollbars'] });
after(async () => {
  await chrome.close();
  await vite.close();
});

const CELULAR = 1020;
/** Folga para computador ocupado. Quando tudo vai bem, ninguém espera por ela. */
const ESPERA = 15_000;

/** Uma página nova, que fecha com o teste e reprova se o navegador reclamar de algo. Com `cookie`, a pessoa já entrou. */
export async function abrir(t: TestContext, caminho: string, largura = 1366, altura = 768, cookie?: string): Promise<Page> {
  const site = vite.resolvedUrls!.local[0];
  const celular = largura <= CELULAR;
  const contexto = await chrome.newContext({ viewport: { width: largura, height: altura }, isMobile: celular, hasTouch: celular, locale: 'pt-BR', reducedMotion: 'reduce' });
  // O tsx, que roda `npm test`, põe __name nas funções mandadas para a página, e lá ele não existe.
  await contexto.addInitScript('globalThis.__name = (funcao) => funcao');
  if (cookie) {
    const [name, value] = cookie.split('=');
    // O Chrome só deixa pôr um cookie protegido por endereço https, e em localhost ele vale também para o http.
    await contexto.addCookies([{ name, value, url: site.replace('http:', 'https:'), httpOnly: true, secure: true, sameSite: 'Strict' }]);
  }
  const page = await contexto.newPage();
  page.setDefaultTimeout(ESPERA);
  const reclamacoes: string[] = [];
  page.on('pageerror', (erro) => reclamacoes.push(erro.message));
  page.on('console', (linha) => {
    // Senha errada e queda da internet fazem parte do uso. Erro do servidor, não.
    const { url } = linha.location();
    const esperado = url.includes('/api/') && !linha.text().includes('status of 5');
    if (['error', 'warning'].includes(linha.type()) && !esperado) reclamacoes.push(`${linha.text()} ${url}`);
  });
  await page.coverage.startJSCoverage({ resetOnNavigation: false });
  await page.goto(new URL(caminho, site).href);
  t.after(async () => {
    juntarCobertura(await page.coverage.stopJSCoverage());
    await contexto.close();
    if (reclamacoes.length) throw new Error(`O navegador reclamou: ${reclamacoes.join(' | ')}`);
  });
  return page;
}

type Cobertura = Awaited<ReturnType<Page['coverage']['stopJSCoverage']>>;
const cobertos = new Map<string, boolean[]>();

/** Soma as páginas: uma letra do código conta se rodou em alguma delas. */
function juntarCobertura(paginas: Cobertura) {
  for (const { url, source = '', functions } of paginas) {
    const agora = Array.from({ length: source.split('//# sourceMappingURL')[0].length }, () => true);
    for (const { startOffset, endOffset, count } of functions.flatMap((funcao) => funcao.ranges)) agora.fill(count > 0, startOffset, endOffset);
    const { pathname } = new URL(url);
    const antes = cobertos.get(pathname);
    cobertos.set(pathname, antes ? antes.map((rodou, i) => rodou || agora[i]) : agora);
  }
}

/** Quanto do código de um arquivo das telas os testes já rodaram, de 0 a 100. */
export function cobertura(arquivo: string): number {
  const letras = cobertos.get(`/${arquivo}`) ?? [];
  return letras.length && (100 * letras.filter(Boolean).length) / letras.length;
}

const LARGURAS = [360, 390, 430, 600, 768, 900, 1020, 1021, 1093, 1180, 1181, 1280, 1360, 1361, 1366, 1440, 1536, 1920];
/** A barra de rolagem do Windows 10 ocupa 17 px da tela; a do Mac e a do celular, nada. */
const BARRAS = { 'sem barra': '::-webkit-scrollbar{display:none}', 'com a barra do Windows': '::-webkit-scrollbar{width:17px;height:17px;background:#F0F0F0}::-webkit-scrollbar-thumb{background:#CDCDCD}' };

/** Tudo o que corta, encosta ou fica pequeno em alguma largura, de 360 a 1920 px. */
export async function defeitosEmTodaLargura(page: Page): Promise<string[]> {
  const achados: string[] = [];
  for (const [barra, css] of Object.entries(BARRAS)) {
    await page.evaluate((regra) => {
      const estilo = document.querySelector('#barra-de-teste') ?? document.head.appendChild(Object.assign(document.createElement('style'), { id: 'barra-de-teste' }));
      estilo.textContent = regra;
    }, css);
    for (const width of LARGURAS) {
      await page.setViewportSize({ width, height: 768 });
      achados.push(...(await page.evaluate(acharDefeitos)).map((defeito) => `${width} px, ${barra}: ${defeito}`));
    }
  }
  return achados;
}

/** Aperta Tab até dar a volta. Diz o que ficou de fora e onde o contorno do foco não se enxerga inteiro. */
export async function percorrerComTab(page: Page): Promise<{ semFoco: string[]; semContorno: string[] }> {
  const total = await page.evaluate(() => {
    const todos = [...document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]')];
    const alcancaveis = todos.filter((el) => el.checkVisibility({ visibilityProperty: true }) && !el.matches(':disabled, [tabindex="-1"]'));
    alcancaveis.forEach((el) => el.setAttribute('data-falta-foco', ''));
    return alcancaveis.length;
  });
  const semContorno: string[] = [];
  for (let i = 0; i <= total; i++) {
    await page.keyboard.press('Tab');
    const problema = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      if (el === document.body) return '';
      el.removeAttribute('data-falta-foco');
      const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(el);
      const folga = parseFloat(outlineWidth) + parseFloat(outlineOffset);
      const { left, right, top, bottom } = el.getBoundingClientRect();
      const nome = `${el.tagName} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim()}"`;
      if (outlineStyle === 'none' || folga < 0) return `${nome}: sem contorno`;
      for (let acima = el.parentElement; acima; acima = acima.parentElement) {
        if (getComputedStyle(acima).overflowX === 'visible') continue;
        const caixa = acima.getBoundingClientRect();
        if (left - folga < caixa.left - 1 || right + folga > caixa.right + 1 || top - folga < caixa.top - 1 || bottom + folga > caixa.bottom + 1) {
          return `${nome}: contorno cortado por ${acima.tagName}.${acima.className}`;
        }
      }
      return '';
    });
    if (problema) semContorno.push(problema);
  }
  const semFoco = await page.locator('[data-falta-foco]').evaluateAll((els) => els.map((el) => el.outerHTML.slice(0, 120)));
  return { semFoco, semContorno };
}
