import type { ErroDaApi, Pessoa } from './lib/api';
import { useCaminho } from './lib/caminho';
import { useEntrada } from './lib/entrada';
import { LOJA } from './loja';
import { AvisoDeErro } from './pecas/aviso';
import { Botao } from './pecas/botao';
import { Estrutura, MENU } from './pecas/estrutura';
import { ComRecado, useRecado } from './pecas/recado';
import { Topo } from './pecas/topo';
import { Entrar } from './telas/entrar';
import { Equipe } from './telas/equipe';
import { Mais } from './telas/mais';
import { EscolherSenha } from './telas/minha-senha';
import { Porta } from './telas/porta';

export default function App() {
  const { pessoa, venceu, erro, conferir, entrar, sair } = useEntrada();

  if (pessoa === undefined) return <Porta>{erro ? <SemServidor erro={erro} aoTentar={conferir} /> : <p>Abrindo…</p>}</Porta>;
  if (!pessoa) return <Entrar venceu={venceu} aoEntrar={entrar} />;
  return (
    // Com a pessoa na chave, nada do que uma abriu fica na tela para a outra, nem o recado.
    <ComRecado key={pessoa.id}>
      <Dentro pessoa={pessoa} aoTrocarSenha={entrar} sair={sair} />
    </ComRecado>
  );
}

type PropsDentro = { pessoa: Pessoa; aoTrocarSenha: (pessoa: Pessoa) => void; sair: () => Promise<void> };

function Dentro({ pessoa, aoTrocarSenha, sair }: PropsDentro) {
  const secao = `/${useCaminho().split('/')[1]}`;
  const recado = useRecado();
  const trocarPessoa = () => void sair().catch(({ message }: ErroDaApi) => recado(message));

  if (pessoa.trocarSenha) return <EscolherSenha aoTrocar={aoTrocarSenha} aoTrocarPessoa={trocarPessoa} />;
  return (
    <Estrutura logo={LOJA.logo} loja={LOJA.nome} pessoa={pessoa.nome} aoTrocarPessoa={trocarPessoa} atual={secao} pendencias={0}>
      <Tela secao={secao} eu={pessoa} />
    </Estrutura>
  );
}

function SemServidor({ erro, aoTentar }: { erro: string; aoTentar: () => void }) {
  return <AvisoDeErro mensagem={erro} botao={<Botao onClick={aoTentar}>Tentar de novo</Botao>} />;
}

function Tela({ secao, eu }: { secao: string; eu: Pessoa }) {
  if (secao === '/equipe') return <Equipe eu={eu} />;
  if (secao === '/mais') return <Mais />;
  const nome = MENU.find(({ href }) => href === secao)?.texto;
  return (
    <>
      <Topo titulo={nome ?? 'Tela não encontrada'} />
      <p className="bloco vazio">{nome ? 'Esta tela ainda não ficou pronta.' : 'Escolha outra no menu.'}</p>
    </>
  );
}
