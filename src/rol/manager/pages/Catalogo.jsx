import { useMemo, useState } from 'react';
import useApi from '../hooks/useApi';
import { post } from '../services/managerApi';
import PageHeader from '../components/PageHeader';
import Tabs from '../components/Tabs';
import DataTable from '../components/DataTable';
import { FormModal } from '../components/Modal';
import { Field, SearchInput, numero, requerido } from '../components/Field';
import { ActivoBadge } from '../components/Badge';
import Icon from '../components/Icons';
import { useToast } from '../components/Toast';
import { pct, sinTildes } from '../utils/format';

export default function Catalogo() {
  const [tab, setTab] = useState('productos');
  const [crear, setCrear] = useState(false);
  const toast = useToast();

  const productos = useApi('/api/productos');
  const marcas = useApi('/api/marcas');
  const categorias = useApi('/api/categorias');

  const [buscar, setBuscar] = useState('');
  const [fCat, setFCat] = useState('');
  const [fMarca, setFMarca] = useState('');

  const filtrados = useMemo(() => (productos.data || []).filter((p) =>
    (!fCat || String(p.id_categoria) === fCat) &&
    (!fMarca || String(p.id_marca) === fMarca) &&
    (!buscar || sinTildes(p.nombre_producto).includes(sinTildes(buscar)))
  ), [productos.data, buscar, fCat, fMarca]);

  const etiqueta = { productos: 'Nuevo producto', marcas: 'Nueva marca', categorias: 'Nueva categoría' }[tab];
  const cerrar = (reload) => { setCrear(false); reload.reload(); };

  return (
    <>
      <PageHeader
        title="Catálogo"
        subtitle="Productos, marcas y categorías con su margen de ganancia y arancel."
        actions={<button className="mg-btn mg-btn-primary" onClick={() => setCrear(true)}><Icon name="mas" size={16} />{etiqueta}</button>}
      />
      <Tabs value={tab} onChange={setTab} tabs={[
        { id: 'productos', label: 'Productos', count: (productos.data || []).length },
        { id: 'marcas', label: 'Marcas', count: (marcas.data || []).length },
        { id: 'categorias', label: 'Categorías', count: (categorias.data || []).length },
      ]} />

      {tab === 'productos' && (
        <>
          <div className="mg-toolbar">
            <SearchInput value={buscar} onChange={setBuscar} placeholder="Buscar producto por nombre..." />
            <select className="mg-input mg-select" value={fCat} onChange={(e) => setFCat(e.target.value)}>
              <option value="">Todas las categorías</option>
              {(categorias.data || []).map((c) => <option key={c.id_categoria} value={c.id_categoria}>{c.nombre_categoria}</option>)}
            </select>
            <select className="mg-input mg-select" value={fMarca} onChange={(e) => setFMarca(e.target.value)}>
              <option value="">Todas las marcas</option>
              {(marcas.data || []).map((m) => <option key={m.id_marca} value={m.id_marca}>{m.marca}</option>)}
            </select>
          </div>
          <DataTable
            rowKey="id_producto" label="productos" rows={filtrados} loading={productos.loading} error={productos.error} onRetry={productos.reload}
            emptyTitle="No hay productos" emptyText="Crea el primero con el botón «Nuevo producto»."
            columns={[
              { key: 'id_producto', label: 'ID', align: 'center', width: 70 },
              { key: 'nombre_producto', label: 'Producto', render: (p) => <><strong>{p.nombre_producto}</strong>{p.descripcion && <small className="mg-sub">{p.descripcion}</small>}</> },
              { key: 'nombre_categoria', label: 'Categoría' },
              { key: 'marca', label: 'Marca' },
              { key: 'activo', label: 'Estado', align: 'center', render: (p) => <ActivoBadge activo={p.activo} /> },
            ]}
          />
        </>
      )}

      {tab === 'marcas' && (
        <DataTable
          rowKey="id_marca" label="marcas" rows={marcas.data} loading={marcas.loading} error={marcas.error} onRetry={marcas.reload}
          columns={[
            { key: 'id_marca', label: 'ID', align: 'center', width: 70 },
            { key: 'marca', label: 'Marca', render: (m) => <strong>{m.marca}</strong> },
            { key: 'activo', label: 'Estado', align: 'center', render: (m) => <ActivoBadge activo={m.activo} /> },
          ]}
        />
      )}

      {tab === 'categorias' && (
        <DataTable
          rowKey="id_categoria" label="categorías" rows={categorias.data} loading={categorias.loading} error={categorias.error} onRetry={categorias.reload}
          columns={[
            { key: 'id_categoria', label: 'ID', align: 'center', width: 70 },
            { key: 'nombre_categoria', label: 'Categoría', render: (c) => <strong>{c.nombre_categoria}</strong> },
            { key: 'porcentaje_margen_ganancia', label: 'Margen de ganancia', align: 'right', render: (c) => pct(c.porcentaje_margen_ganancia) },
            { key: 'gravamen_arancelario', label: 'Arancel', align: 'right', render: (c) => pct(c.gravamen_arancelario) },
            { key: 'activo', label: 'Estado', align: 'center', render: (c) => <ActivoBadge activo={c.activo} /> },
          ]}
        />
      )}

      {crear && tab === 'productos' && <NuevoProducto categorias={categorias.data || []} marcas={marcas.data || []} onClose={() => setCrear(false)} onDone={() => { toast.success('Producto creado.'); cerrar(productos); }} />}
      {crear && tab === 'marcas' && <NuevaMarca onClose={() => setCrear(false)} onDone={() => { toast.success('Marca creada.'); cerrar(marcas); }} />}
      {crear && tab === 'categorias' && <NuevaCategoria onClose={() => setCrear(false)} onDone={() => { toast.success('Categoría creada.'); cerrar(categorias); }} />}
    </>
  );
}

