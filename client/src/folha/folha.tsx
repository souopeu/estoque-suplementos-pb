import { useEffect, useState } from 'react';
import { Abas } from '../pecas/abas';
import { Aviso } from '../pecas/aviso';
import { Botao } from '../pecas/botao';
import { Campo, Escolha } from '../pecas/campo';
import { Estrutura } from '../pecas/estrutura';
import { Filtros } from '../pecas/filtros';
import { Lista } from '../pecas/lista';
import { Passo } from '../pecas/passo';
import { Produto } from '../pecas/produto';
import { useRecado } from '../pecas/recado';
import { type Coluna, Tabela } from '../pecas/tabela';
import { Topo } from '../pecas/topo';
import { ABAS, DIAS, type Exemplo, FILTROS, MOTIVOS, PRODUTOS } from './exemplos';
import './folha.css';
import logo from './logo.svg';
import { NovaPessoa } from './nova-pessoa';
import { Pergunta } from './pergunta';
import { Estado, Peca } from './quadros';

/** Todas as peças, com todos os estados. Só existe no modo de desenvolvimento: /pecas.html */
export function Folha() {
  const [endereco, setEndereco] = useState('/estoque');
  // Faz o papel da navegação, que chega com a primeira tela.
  useEffect(() => {
    const irPara = (toque: MouseEvent) => {
      const href = toque.target instanceof Element && toque.target.closest('a')?.getAttribute('href');
      if (!href) return;
      toque.preventDefault();
      if (href !== location.pathname) setEndereco(href);
    };
    document.addEventListener('click', irPara);
    return () => document.removeEventListener('click', irPara);
  }, []);

  return (
    <Estrutura logo={logo} loja="Nome da loja" pessoa="Ana" aoTrocarPessoa={() => {}} atual={`/${endereco.split('/')[1]}`} pendencias={3}>
      <div className="folha">
        <Topo titulo="Peças das telas">
          <span className="etiqueta">tudo de exemplo</span>
        </Topo>
        <Botoes />
        <Campos />
        <Avisos />
        <Janelas />
        <Peca nome="Pergunta no lugar" origem="do desenho aprovado: a troca de senha da tela Equipe" solta>
          <Estado nome="abrir, falhar e gravar">
            <Pergunta />
          </Estado>
        </Peca>
        <Listas />
        <Tabelas />
        <Escolhas />
        <Peca nome="Aba" origem="coss.com/ui Tabs; medidas do Mística" solta>
          <Estado nome="normal" largo>
            <Abas nome="Partes do Estoque" abas={ABAS} atual={endereco.startsWith('/estoque') ? endereco : '/estoque'} />
          </Estado>
        </Peca>
        <Menus />
      </div>
    </Estrutura>
  );
}

function Botoes() {
  return (
    <Peca nome="Botão" origem="coss.com/ui Button e GOV.UK Button; medidas do Mística">
      <Estado nome="normal">
        <div className="botoes">
          <Botao>Dar entrada</Botao>
          <Botao tipo="contorno">Ver</Botao>
          <Botao tipo="risco">Dar baixa</Botao>
          <Botao tipo="perigo">Cancelar venda</Botao>
        </div>
      </Estado>
      <Estado nome="mouse em cima">
        <div className="botoes">
          <Botao>Dar entrada</Botao>
          <Botao tipo="contorno">Ver</Botao>
          <Botao tipo="risco">Dar baixa</Botao>
        </div>
      </Estado>
      <Estado nome="foco">
        <Botao>Dar entrada</Botao>
      </Estado>
      <Estado nome="desligado">
        <Botao disabled>Receber</Botao>
      </Estado>
      <Estado nome="gravando">
        <Botao gravando>Concluir venda</Botao>
      </Estado>
      <Estado nome="grande, um por tela" largo>
        <Botao grande>Concluir venda</Botao>
      </Estado>
      <Estado nome="link">
        <button type="button" className="link">
          Outra validade
        </button>
      </Estado>
    </Peca>
  );
}

function Campos() {
  const motivos = MOTIVOS.map((motivo) => <option key={motivo}>{motivo}</option>);
  return (
    <Peca nome="Campo" origem="coss.com/ui Field e GOV.UK Error message; medidas do Mística">
      <Estado nome="normal">
        <Campo rotulo="Quantidade" inputMode="numeric" defaultValue="12" />
        <Escolha rotulo="Motivo">{motivos}</Escolha>
      </Estado>
      <Estado nome="foco">
        <Campo rotulo="Quantidade" inputMode="numeric" defaultValue="12" />
      </Estado>
      <Estado nome="erro">
        <Campo rotulo="Validade" inputMode="numeric" defaultValue="28/06" erro="Escreva assim: 06/2028." />
        <Escolha rotulo="Motivo da baixa" erro="Escolha o motivo.">
          <option>Escolha</option>
          {motivos}
        </Escolha>
      </Estado>
      <Estado nome="desligado">
        <Campo rotulo="Preço de venda" defaultValue="79,90" disabled />
      </Estado>
      <Estado nome="forte">
        <Campo rotulo="Valor recebido" forte inputMode="decimal" defaultValue="100,00" />
      </Estado>
      <Estado nome="busca" largo>
        <Campo rotulo="Procurar produto" busca />
      </Estado>
    </Peca>
  );
}

