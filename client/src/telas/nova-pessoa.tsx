import { useState } from 'react';
import { pedir, useEnvio } from '../lib/api';
import { Campo } from '../pecas/campo';
import { Janela } from '../pecas/janela';
import { useRecado } from '../pecas/recado';
import { SenhaProvisoria } from './senha-provisoria';

export function NovaPessoa({ aoFechar, aoCriar }: { aoFechar: () => void; aoCriar: () => void }) {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const recado = useRecado();
  const { gravar, gravando, erro, campos } = useEnvio(async () => {
    const criada = await pedir<{ nome: string }>('POST', '/equipe', { nome, email, senha });
    aoCriar();
    aoFechar();
    recado(`${criada.nome} já pode entrar. No primeiro acesso, escolhe a própria senha.`);
  });

  return (
    <Janela titulo="Nova pessoa" aoFechar={aoFechar} aoGravar={gravar} gravando={gravando} erro={erro}>
      <Campo rotulo="Nome" value={nome} onChange={({ target }) => setNome(target.value)} erro={campos.nome} />
      <Campo rotulo="E-mail" type="email" value={email} onChange={({ target }) => setEmail(target.value)} erro={campos.email} />
      <SenhaProvisoria rotulo="Senha inicial, com 8 letras ou mais" value={senha} onChange={({ target }) => setSenha(target.value)} erro={campos.senha} />
    </Janela>
  );
}
