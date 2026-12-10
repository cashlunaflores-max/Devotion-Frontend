import { useMemo, useState } from 'react';
import useApi from '../hooks/useApi';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { SearchInput } from '../components/Field';
import { ErrorBox } from '../components/States';
import { ActivoBadge, EstadoBadge } from '../components/Badge';
import { fecha, sinTildes } from '../utils/format';

export default function Equipo() {
  const [rol, setRol] = useState('');
  const [sede, setSede] = useState('');
  const [inactivos, setInactivos] = useState(false);
  const [buscar, setBuscar] = useState('');
  const [ver, setVer] = useState(null);

  const roles = useApi('/api/roles');
  const sedes = useApi('/api/sedes');
  const usuarios = useApi('/api/usuarios', { id_rol: rol, id_sede: sede, incluir_inactivos: inactivos });

  const filas = useMemo(() => (usuarios.data || []).filter((u) =>
    !buscar || sinTildes(`${u.nombre_completo} ${u.correo} ${u.user_name}`).includes(sinTildes(buscar))
  ), [usuarios.data, buscar]);

  return (
    <>
      <PageHeader title="Equipo" subtitle="Consulta quién trabaja en cada sede. La gestión de usuarios la hace RR. HH." />
      <div className="mg-toolbar">
        <SearchInput value={buscar} onChange={setBuscar} placeholder="Buscar por nombre, correo o usuario..." />
        <select className="mg-input mg-select" value={rol} onChange={(e) => setRol(e.target.value)}>
          <option value="">Todos los roles</option>
          {(roles.data || []).map((r) => <option key={r.id_rol} value={r.id_rol}>{r.nombre_rol}</option>)}
        </select>
        <select className="mg-input mg-select" value={sede} onChange={(e) => setSede(e.target.value)}>
          <option value="">Todas las sedes</option>
          {(sedes.data || []).map((s) => <option key={s.id_sede} value={s.id_sede}>{s.nombre_sede}</option>)}
        </select>
        <label className="mg-check"><input type="checkbox" checked={inactivos} onChange={(e) => setInactivos(e.target.checked)} />Mostrar inactivos</label>
      </div>
      <DataTable
        rowKey="id_usuario" label="usuarios" rows={filas} loading={usuarios.loading} error={usuarios.error} onRetry={usuarios.reload} onRowClick={setVer}
        columns={[
          { key: 'id_usuario', label: 'ID', align: 'center', width: 70 },
          { key: 'nombre_completo', label: 'Nombre', render: (u) => <strong>{u.nombre_completo}</strong> },
          { key: 'user_name', label: 'Usuario' },
          { key: 'correo', label: 'Correo' },
          { key: 'nombre_rol', label: 'Rol' },
          { key: 'nombre_sede', label: 'Sede', render: (u) => u.nombre_sede || '—' },
          { key: 'fecha_ingreso', label: 'Ingreso', render: (u) => fecha(u.fecha_ingreso) },
          { key: 'activo', label: 'Estado', align: 'center', render: (u) => <ActivoBadge activo={u.activo} /> },
        ]}
      />
      {ver && <UsuarioDrawer base={ver} onClose={() => setVer(null)} />}
    </>
  );
}

function UsuarioDrawer({ base, onClose }) {
  const { data, loading, error, reload } = useApi(`/api/usuarios/${base.id_usuario}`);
  const u = data || base;
  return (
    <Modal variant="drawer" title={u.nombre_completo} subtitle={u.nombre_rol} onClose={onClose}>
      {error && <ErrorBox message={error} onRetry={reload} />}
      <dl className="mg-kv">
        <dt>Usuario</dt><dd>{u.user_name}</dd>
        <dt>Correo</dt><dd>{u.correo}</dd>
        <dt>Teléfono</dt><dd>{loading ? '...' : u.telefono || '—'}</dd>
        <dt>Sede</dt><dd>{u.nombre_sede || 'Sin sede asignada'}</dd>
        <dt>Ingreso</dt><dd>{fecha(u.fecha_ingreso)}</dd>
        <dt>Estado</dt><dd><EstadoBadge estado={u.activo ? 'Activo' : 'Inactivo'} /></dd>
      </dl>
    </Modal>
  );
}