function Avisos() {
  const recado = useRecado();
  return (
    <Peca nome="Aviso" origem="coss.com/ui Alert e Atlassian Section message">
      <Estado nome="informação" largo>
        <Aviso titulo="Confere.">A gaveta tem o que o sistema esperava.</Aviso>
      </Estado>
      <Estado nome="atenção" largo>
        <Aviso tom="atencao" titulo="Falta o preço." botao={<Botao>Pôr preço</Botao>}>
          Sem ele, não dá para vender.
        </Aviso>
      </Estado>
      <Estado nome="perigo" largo>
        <Aviso tom="perigo" titulo="Venceu em 04/2026." botao={<Botao tipo="perigo">Dar baixa</Botao>}>
          Tire as 2 unidades da prateleira.
        </Aviso>
      </Estado>
      <Estado nome="sem internet" largo>
        <div className="sem-internet">
          <span>Sem internet. Dá para montar a venda; ela só é gravada quando a internet voltar.</span>
        </div>
      </Estado>
      <Estado nome="recado">
        <Botao tipo="contorno" onClick={() => recado('Entraram 12. O custo médio agora é R$ 34,00.')}>
          Mostrar o recado
        </Botao>
      </Estado>
    </Peca>
  );
}

function Janelas() {
  const [aberta, setAberta] = useState(false);
  const [pessoas, setPessoas] = useState(['Ana', 'Bia']);
  const recado = useRecado();
  return (
    <Peca nome="Janela" origem="coss.com/ui Dialog e Primer Dialog; <dialog> do navegador" solta>
      <Estado nome="abrir, errar e gravar">
        <Botao tipo="contorno" onClick={() => setAberta(true)}>
          Nova pessoa
        </Botao>
        <div className="bloco">
          <Lista itens={pessoas} chave={(pessoa) => pessoa} vazio="Ninguém na equipe.">
            {(pessoa) => <b>{pessoa}</b>}
          </Lista>
        </div>
        {aberta && (
          <NovaPessoa
            aoFechar={() => setAberta(false)}
            aoGravar={(nome) => {
              setPessoas([...pessoas, nome]);
              setAberta(false);
              recado(`${nome} já pode entrar.`);
            }}
          />
        )}
      </Estado>
    </Peca>
  );
}

const semLista = (
  <Aviso tom="perigo" titulo="Não deu para abrir a lista." botao={<Botao tipo="contorno">Tentar de novo</Botao>}>
    Confira a internet.
  </Aviso>
);

const produto = ({ nome, detalhe, marca, imagem, cor }: Exemplo) => <Produto nome={nome} detalhe={detalhe} abaixo={marca} imagem={imagem} cor={cor} />;

function Listas() {
  const direita = ({ validade, tom, doLote }: Exemplo) => (
    <>
      <span className={`etiqueta ${tom}`}>{validade}</span>
      <span>{doLote} un.</span>
      {tom === 'perigo' && <Botao tipo="risco">Dar baixa</Botao>}
    </>
  );
  const lista = (itens: Exemplo[] | undefined, vazio = 'Nenhum lote vence até junho.') => (
    <Lista itens={itens} chave={({ nome }) => nome} vazio={vazio} direita={direita}>
      {produto}
    </Lista>
  );
  return (
    <Peca nome="Lista" origem="Carbon Structured list; estados do coss.com/ui Skeleton e Empty" solta>
      <Estado nome="normal" largo>
        <div className="bloco">
          <h3 className="grupo">Vencidos</h3>
          {lista(PRODUTOS.slice(2))}
          <h3 className="grupo">Até 30 dias</h3>
          {lista([], 'Nenhum.')}
          <h3 className="grupo">61 a 90 dias</h3>
          {lista(PRODUTOS.slice(1, 2))}
          <h3 className="grupo">Depois</h3>
          {lista(PRODUTOS.slice(0, 1))}
        </div>
      </Estado>
      <Estado nome="carregando">
        <div className="bloco">{lista(undefined)}</div>
      </Estado>
      <Estado nome="vazio">
        <div className="bloco">{lista([])}</div>
      </Estado>
      <Estado nome="erro">{semLista}</Estado>
      <Estado nome="contas">
        <div className="bloco">
          <h2>Recebido hoje</h2>
          <dl className="contas">
            <div>
              <dt>Dinheiro</dt>
              <dd>R$ 412,30</dd>
            </div>
            <div>
              <dt>
                Pix <small>já sem R$ 59,90 devolvidos hoje</small>
              </dt>
              <dd>R$ 776,17</dd>
            </div>
            <div className="total">
              <dt>Total</dt>
              <dd>R$ 1.188,47</dd>
            </div>
          </dl>
        </div>
      </Estado>
    </Peca>
  );
}

