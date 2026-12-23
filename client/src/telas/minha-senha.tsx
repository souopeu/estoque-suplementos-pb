import { useState } from 'react';
import { ErroDaApi, type Pessoa, pedir, useEnvio } from '../lib/api';
import { Campo } from '../pecas/campo';
import { Formulario } from '../pecas/formulario';
import { Porta } from './porta';

type Props = {
  aoTrocar: (pessoa: Pessoa) => void;
  /** Só quando a troca é por vontade própria, na tela Equipe. */
  aoFechar?: () => void;
};

/** Pede duas vezes: a senha fica escondida, e ninguém mais sabe qual é. */
export function MinhaSenha({ aoTrocar, aoFechar }: Props) {
  const [senha, setSenha] = useState('');
  const [repetida, setRepetida] = useState('');
  const { gravar, gravando, erro, campos } = useEnvio(async () => {
    if (senha !== repetida) throw new ErroDaApi(400, '', { repetida: 'As duas senhas não são iguais.' });
    aoTrocar(await pedir<Pessoa>('PUT', '/eu/senha', { senha }));
  });

  return (
    <Formulario aoGravar={gravar} gravando={gravando} erro={erro} aoFechar={aoFechar} embutido={!!aoFechar}>
      <Campo
        rotulo="Nova senha, com 8 letras ou mais"
        type="password"
        autoComplete="new-password"
        value={senha}
        onChange={({ target }) => setSenha(target.value)}
        erro={campos.senha}
      />
      <Campo
        rotulo="Repita a nova senha"
        type="password"
        autoComplete="new-password"
        value={repetida}
        onChange={({ target }) => setRepetida(target.value)}
        erro={campos.repetida}
      />
    </Formulario>
  );
}

/** Quem recebeu a senha de outra pessoa não passa daqui sem escolher a própria. */
export function EscolherSenha({ aoTrocar, aoTrocarPessoa }: Pick<Props, 'aoTrocar'> & { aoTrocarPessoa: () => void }) {
  return (
    <Porta titulo="Escolha a sua senha">
      <p>A senha que você recebeu serve só para esta primeira entrada. Escolha uma que só você saiba.</p>
      <MinhaSenha aoTrocar={aoTrocar} />
      <button type="button" className="link" onClick={aoTrocarPessoa}>
        Trocar pessoa
      </button>
    </Porta>
  );
}
