import { useState } from 'react';
import { Campo } from '../pecas/campo';
import { Janela } from '../pecas/janela';

const DEMORA = 1000;
const LETRAS_DA_SENHA = 8;

type Props = { aoFechar: () => void; aoGravar: (nome: string) => void };

/** Exemplo de janela: confere os campos e demora um segundo para gravar. */
export function NovaPessoa({ aoFechar, aoGravar }: Props) {
  const [nome, setNome] = useState('');
  const [senha, setSenha] = useState('');
  const [conferiu, setConferiu] = useState(false);
  const [gravando, setGravando] = useState(false);
  const erros = {
    nome: nome.trim() ? undefined : 'Escreva o nome.',
    senha: senha.length < LETRAS_DA_SENHA ? `A senha precisa de ${LETRAS_DA_SENHA} letras ou mais.` : undefined,
  };

  const gravar = () => {
    setConferiu(true);
    if (erros.nome || erros.senha) return;
    setGravando(true);
    setTimeout(() => aoGravar(nome), DEMORA);
  };

  return (
    <Janela titulo="Nova pessoa" aoFechar={aoFechar} aoGravar={gravar} gravando={gravando}>
      <Campo rotulo="Nome" value={nome} onChange={({ target }) => setNome(target.value)} erro={conferiu ? erros.nome : undefined} />
      <Campo
        rotulo="Senha"
        type="password"
        autoComplete="new-password"
        value={senha}
        onChange={({ target }) => setSenha(target.value)}
        erro={conferiu ? erros.senha : undefined}
      />
    </Janela>
  );
}