const COLUNAS: Coluna<Exemplo>[] = [
  { titulo: 'Produto', celular: 'nome', valor: produto },
  { titulo: 'Disponível', celular: 'segundo', numero: true, unidade: 'na loja', valor: ({ naLoja }) => <b>{naLoja}</b> },
  { titulo: 'Vence primeiro', valor: ({ validade, tom }) => <span className={`etiqueta ${tom}`}>{validade}</span> },
  { titulo: 'Custo', numero: true, valor: ({ custo }) => custo },
  { titulo: 'Preço', celular: 'valor', numero: true, valor: ({ preco }) => preco },
];

const COLUNAS_DOS_DIAS: Coluna<(typeof DIAS)[number]>[] = [
  { titulo: 'Dia', celular: 'nome', valor: ({ dia }) => <b>{dia}</b> },
  { titulo: 'Fechou', celular: 'abaixo', valor: ({ quem }) => quem },
  { titulo: 'Total', celular: 'valor', numero: true, valor: ({ total }) => total },
  { titulo: 'Gaveta', celular: 'segundo', numero: true, valor: ({ gaveta, tom }) => <span className={`etiqueta ${tom}`}>{gaveta}</span> },
];

function Tabelas() {
  const [escolhida, setEscolhida] = useState(PRODUTOS[1].nome);
  const tabela = (linhas: Exemplo[] | undefined, qual?: string) => (
    <Tabela
      legenda="Produtos"
      colunas={COLUNAS}
      linhas={linhas}
      chave={({ nome }) => nome}
      vazio="Nenhum produto com esse nome."
      escolhida={qual}
      aoEscolher={({ nome }) => setEscolhida(nome)}
    />
  );
  return (
    <Peca nome="Tabela" origem="coss.com/ui Table e GOV.UK Table; no celular vira lista" solta>
      <Estado nome="normal" largo>
        <div className="bloco">{tabela(PRODUTOS, escolhida)}</div>
      </Estado>
      <Estado nome="mouse em cima" alvo="tbody tr" largo>
        <div className="bloco">{tabela(PRODUTOS.slice(0, 1))}</div>
      </Estado>
      <Estado nome="foco" largo>
        <div className="bloco">{tabela(PRODUTOS.slice(0, 1))}</div>
      </Estado>
      <Estado nome="carregando" largo>
        <div className="bloco">{tabela(undefined)}</div>
      </Estado>
      <Estado nome="vazio">
        <div className="bloco">{tabela([])}</div>
      </Estado>
      <Estado nome="erro">{semLista}</Estado>
      <Estado nome="dias fechados" largo>
        <div className="bloco">
          <Tabela legenda="Dias fechados" colunas={COLUNAS_DOS_DIAS} linhas={DIAS} chave={({ dia }) => dia} vazio="Nenhum dia fechado." />
        </div>
      </Estado>
    </Peca>
  );
}

function Escolhas() {
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]['texto']>('Todos');
  const [quantos, setQuantos] = useState<number | null>(1);
  const [contados, setContados] = useState<number | null>(null);
  return (
    <Peca nome="Passo, filtro e etiqueta" origem="coss.com/ui Number Field, Toggle Group e Badge; medidas do Mística">
      <Estado nome="passo na venda">
        <Passo nome="Creatina" valor={quantos} aoMudar={setQuantos} />
      </Estado>
      <Estado nome="passo na contagem, antes de contar">
        <Passo nome="Validade 06/2028" valor={contados} aoMudar={setContados} digita />
      </Estado>
      <Estado nome="etiquetas">
        <div className="botoes">
          <span className="etiqueta">vence 06/2028</span>
          <span className="etiqueta atencao">sem preço</span>
          <span className="etiqueta perigo">venceu 04/2026</span>
        </div>
      </Estado>
      <Estado nome="filtros" largo>
        <Filtros nome="Mostrar" opcoes={FILTROS} escolhido={filtro} aoEscolher={setFiltro} />
      </Estado>
    </Peca>
  );
}

/** No computador aparece o item do menu; no celular, o da barra. */
function ItemDoMenu({ atual }: { atual?: boolean }) {
  const item = (
    <a href={location.pathname} aria-current={atual ? 'page' : undefined}>
      Estoque
    </a>
  );
  return (
    <>
      <div className="menu">
        <nav aria-label="Exemplo de menu">{item}</nav>
      </div>
      <nav className="barra" aria-label="Exemplo de barra">
        {item}
      </nav>
    </>
  );
}

function Menus() {
  return (
    <Peca nome="Menu" origem="Base Web Side navigation e Bottom navigation; o de verdade está em volta desta página" solta>
      <Estado nome="normal">
        <ItemDoMenu />
      </Estado>
      <Estado nome="tela aberta">
        <ItemDoMenu atual />
      </Estado>
      <Estado nome="mouse em cima" alvo=".menu a">
        <ItemDoMenu />
      </Estado>
      <Estado nome="foco" alvo="a">
        <ItemDoMenu />
      </Estado>
    </Peca>
  );
}
