# Pruebas de los endpoints (Devotion)

Usan **solo endpoints HTTP** del backend. No necesitan acceso a la base de datos ni instalar nada extra
(usan `axios`, que el proyecto ya tiene).

## Datos que deben existir en la base (los carga el equipo)
- Estados de ítem: 1 Disponible, 2 Reservado, 3 En Tránsito, 4 Vendido, 5 Bloqueado, 6 Baja
- Roles: 1 Encargado de Almacén, 2 Vendedor, 3 Manager, 4 Jefe de recursos humanos, 5 Auditor general, 6 Analista Power BI
- Monedas: 1 USD, 2 BOB, 3 CNY
- Sedes: 1 Zofri (almacén), 2 La Comercio (tienda), 3 Equipetrol (tienda)
- Un trabajador de apellido Rodriguez con rol de recursos humanos

Lo demás (usuarios de prueba, productos, compra, traslado, venta, reclamos) lo crean las pruebas por endpoint.

## Cómo correrlas
1. En `DevotionFrontend/.env` pon `BASE_URL` (la URL de ngrok o `http://localhost:8080`). Con el backend corriendo.
2. `npm install` y  (solo la primera vez) y luego `npm test`.

## Qué cubren
Los 84 endpoints del documento Devotion_Endpoints, en el orden real del negocio:
datos base → usuarios → catálogo → compra → recepción en Zofri → reclamos → traslado a La Comercio → precios →
recepción en tienda → clientes, reservas y venta → errores 400/401/404. El último test falla si algún endpoint quedó sin usar.

Los datos de prueba llevan un sufijo distinto en cada corrida, así que se pueden repetir. Quedan en la base
(no hay endpoints para borrar).
