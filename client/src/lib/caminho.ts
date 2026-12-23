import { useSyncExternalStore } from 'react';

const assinar = (avisar: () => void) => {
  addEventListener('popstate', avisar);
  return () => removeEventListener('popstate', avisar);
};

/** O endereço da tela aberta. */
export const useCaminho = () => useSyncExternalStore(assinar, () => location.pathname);

/** Troca de tela sem carregar a página de novo. */
export function ir(endereco: string) {
  if (endereco === location.pathname) return;
  history.pushState(null, '', endereco);
  dispatchEvent(new PopStateEvent('popstate'));
}

// Vale para todo link do sistema. Com Ctrl ou Shift, o navegador abre outra aba ou janela, como sempre.
document.addEventListener('click', (toque) => {
  const link = toque.target instanceof Element ? toque.target.closest('a') : null;
  if (link?.origin !== location.origin || toque.ctrlKey || toque.metaKey || toque.shiftKey) return;
  toque.preventDefault();
  ir(link.pathname);
});
