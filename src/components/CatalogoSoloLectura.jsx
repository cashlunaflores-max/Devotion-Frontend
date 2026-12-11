import '../rol/manager/styles/manager.css';
import { ToastProvider } from '../rol/manager/components/Toast';
import Catalogo from '../rol/manager/pages/Catalogo';
import { getUsuario } from '../utils/session';

// Catálogo del Manager en modo lectura, para Vendedor y Encargado de Almacén.
export default function CatalogoSoloLectura() {
  const usuario = getUsuario();
  return (
    <ToastProvider>
      <div className="mg-app mg-embed">
        <div className="mg-content">
          <Catalogo soloLectura usuario={usuario} />
        </div>
      </div>
    </ToastProvider>
  );
}
