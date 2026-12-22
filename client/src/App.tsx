import { useEffect, useState } from 'react';

export default function App() {
  const [servidor, setServidor] = useState('Procurando o servidor…');

  useEffect(() => {
    fetch('/api/saude')
      .then((resposta) => setServidor(resposta.ok ? 'Servidor ligado.' : 'O servidor respondeu com erro.'))
      .catch(() => setServidor('Sem resposta do servidor.'));
  }, []);

  return (
    <main>
      <h1>Estoque Suplementos Naturais PB</h1>
      <p role="status">{servidor}</p>
    </main>
  );
}
