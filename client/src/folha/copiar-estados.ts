/**
 * Repete as regras de `:hover` e `:focus` das peças em `.com-mouse` e `.com-foco`.
 * Assim a página mostra o estado parado, e ele nunca fica diferente do de verdade.
 */
export function copiarEstados() {
  for (const estilo of document.styleSheets) {
    for (const { cssText } of [...estilo.cssRules].filter((regra) => /:hover|:focus/.test(regra.cssText))) {
      estilo.insertRule(cssText.replace(/:hover/g, '.com-mouse').replace(/:focus(-visible)?/g, '.com-foco'), estilo.cssRules.length);
    }
  }
}
