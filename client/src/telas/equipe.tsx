import { useRef, useState } from 'react';
import { type Pessoa, pedir, useDados, useEnvio } from '../lib/api';
import { quando } from '../lib/quando';
import { AvisoDeErro } from '../pecas/aviso';
import { Botao } from '../pecas/botao';
import { Formulario } from '../pecas/formulario';
import { Lista } from '../pecas/lista';
import { useRecado } from '../pecas/recado';
import { Topo } from '../pecas/topo';
import { MinhaSenha } from './minha-senha';
import { NovaPessoa } from './nova-pessoa';
import { SenhaProvisoria } from './senha-provisoria';

type Colega = { id: number; nome: string; email: string; ativo: boolean; ultimaEntradaEm: string | null };

export function Equipe({ eu }: { eu: Pessoa }) {
  const { dados: equipe, erro, ler, mudar } = useDados<Colega[]>('/equipe');
  const [criando, setCriando] = useState(false);
  // A linha fica no lugar em que está, mesmo desligada: mudar embaixo do dedo faz tocar na pessoa errada.
  const trocar = (nova: Colega) => mudar((lista) => lista.map((antiga) => (antiga.id === nova.id ? nova : antiga)));

  return (
    <>
      <Topo titulo="Equipe">
        <Botao tipo="contorno" onClick={() => setCriando(true)}>
          Nova pessoa
        </Botao>
      </Topo>
      <AvisoDeErro
        mensagem={erro}
        botao={
          <Botao tipo="contorno" onClick={ler}>
            Tentar de novo
          </Botao>
        }
      />
      {(equipe || !erro) && (
        <div className="bloco">
          <Lista itens={equipe} chave={({ id }) => id} vazio="Ninguém na equipe.">
            {(colega) => <Linha colega={colega} souEu={colega.id === eu.id} aoMudar={trocar} />}
          </Lista>
        </div>
      )}
      <small>Todos têm o mesmo acesso. Cada venda, entrada, baixa e contagem fica com o nome de quem fez.</small>
      {criando && <NovaPessoa aoFechar={() => setCriando(false)} aoCriar={ler} />}
    </>
  );
}

function Linha({ colega, souEu, aoMudar }: { colega: Colega; souEu: boolean; aoMudar: (colega: Colega) => void }) {
  const { id, nome, email, ativo, ultimaEntradaEm } = colega;
  const [trocandoSenha, setTrocandoSenha] = useState(false);
  const quemAbriu = useRef<HTMLButtonElement>();
  const recado = useRecado();
  const { gravar, gravando, erro } = useEnvio(async () => {
    await pedir('PUT', `/equipe/${id}/ativo`, { ativo: !ativo });
    setTrocandoSenha(false);
    aoMudar({ ...colega, ativo: !ativo });
    recado(ativo ? `${nome} não entra mais, em nenhum aparelho. O que lançou continua no nome de ${nome}.` : `${nome} pode entrar de novo, com a mesma senha.`);
  });

  const fechar = () => {
    setTrocandoSenha(false);
    quemAbriu.current?.focus();
  };
  const [conta, provedor] = email.split('@');

  return (
    <>
      <span>
        <b>{nome}</b> {souEu && <span className="etiqueta">você</span>}
        {!ativo && <span className="etiqueta">fora da equipe</span>}
        <small>
          {/* Se não couber, o e-mail quebra no @. */}
          {conta}@<wbr />
          {provedor}, {ultimaEntradaEm ? `entrou ${quando(ultimaEntradaEm)}` : 'ainda não entrou'}
        </small>
      </span>
      <div className="direita">
        {ativo && (
          <Botao
            tipo="contorno"
            aria-label={`Trocar senha de ${nome}`}
            aria-expanded={trocandoSenha}
            onClick={({ currentTarget }) => {
              quemAbriu.current = currentTarget;
              setTrocandoSenha(!trocandoSenha);
            }}
          >
            Trocar senha
          </Botao>
        )}
        {!souEu && (
          <Botao tipo={ativo ? 'risco' : 'contorno'} aria-label={`${ativo ? 'Desligar' : 'Religar'} ${nome}`} gravando={gravando} onClick={gravar}>
            {ativo ? 'Desligar' : 'Religar'}
          </Botao>
        )}
      </div>
      {(trocandoSenha || erro) && (
        <div className="embaixo">
          <AvisoDeErro mensagem={erro} />
          {trocandoSenha && (souEu ? <MinhaTroca aoFechar={fechar} /> : <TrocaDeColega colega={colega} aoFechar={fechar} />)}
        </div>
      )}
    </>
  );
}

function MinhaTroca({ aoFechar }: { aoFechar: () => void }) {
  const recado = useRecado();
  const trocou = () => {
    aoFechar();
    recado('Sua senha foi trocada. Os outros aparelhos onde você estava saem da conta.');
  };
  return <MinhaSenha aoTrocar={trocou} aoFechar={aoFechar} />;
}

function TrocaDeColega({ colega: { id, nome }, aoFechar }: { colega: Colega; aoFechar: () => void }) {
  const [senha, setSenha] = useState('');
  const recado = useRecado();
  const { gravar, gravando, erro, campos } = useEnvio(async () => {
    await pedir('PUT', `/equipe/${id}/senha`, { senha });
    aoFechar();
    recado(`Senha de ${nome} trocada. Os aparelhos onde ${nome} estava saem da conta.`);
  });

  return (
    <Formulario aoGravar={gravar} gravando={gravando} erro={erro} aoFechar={aoFechar} embutido>
      <SenhaProvisoria
        rotulo={`Nova senha para ${nome}, com 8 letras ou mais`}
        value={senha}
        onChange={({ target }) => setSenha(target.value)}
        erro={campos.senha}
      />
    </Formulario>
  );
}
