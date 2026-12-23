import { useRef, useState } from 'react';
import { Botao } from '../pecas/botao';
import { Campo } from '../pecas/campo';
import { Formulario } from '../pecas/formulario';
import { Lista } from '../pecas/lista';
import { useRecado } from '../pecas/recado';

const DEMORA = 300;

/** Exemplo de pergunta no lugar: a primeira gravação falha, como sem internet, e a segunda dá certo. */
export function Pergunta() {
  const [aberta, setAberta] = useState(false);
  const [quantidade, setQuantidade] = useState('12');
  const [estado, setEstado] = useState<{ gravando: boolean; erro?: string }>({ gravando: false });
  const quemAbriu = useRef<HTMLButtonElement>();
  const recado = useRecado();

  const fechar = () => {
    setAberta(false);
    quemAbriu.current?.focus();
  };
  const gravar = () => {
    setEstado({ gravando: true });
    setTimeout(() => {
      if (!estado.erro) return setEstado({ gravando: false, erro: 'O servidor não respondeu. Confira a internet e tente de novo.' });
      setEstado({ gravando: false });
      fechar();
      recado(`Agora são ${quantidade}.`);
    }, DEMORA);
  };

  return (
    <div className="bloco">
      <Lista itens={['Validade 06/2028']} chave={(lote) => lote} vazio="Nenhum lote.">
        {(lote) => (
          <>
            <b>{lote}</b>
            <div className="direita">
              <Botao
                tipo="contorno"
                aria-expanded={aberta}
                onClick={({ currentTarget }) => {
                  quemAbriu.current = currentTarget;
                  setAberta(!aberta);
                }}
              >
                Corrigir
              </Botao>
            </div>
            {aberta && (
              <div className="embaixo">
                <Formulario {...estado} aoGravar={gravar} aoFechar={fechar} embutido>
                  <Campo rotulo="Quantidade certa" inputMode="numeric" value={quantidade} onChange={({ target }) => setQuantidade(target.value)} />
                </Formulario>
              </div>
            )}
          </>
        )}
      </Lista>
    </div>
  );
}
