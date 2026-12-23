import { type ReactNode, createContext, useCallback, useContext, useEffect, useState } from 'react';
import './recado.css';

const FICA_NA_TELA = 5000;

const Recado = createContext<(texto: string) => void>(() => {});

/** Confirma o que já mudou na tela: `recado('Entraram 12.')`. O que pede decisão é `Aviso`. */
export const useRecado = () => useContext(Recado);

/** Fica em volta de tudo que uma pessoa vê depois de entrar, uma vez. */
export function ComRecado({ children }: { children: ReactNode }) {
  const [recado, setRecado] = useState<{ texto: string }>();
  const mostrar = useCallback((texto: string) => setRecado({ texto }), []);

  useEffect(() => {
    if (!recado) return;
    const relogio = setTimeout(() => setRecado(undefined), FICA_NA_TELA);
    return () => clearTimeout(relogio);
  }, [recado]);

  return (
    <Recado.Provider value={mostrar}>
      {children}
      {/* O leitor de tela só lê o que muda numa região que já estava na página. */}
      <output>{recado && <span className="recado">{recado.texto}</span>}</output>
    </Recado.Provider>
  );
}