function NuevoProducto({ categorias, marcas, onClose, onDone }) {
  const [f, setF] = useState({ nombre: '', descripcion: '', cat: '', marca: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const guardar = async () => {
    const body = {
      nombre_producto: requerido(f.nombre, 'Nombre'),
      descripcion: f.descripcion.trim() || undefined,
      id_categoria: Number(requerido(f.cat, 'Categoría')),
      id_marca: Number(requerido(f.marca, 'Marca')),
    };
    await post('/api/productos', body);
    onDone();
  };
  return (
    <FormModal title="Nuevo producto" subtitle="El nombre no puede repetirse." onClose={onClose} onSubmit={guardar} submitLabel="Crear producto">
      <Field label="Nombre" required><input className="mg-input" value={f.nombre} onChange={set('nombre')} maxLength={100} autoFocus /></Field>
      <Field label="Descripción"><input className="mg-input" value={f.descripcion} onChange={set('descripcion')} placeholder="Ej. Celular 128 GB" /></Field>
      <div className="mg-grid-2">
        <Field label="Categoría" required>
          <select className="mg-input" value={f.cat} onChange={set('cat')}><option value="">Selecciona...</option>{categorias.map((c) => <option key={c.id_categoria} value={c.id_categoria}>{c.nombre_categoria}</option>)}</select>
        </Field>
        <Field label="Marca" required>
          <select className="mg-input" value={f.marca} onChange={set('marca')}><option value="">Selecciona...</option>{marcas.map((m) => <option key={m.id_marca} value={m.id_marca}>{m.marca}</option>)}</select>
        </Field>
      </div>
    </FormModal>
  );
}

function NuevaMarca({ onClose, onDone }) {
  const [marca, setMarca] = useState('');
  return (
    <FormModal title="Nueva marca" onClose={onClose} onSubmit={async () => { await post('/api/marcas', { marca: requerido(marca, 'Marca') }); onDone(); }} submitLabel="Crear marca">
      <Field label="Nombre de la marca" required><input className="mg-input" value={marca} onChange={(e) => setMarca(e.target.value)} autoFocus /></Field>
    </FormModal>
  );
}

function NuevaCategoria({ onClose, onDone }) {
  const [f, setF] = useState({ nombre: '', margen: '', arancel: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const guardar = async () => {
    const margen = numero(f.margen, 'Margen de ganancia', { min: 0 });
    const arancel = numero(f.arancel, 'Arancel', { min: 0 });
    await post('/api/categorias', {
      nombre_categoria: requerido(f.nombre, 'Nombre'),
      porcentaje_margen_ganancia: Number((margen / 100).toFixed(4)),
      gravamen_arancelario: Number((arancel / 100).toFixed(4)),
    });
    onDone();
  };
  return (
    <FormModal title="Nueva categoría" subtitle="Escribe los porcentajes como los dirías: 30 significa 30 %." onClose={onClose} onSubmit={guardar} submitLabel="Crear categoría">
      <Field label="Nombre" required><input className="mg-input" value={f.nombre} onChange={set('nombre')} maxLength={50} autoFocus /></Field>
      <div className="mg-grid-2">
        <Field label="Margen de ganancia (%)" required><input className="mg-input" type="number" step="0.01" min="0" value={f.margen} onChange={set('margen')} /></Field>
        <Field label="Arancel (%)" required><input className="mg-input" type="number" step="0.01" min="0" value={f.arancel} onChange={set('arancel')} /></Field>
      </div>
    </FormModal>
  );
}
