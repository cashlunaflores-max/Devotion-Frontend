import { useEffect, useMemo, useRef, useState } from 'react';
import useApi from '../hooks/useApi';
import { post } from '../services/managerApi';
import PageHeader from '../components/PageHeader';
import Tabs from '../components/Tabs';
import DataTable from '../components/DataTable';
import { FormModal } from '../components/Modal';
import { Field, SearchInput, numero, requerido } from '../components/Field';
import Badge, { ActivoBadge } from '../components/Badge';
import Icon from '../components/Icons';
import { useToast } from '../components/Toast';
import FichaProducto from '../components/FichaProducto';
import FichaForm from '../components/FichaForm';
import { pct, sinTildes } from '../utils/format';
import { GAMAS, esDocMongo, normalizarMongo } from '../utils/fichas';

const FILTROS_VACIOS = { ram: '', ram_min: '', gama: '', aut: '', aut_horas: '' };

// Filtros avanzados del formulario -> parámetros de GET /api/productos/mongo (solo los que tengan valor).
function aParams(d) {
  const p = {};
  if (d.ram.trim()) p.ram = d.ram.trim();
  if (d.ram_min.trim()) p.ram_min = d.ram_min.trim();
  if (d.gama) p.gama = d.gama;
  if (d.aut === 'si') p.autonomia = 'true';
  else if (d.aut === 'no') p.autonomia = 'false';
  else if (d.aut === 'horas' && d.aut_horas.trim()) p.autonomia = `${d.aut_horas.trim()}h`;
  return p;
}

