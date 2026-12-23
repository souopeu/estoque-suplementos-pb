import type { ReactNode } from 'react';
import { LOJA } from '../loja';
import { Topo } from '../pecas/topo';
import './porta.css';

/** O que aparece antes de entrar: só o nome, a logo e o que a pessoa precisa preencher. */
export function Porta({ titulo, children }: { titulo?: string; children: ReactNode }) {
  return (
    <main className="porta">
      <img src={LOJA.logo} alt={LOJA.nome} />
      {titulo ? (
        <div className="bloco">
          <Topo titulo={titulo} />
          {children}
        </div>
      ) : (
        children
      )}
    </main>
  );
}
