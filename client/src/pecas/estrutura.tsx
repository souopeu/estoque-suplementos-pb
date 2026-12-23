import { type ReactNode, useEffect, useRef } from 'react';
import { SemInternet } from './sem-internet';
import './estrutura.css';

const INICIO = { texto: 'Início', href: '/' };
const VENDER = { texto: 'Vender', href: '/vender' };
const ESTOQUE = { texto: 'Estoque', href: '/estoque' };
const CAIXA = { texto: 'Caixa', href: '/caixa' };
export const MENU = [
  INICIO,
  VENDER,
  ESTOQUE,
  { texto: 'Vendas', href: '/vendas' },
  CAIXA,
  { texto: 'Relatórios', href: '/relatorios' },
  { texto: 'Equipe', href: '/equipe' },
];
const MAIS = { texto: 'Mais', href: '/mais' };
const BARRA = [INICIO, VENDER, ESTOQUE, CAIXA];

type Props = {
  logo: string;
  loja: string;
  pessoa: string;
  aoTrocarPessoa: () => void;
  /** O endereço da tela aberta. */
  atual: string;
  /** Quantas coisas o Início tem para resolver. */
  pendencias: number;
  children: ReactNode;
};

/** O que fica em volta de toda tela: menu ao lado no computador, barra embaixo no celular. */
export function Estrutura({ logo, loja, pessoa, aoTrocarPessoa, atual, pendencias, children }: Props) {
  const tela = useRef<HTMLElement>(null);
  // Ao trocar de tela, o Tab e o leitor de tela começam pelo que é novo, e não pelo menu.
  useEffect(() => tela.current!.focus(), [atual]);

  const item = ({ texto, href }: typeof MAIS, escolhido = href === atual) => (
    <a key={href} href={href} aria-current={escolhido ? 'page' : undefined}>
      {texto}
      {href === INICIO.href && pendencias > 0 && (
        <span className="contador">
          {pendencias}
          <span className="so-leitor"> para resolver</span>
        </span>
      )}
    </a>
  );

  return (
    <div className="estrutura">
      <SemInternet />
      <header className="menu">
        <img src={logo} alt={loja} />
        <nav aria-label="Menu">{MENU.map((tela) => item(tela))}</nav>
        <div className="pessoa">
          <b>{pessoa}</b>
          <button type="button" className="link" onClick={aoTrocarPessoa}>
            Trocar pessoa
          </button>
        </div>
      </header>
      <main key={atual} ref={tela} tabIndex={-1}>
        {children}
      </main>
      <nav className="barra" aria-label="Menu do celular">
        {BARRA.map((tela) => item(tela))}
        {item(
          MAIS,
          BARRA.every(({ href }) => href !== atual),
        )}
      </nav>
    </div>
  );
}
