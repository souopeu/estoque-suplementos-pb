import { type ReactNode, useEffect, useRef } from 'react';

type PropsPeca = {
  nome: string;
  /** De onde vieram a ideia e o comportamento. */
  origem: string;
  /** Sem o bloco branco em volta: a peça já traz o dela. */
  solta?: boolean;
  children: ReactNode;
};

export function Peca({ nome, origem, solta, children }: PropsPeca) {
  return (
    <section className={solta ? 'peca' : 'peca bloco'} aria-label={nome}>
      <header>
        <h2>{nome}</h2>
        <small>{origem}</small>
      </header>
      <div className="estados">{children}</div>
    </section>
  );
}

const PARADOS: Record<string, string> = { 'mouse em cima': 'com-mouse', foco: 'com-foco' };

type PropsEstado = {
  nome: string;
  /** Ocupa a linha inteira. */
  largo?: boolean;
  /** Quem recebe o mouse ou o foco. */
  alvo?: string;
  children: ReactNode;
};

export function Estado({ nome, largo, alvo = 'button, input', children }: PropsEstado) {
  const quadro = useRef<HTMLElement>(null);
  useEffect(() => {
    if (PARADOS[nome]) quadro.current!.querySelectorAll(alvo).forEach((el) => el.classList.add(PARADOS[nome]));
  }, [nome, alvo]);
  return (
    <figure ref={quadro} className={largo ? 'largo' : undefined}>
      <figcaption>{nome}</figcaption>
      {children}
    </figure>
  );
}
