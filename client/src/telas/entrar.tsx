import { useState } from 'react';
import { ErroDaApi, type Pessoa, pedir, useEnvio } from '../lib/api';
import { Aviso } from '../pecas/aviso';
import { Campo } from '../pecas/campo';
import { Formulario } from '../pecas/formulario';
import { Porta } from './porta';

type Props = {
  /** Se a entrada acabou no meio do uso, o que a pessoa estava fazendo. */
  venceu?: 'lendo' | 'gravando';
  aoEntrar: (pessoa: Pessoa) => void;
};

export function Entrar({ venceu, aoEntrar }: Props) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const { gravar, gravando, erro, campos } = useEnvio(async () => {
    try {
      aoEntrar(await pedir<Pessoa>('POST', '/entrar', { email, senha }));
    } catch (falha) {
      // Escondida, não dá para achar a letra errada: é melhor escrever de novo.
      if (falha instanceof ErroDaApi && falha.campos.senha) setSenha('');
      throw falha;
    }
  });

  return (
    <Porta titulo="Entrar">
      {venceu && (
        <Aviso titulo="Entre de novo para continuar.">
          {venceu === 'gravando' ? 'O que você estava gravando não foi guardado.' : 'A entrada vale 12 horas e acaba antes se a senha for trocada.'}
        </Aviso>
      )}
      <Formulario aoGravar={gravar} gravando={gravando} erro={erro} botao="Entrar" esperando="Entrando…">
        <Campo
          rotulo="E-mail"
          type="email"
          autoComplete="username"
          value={email}
          onChange={({ target }) => setEmail(target.value)}
          erro={campos.email}
        />
        <Campo
          rotulo="Senha"
          type="password"
          autoComplete="current-password"
          value={senha}
          onChange={({ target }) => setSenha(target.value)}
          erro={campos.senha}
        />
      </Formulario>
      <small>Esqueceu a senha? Outra pessoa da equipe troca para você na tela Equipe.</small>
    </Porta>
  );
}
