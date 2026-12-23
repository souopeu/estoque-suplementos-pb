import { type ReactNode, useEffect } from 'react';

type Props = {
  titulo: string;
  /** À direita: o botão ou o filtro que vale para a tela inteira. */
  children?: ReactNode;
};

/** O alto de cada tela. O nome dela vai também para a aba do navegador. */
export function Topo({ titulo, children }: Props) {
  useEffect(() => {
    document.title = `${titulo} | Estoque`;
  }, [titulo]);
  return (
    <header className="topo">
      <h1>{titulo}</h1>
      {children}
    </header>
  );
}
