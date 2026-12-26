# Morral 3 en 1 — landing de contraentrega

Página de ventas del **Kit 3 en 1**: morral, bolso y cartuchera a juego, en 4 colores.
Pago contraentrega en toda Colombia: el cliente pide en la página y paga en efectivo
cuando el mensajero le entrega el paquete en la casa.

Los pedidos llegan solos a Supabase. El cliente no tiene que escribir por WhatsApp.

## Qué hay en cada carpeta

| Carpeta o archivo | Para qué es |
|---|---|
| `subir/morral` | La página lista para el hosting. Es lo que se sube |
| `base-de-datos.sql` | Se pega una sola vez en Supabase y deja los pedidos funcionando |
| `codigo-fuente/morral` | El código, solo para cambiar el diseño. No se sube |
| `LEEME.md` | Las instrucciones completas, paso a paso |
| `RECETA.md` | Todo lo que tiene esta página y cómo pedirlo igual en otra |

## Lo único que se cambia: `subir/morral/config.js`

Precios, colores disponibles, número de WhatsApp y el pixel de Meta.
Si cambias un precio, cámbialo también en Supabase (`Table Editor > precios`):
el precio real lo pone la base de datos, no la página.

## Cómo está hecha

Preact + Vite, pre-renderizada: el HTML llega ya armado, así que la primera pantalla
se ve de una aunque el celular esté lento. Sin librerías de animación — todo es CSS.
Las letras y los videos van con la página, no se le piden a otro servidor.

Los pedidos entran por una sola función de Postgres (`crear_pedido`). Con la llave
pública **no se pueden leer, cambiar ni borrar** pedidos, solo crear uno; el precio
lo valida la base, y hay un tope de 5 pedidos por celular al día.

## Cambiar el diseño

```bash
cd codigo-fuente/morral
npm install
npm run build
```

Lo nuevo queda en `dist`. Se copia encima de `subir/morral`, sin borrar el `.htaccess`.

## Licencias

Lista de municipios: DIVIPOLA, DANE (CC BY-SA 4.0). Ver `subir/morral/licencias.txt`.