// Vista de solo lectura (vendedor y encargado de almacén): sin crear productos ni fichas.
export default function Catalogo({ usuario, soloLectura = false }) {
  const [tab, setTab] = useState('productos');
  const [crear, setCrear] = useState(false);
  const [fichaUI, setFichaUI] = useState(null); // { modo: 'ver' | 'crear' | 'editar', p }
  const toast = useToast();

  const marcas = useApi('/api/marcas');
  const categorias = useApi('/api/categorias');

  const [buscar, setBuscar] = useState('');
  const [fCat, setFCat] = useState('');
  const [fMarca, setFMarca] = useState('');

  // Filtros avanzados: "draft" es lo que se escribe, "avanzados" lo que ya se aplicó.
  const [panel, setPanel] = useState(false);
  const [draft, setDraft] = useState(FILTROS_VACIOS);
  const [avanzados, setAvanzados] = useState({});
  const panelRef = useRef(null);
  useEffect(() => {
    if (!panel) return undefined;
    const fuera = (e) => panelRef.current && !panelRef.current.contains(e.target) && setPanel(false);
    document.addEventListener('mousedown', fuera);
    return () => document.removeEventListener('mousedown', fuera);
  }, [panel]);

  // Sin ningún filtro avanzado -> endpoint original GET /api/productos (con ?cede si el usuario tiene sede).
  // Con filtros avanzados -> GET /api/productos/mongo (categoría y marca elegidas arriba también se envían).
  const hayMongo = Object.keys(avanzados).length > 0;
  const catSel = (categorias.data || []).find((c) => String(c.id_categoria) === fCat);
  const marcaSel = (marcas.data || []).find((m) => String(m.id_marca) === fMarca);
  const params = hayMongo
    ? { ...avanzados, categoria: catSel?.nombre_categoria, marca: marcaSel?.marca }
    : (usuario?.id_sede ? { cede: usuario.id_sede } : undefined);
  const productos = useApi(hayMongo ? '/api/productos/mongo' : '/api/productos', params);

  const filas = useMemo(() => (Array.isArray(productos.data) ? productos.data : []).map((p) => (esDocMongo(p) ? normalizarMongo(p) : p)), [productos.data]);
  const filtrados = useMemo(() => filas.filter((p) =>
    (p._mongo || ((!fCat || String(p.id_categoria) === fCat) && (!fMarca || String(p.id_marca) === fMarca))) &&
    (!buscar || sinTildes(p.nombre_producto).includes(sinTildes(buscar)))
  ), [filas, buscar, fCat, fMarca]);

  const aplicar = () => { setAvanzados(aParams(draft)); setPanel(false); };
  const limpiar = () => { setDraft(FILTROS_VACIOS); setAvanzados({}); setPanel(false); };
  const setD = (k) => (e) => setDraft((d) => ({ ...d, [k]: e.target.value }));

  const etiqueta = { productos: 'Nuevo producto', marcas: 'Nueva marca', categorias: 'Nueva categoría' }[tab];
  const cerrar = (reload) => { setCrear(false); reload.reload(); };

  return (
    <>
      <PageHeader
        title="Catálogo"
        subtitle="Productos, marcas y categorías con su margen de ganancia y arancel."
        actions={!soloLectura && <button className="mg-btn mg-btn-primary" onClick={() => setCrear(true)}><Icon name="mas" size={16} />{etiqueta}</button>}
      />
      <Tabs value={tab} onChange={setTab} tabs={[
        { id: 'productos', label: 'Productos', count: filas.length },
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

            <div className="mg-pop-wrap" ref={panelRef}>
              <button type="button" className={`mg-btn ${hayMongo ? 'mg-btn-primary' : 'mg-btn-ghost'}`} onClick={() => setPanel((v) => !v)} aria-expanded={panel}>
                <Icon name="filtro" size={16} />Filtros avanzados{hayMongo && <span className="mg-count">{Object.keys(avanzados).length}</span>}
              </button>
              {panel && (
                <div className="mg-pop" role="dialog" aria-label="Filtros avanzados">
                  <div className="mg-grid-2">
                    <Field label="RAM exacta" hint="Ej. 8, 8 GB, 1 TB"><input className="mg-input" value={draft.ram} onChange={setD('ram')} placeholder="8 GB" /></Field>
                    <Field label="RAM mínima (GB)"><input className="mg-input" type="number" min="0" value={draft.ram_min} onChange={setD('ram_min')} placeholder="8" /></Field>
                    <Field label="Gama">
                      <select className="mg-input" value={draft.gama} onChange={setD('gama')}>
                        <option value="">Cualquiera</option>
                        {GAMAS.map((g) => <option key={g} value={g}>{g[0].toUpperCase() + g.slice(1)}</option>)}
                      </select>
                    </Field>
                    <Field label="Autonomía">
                      <select className="mg-input" value={draft.aut} onChange={setD('aut')}>
                        <option value="">Cualquiera</option>
                        <option value="si">Con batería propia</option>
                        <option value="no">Sin batería propia</option>
                        <option value="horas">Al menos N horas</option>
                      </select>
                    </Field>
                    {draft.aut === 'horas' && <Field label="Horas mínimas"><input className="mg-input" type="number" min="0" step="0.5" value={draft.aut_horas} onChange={setD('aut_horas')} placeholder="6" /></Field>}
                  </div>
                  <p className="mg-hint">Con estos filtros se consulta MongoDB: máximo 15 productos con RAM registrada, de mayor a menor RAM. La categoría y la marca elegidas arriba también se envían.</p>
                  <div className="mg-form-actions">
                    <button type="button" className="mg-btn mg-btn-ghost mg-btn-sm" onClick={limpiar}>Limpiar</button>
                    <button type="button" className="mg-btn mg-btn-primary mg-btn-sm" onClick={aplicar}>Aplicar</button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {hayMongo && (
            <div className="mg-notice">
              <Icon name="filtro" size={16} />
              <span>Filtros avanzados activos: hasta 15 productos con RAM registrada, de mayor a menor RAM.</span>
              <button type="button" className="mg-link" onClick={limpiar}>Quitar filtros</button>
            </div>
          )}

          <DataTable
            rowKey="id_producto" label="productos" rows={filtrados} loading={productos.loading} error={productos.error} onRetry={productos.reload}
            emptyTitle={hayMongo ? 'Ningún producto cumple los filtros' : 'No hay productos'}
            emptyText={hayMongo ? 'Prueba con menos filtros o quítalos para ver todo el catálogo.' : (soloLectura ? 'Todavía no hay productos.' : 'Crea el primero con el botón «Nuevo producto».')}
            columns={[
              { key: 'id_producto', label: 'ID', align: 'center', width: 70 },
              { key: 'nombre_producto', label: 'Producto', render: (p) => <><strong>{p.nombre_producto}</strong>{p.descripcion && <small className="mg-sub">{p.descripcion}</small>}</> },
              { key: 'nombre_categoria', label: 'Categoría' },
              { key: 'marca', label: 'Marca' },
              { key: 'activo', label: 'Estado', align: 'center', render: (p) => (p._mongo ? <Badge tone="blue">Con ficha</Badge> : <ActivoBadge activo={p.activo} />) },
              {
                key: 'acciones', label: '', align: 'right', width: soloLectura ? 60 : 130,
                render: (p) => (
                  <div className="mg-row-actions">
                    <button type="button" className="mg-btn-icon" title="Ver ficha" aria-label={`Ver ficha de ${p.nombre_producto}`} onClick={() => setFichaUI({ modo: 'ver', p })}><Icon name="ojo" /></button>
                    {!soloLectura && (
                      <>
                        <button type="button" className="mg-btn-icon" title={p._mongo ? 'Este producto ya tiene ficha' : 'Crear ficha'} aria-label={`Crear ficha de ${p.nombre_producto}`} disabled={p._mongo} onClick={() => setFichaUI({ modo: 'crear', p })}><Icon name="fichaMas" /></button>
                        <button type="button" className="mg-btn-icon" title="Editar ficha" aria-label={`Editar ficha de ${p.nombre_producto}`} onClick={() => setFichaUI({ modo: 'editar', p })}><Icon name="editar" /></button>
                      </>
                    )}
                  </div>
                ),
              },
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

      {fichaUI?.modo === 'ver' && (
        <FichaProducto
          producto={fichaUI.p} soloLectura={soloLectura} onClose={() => setFichaUI(null)}
          onEditar={() => setFichaUI({ modo: 'editar', p: fichaUI.p })} onCrear={() => setFichaUI({ modo: 'crear', p: fichaUI.p })}
        />
      )}
      {(fichaUI?.modo === 'crear' || fichaUI?.modo === 'editar') && (
        <FichaForm
          modo={fichaUI.modo} producto={fichaUI.p} onClose={() => setFichaUI(null)}
          onDone={(msg) => { toast.success(msg); productos.reload(); setFichaUI({ modo: 'ver', p: fichaUI.p }); }}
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
