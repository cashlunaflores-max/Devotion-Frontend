import { createContext, useContext } from 'react';

// Datos que casi todas las pantallas del vendedor necesitan: quién es, su sede y cómo navegar.
const VentasContext = createContext(null);

export const VentasProvider = VentasContext.Provider;

export function useVentas() {
  const ctx = useContext(VentasContext);
  if (!ctx) throw new Error('useVentas debe usarse dentro de <VentasProvider>.');
  return ctx;
}
