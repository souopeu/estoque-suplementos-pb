import '../pecas/botao.css';
import { Lista } from '../pecas/lista';
import { Topo } from '../pecas/topo';

const TELAS = [
  { nome: 'Vendas', href: '/vendas', resumo: 'Ver e cancelar vendas de qualquer dia' },
  { nome: 'Relatórios', href: '/relatorios', resumo: 'Mês, lucro, mais vendidos, parados e baixas' },
  { nome: 'Equipe', href: '/equipe', resumo: 'Pessoas e senhas' },
];

/** No celular, as telas que não cabem na barra de baixo. */
export function Mais() {
  return (
    <>
      <Topo titulo="Mais" />
      <div className="bloco">
        <Lista
          itens={TELAS}
          chave={({ href }) => href}
          vazio=""
          direita={({ nome, href }) => (
            <a className="botao contorno" href={href} aria-label={`Abrir ${nome}`}>
              Abrir
            </a>
          )}
        >
          {({ nome, resumo }) => (
            <span>
              <b>{nome}</b>
              <small>{resumo}</small>
            </span>
          )}
        </Lista>
      </div>
    </>
  );
}
