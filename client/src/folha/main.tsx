import ReactDOM from 'react-dom/client';
import '../estilo/tokens.css';
import '../estilo/base.css';
import '../pecas/simples.css';
import { ComRecado } from '../pecas/recado';
import { copiarEstados } from './copiar-estados';
import { Folha } from './folha';

copiarEstados();
ReactDOM.createRoot(document.getElementById('root')!).render(
  <ComRecado>
    <Folha />
  </ComRecado>,
);
