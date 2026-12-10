// Quita tildes y mayúsculas para comparar textos ("Almacén" === "almacen").
export const normalizar = (texto = '') =>
  String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
