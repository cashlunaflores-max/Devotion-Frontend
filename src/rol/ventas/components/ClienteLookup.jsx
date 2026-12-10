import { useState } from 'react';
import { mensajeDeError } from '../../../utils/api';
import { buscarClientePorDocumento } from '../services/ventasService';
import { formatoUSD } from '../utils/format';
import Badge from './Badge';
import { useToast } from './ToastProvider';

export const CLIENTE_VACIO = { documento: '', nombre: '', existente: null, buscado: false };

/*
  Busca un cliente por NIT/CI.
  - Si existe: muestra su ficha (gasto del mes, socio preferencial).
  - Si no existe: pide el nombre; el cliente se crea al confirmar la operación.
  `valor` / `onChange` siguen la forma de CLIENTE_VACIO.
*/
export default function ClienteLookup({ valor, onChange, disabled = false, textoNuevo }) {
  const toast = useToast();
  const [buscando, setBuscando] = useState(false);

  async function buscar() {
    const documento = valor.documento.trim();
    if (!documento) {
      toast.error('Ingresa el NIT o CI del cliente.');
      return;
    }
    setBuscando(true);
    try {
      const lista = await buscarClientePorDocumento(documento);
      const cliente = Array.isArray(lista) ? lista[0] : null;
      onChange({
        documento,
        nombre: cliente ? cliente.razon_social_o_nombre : valor.nombre,
        existente: cliente ?? null,
        buscado: true,
      });
    } catch (e) {
      toast.error(mensajeDeError(e));
    } finally {
      setBuscando(false);
    }
  }

  return (
    <div className="vt-cliente">
      <label className="vt-label" htmlFor="cliente-doc">
        NIT / CI del cliente
      </label>
      <div className="vt-inline">
        <input
          id="cliente-doc"
          className="vt-input"
          value={valor.documento}
          disabled={disabled}
          placeholder="Ej: 1234567"
          onChange={(e) => onChange({ ...CLIENTE_VACIO, documento: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              buscar();
            }
          }}
        />
        <button type="button" className="vt-btn vt-btn--primary" onClick={buscar} disabled={disabled || buscando}>
          {buscando ? 'Buscando…' : 'Buscar'}
        </button>
      </div>

      {valor.buscado && valor.existente && (
        <div className="vt-cliente__ficha">
          <div>
            <strong>{valor.existente.razon_social_o_nombre}</strong>
            <small>
              Gasto del mes: {formatoUSD(valor.existente.gasto_mes_usd)}
            </small>
          </div>
          {valor.existente.es_socio_preferencial ? <Badge texto="Socio preferencial" tono="violeta" /> : <Badge texto="Cliente registrado" tono="azul" />}
        </div>
      )}

      {valor.buscado && !valor.existente && (
        <div className="vt-field">
          <label className="vt-label" htmlFor="cliente-nombre">
            Nombre o razón social <span className="vt-req">*</span>
          </label>
          <input
            id="cliente-nombre"
            className="vt-input"
            value={valor.nombre}
            disabled={disabled}
            placeholder="Nombre completo o razón social"
            onChange={(e) => onChange({ ...valor, nombre: e.target.value })}
          />
          <p className="vt-hint">{textoNuevo ?? 'Cliente nuevo: se registrará automáticamente al confirmar.'}</p>
        </div>
      )}
    </div>
  );
}
