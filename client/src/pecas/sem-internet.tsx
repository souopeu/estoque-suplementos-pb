import { useSyncExternalStore } from 'react';
import './sem-internet.css';

const avisarQuandoMudar = (avisar: () => void) => {
  window.addEventListener('online', avisar);
  window.addEventListener('offline', avisar);
  return () => {
    window.removeEventListener('online', avisar);
    window.removeEventListener('offline', avisar);
  };
};

// shortcut: só sabe da rede do aparelho; Wi-Fi ligado com a internet da loja caída aparece como erro ao gravar.
const temInternet = () => navigator.onLine;

export function SemInternet() {
  const ligada = useSyncExternalStore(avisarQuandoMudar, temInternet);
  return (
    <output className="sem-internet">
      {!ligada && <span>Sem internet. Dá para montar a venda; ela só é gravada quando a internet voltar.</span>}
    </output>
  );
}
