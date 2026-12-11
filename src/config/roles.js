import { lazy } from 'react';
import { normalizar } from '../utils/texto';

/*
  REGISTRO DE PANTALLAS POR ROL
  -----------------------------
  Cada rol tiene su propia pantalla, cargada de forma perezosa (lazy): el navegador
  solo descarga el código del rol que inició sesión.

  Para agregar un rol nuevo:
1. Crea su carpeta:  src/rol/<nombre>/   con un componente de entrada (export default).
2. Descomenta / agrega una entrada aquí.
  Nada más: App.jsx genera las rutas y los guards a partir de este arreglo.

  `claves` son los nombres de rol (nombre_rol del login) normalizados:
  sin tildes y en minúsculas. Puedes poner varios alias.
*/
export const PANTALLAS = [
  {
    claves: ['vendedor'],
    ruta: '/ventas',
    Pantalla: lazy(() => import('../rol/ventas/VentasApp')),
  },
  {
    claves: ['encargado de almacen', 'encargado de deposito'],
    ruta: '/almacen',
    Pantalla: lazy(() => import('../rol/encargado_deposito/EncargadoDeposito')),
  },
  {
    claves: ['manager'],
    ruta: '/manager',
    Pantalla: lazy(() => import('../rol/manager/ManagerPage')),
  },
  {
    claves: ['jefe de recursos humanos'],
    ruta: '/rrhh',
    Pantalla: lazy(() => import('../rrhh/RRHH')),
  },
  {
    claves: ['analista power bi', 'analista'],
    ruta: '/bi',
    Pantalla: lazy(() => import('../rol/bi/BiApp')),
  },
  {
    claves: ['auditor general', 'auditor'],
    ruta: '/auditoria',
    Pantalla: lazy(() => import('../rol/auditor/AuditorApp')),
  },
  // Roles que existen en la base pero todavia no tienen pantalla (van a /sin-pantalla):
  //   'auditor general'          -> ../rol/auditor/AuditorApp
  //   'analista power bi'        -> ../rol/bi/BiApp
  // Cuando exista una, agregala aqui con su ruta y su lazy(() => import(...)).
];

export const buscarPantalla = (nombreRol) =>
  PANTALLAS.find((p) => p.claves.includes(normalizar(nombreRol))) ?? null;

// Ruta a la que debe ir un usuario según su rol (úsala en el Login tras guardar la sesión).
export const rutaInicial = (nombreRol) => buscarPantalla(nombreRol)?.ruta ?? '/sin-pantalla';