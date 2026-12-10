import { useMemo, useState } from 'react';
import useApi from '../hooks/useApi';
import { put } from '../services/managerApi';
import PageHeader from '../components/PageHeader';
import Tabs from '../components/Tabs';
import DataTable from '../components/DataTable';
import { FormModal } from '../components/Modal';
import { Field, SearchInput, numero } from '../components/Field';
import Badge, { EstadoBadge } from '../components/Badge';
import { useToast } from '../components/Toast';
import { sinTildes } from '../utils/format';

const ESTADOS_ITEM = ['Disponible', 'Reservado', 'En Tránsito', 'Vendido', 'Bloqueado', 'Baja'];

export default function Inventario() {
  const [tab, setTab] = useState('stock');
  const sedes = useApi('/api/sedes');
  return (
    <>
      <PageHeader title="Inventario" subtitle="Stock por sede y seguimiento de cada unidad física por su IMEI o serie." />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'stock', label: 'Stock por sede' }, { id: 'items', label: 'Ítems (IMEI / serie)' }]} />
      {tab === 'stock' ? <StockTab sedes={sedes.data || []} /> : <ItemsTab sedes={sedes.data || []} />}
    </>
  );
}

function StockTab({ sedes }) {
  const toast = useToast();
  const [sede, setSede] = useState('');
  const [soloAlertas, setSoloAlertas] = useState(false);
  const [buscar, setBuscar] = useState('');
  const [editar, setEditar] = useState(null);
  const stock = useApi('/api/stock', { id_sede: sede, solo_alertas: soloAlertas });

  const filas = useMemo(() => (stock.data || []).filter((s) => !buscar || sinTildes(s.nombre_producto).includes(sinTildes(buscar))), [stock.data, buscar]);

  return (
    <>
      <div className="mg-toolbar">
        <SearchInput value={buscar} onChange={setBuscar} placeholder="Buscar producto..." />
        <select className="mg-input mg-select" value={sede} onChange={(e) => setSede(e.target.value)}>
          <option value="">Todas las sedes</option>
          {sedes.map((s) => <option key={s.id_sede} value={s.id_sede}>{s.nombre_sede}</option>)}
        </select>
        <label className="mg-check"><input type="checkbox" checked={soloAlertas} onChange={(e) => setSoloAlertas(e.target.checked)} />Solo alertas de stock</label>
      </div>
      <DataTable
        rowKey="_k" label="productos" rows={filas.map((s) => ({ ...s, _k: `${s.id_sede}-${s.id_producto}` }))} loading={stock.loading} error={stock.error} onRetry={stock.reload}
        emptyTitle="Sin stock" emptyText="No hay productos con esos filtros."
        columns={[
          { key: 'nombre_producto', label: 'Producto', render: (s) => <strong>{s.nombre_producto}</strong> },
          { key: 'nombre_sede', label: 'Sede' },
          { key: 'stock_disponible', label: 'Disponible', align: 'right', render: (s) => <strong>{s.stock_disponible}</strong> },
          { key: 'stock_reservado', label: 'Reservado', align: 'right' },
          { key: 'stock_en_transito', label: 'En tránsito', align: 'right' },
          { key: 'stock_bloqueado', label: 'Bloqueado', align: 'right' },
          { key: 'stock_minimo', label: 'Mínimo', align: 'right' },
          { key: 'alerta_stock_minimo', label: 'Estado', align: 'center', render: (s) => (s.alerta_stock_minimo ? <Badge tone="red">Reabastecer</Badge> : <Badge tone="green">Normal</Badge>) },
          { key: 'acc', label: '', align: 'right', render: (s) => <button className="mg-btn mg-btn-ghost mg-btn-sm" onClick={() => setEditar(s)}>Definir mínimo</button> },
        ]}
      />
      {editar && (
        <MinimoModal fila={editar} onClose={() => setEditar(null)} onDone={() => { toast.success('Stock mínimo actualizado.'); setEditar(null); stock.reload(); }} />
      )}
    </>
  );
}

function MinimoModal({ fila, onClose, onDone }) {
  const [valor, setValor] = useState(fila.stock_minimo ?? 0);
  const guardar = async () => {
    await put('/api/stock/minimo', {
      id_producto: fila.id_producto,
      id_sede: fila.id_sede,
      stock_minimo: numero(valor, 'Stock mínimo', { min: 0, entero: true }),
    });
    onDone();
  };
  return (
    <FormModal title="Stock mínimo" subtitle={`${fila.nombre_producto} · ${fila.nombre_sede}`} onClose={onClose} onSubmit={guardar} submitLabel="Guardar mínimo">
      <Field label="Unidades mínimas" required hint="Cuando el stock disponible llegue a este número se activa la alerta de reabastecimiento.">
        <input className="mg-input" type="number" min="0" step="1" value={valor} onChange={(e) => setValor(e.target.value)} autoFocus />
      </Field>
    </FormModal>
  );
}

function ItemsTab({ sedes }) {
  const [sede, setSede] = useState('');
  const [estado, setEstado] = useState('');
  const [buscar, setBuscar] = useState('');
  const [texto, setTexto] = useState('');
  const items = useApi('/api/items', { id_sede: sede, estado, buscar, limite: 2000 });

  return (
    <>
      <form className="mg-toolbar" onSubmit={(e) => { e.preventDefault(); setBuscar(texto.trim()); }}>
        <SearchInput value={texto} onChange={(v) => { setTexto(v); if (v === '') setBuscar(''); }} placeholder="IMEI, serie o producto (Enter para buscar)..." />
        <select className="mg-input mg-select" value={sede} onChange={(e) => setSede(e.target.value)}>
          <option value="">Todas las sedes</option>
          {sedes.map((s) => <option key={s.id_sede} value={s.id_sede}>{s.nombre_sede}</option>)}
        </select>
        <select className="mg-input mg-select" value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos los estados</option>
          {ESTADOS_ITEM.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
      </form>
      <DataTable
        rowKey="id_item" label="ítems" rows={items.data} loading={items.loading} error={items.error} onRetry={items.reload}
        emptyTitle="No se encontraron ítems" emptyText="Prueba con otro IMEI, sede o estado."
        columns={[
          { key: 'id_item', label: 'IMEI / serie', render: (i) => <code className="mg-mono">{i.id_item}</code> },
          { key: 'nombre_producto', label: 'Producto', render: (i) => <strong>{i.nombre_producto}</strong> },
          { key: 'nombre_estado', label: 'Estado', align: 'center', render: (i) => <EstadoBadge estado={i.nombre_estado} /> },
          { key: 'nombre_sede', label: 'Sede' },
          { key: 'id_compra', label: 'Compra', align: 'center', render: (i) => `#${i.id_compra}` },
        ]}
      />
    </>
  );
}
