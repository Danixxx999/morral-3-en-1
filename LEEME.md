# Mi landing: Morral 3 en 1

| Carpeta o archivo | Para qué es |
|---|---|
| `subir/morral` | La página, lista para el hosting |
| `base-de-datos.sql` | Se pega una sola vez en Supabase |
| `codigo-fuente` | Solo para cambiar el diseño. No se sube |

## 1. Verla en tu computador

1. En Visual Studio Code: Archivo > Abrir carpeta > `mis-landings`.
2. Instala la extensión **Live Server** (te la va a recomendar).
3. Clic derecho en `subir/morral/index.html` > **Open with Live Server**.

Con doble clic en el archivo no carga completa: tiene que ser con Live Server.

## 2. Activar los pedidos (una sola vez)

1. En Supabase: SQL Editor > New query.
2. Pega todo `base-de-datos.sql` y dale Run. Debe decir Success.
3. Haz un pedido de prueba y míralo en Table Editor > `pedidos`. Desde Live Server también llegan.

## 3. Subirla

Tienes dos caminos. El VPS ya está funcionando; el hosting normal es por si lo prefieres.

### A. Al VPS (es lo que está en línea ahora)

En Git Bash, parado en la carpeta `mis-landings`:

```bash
./subir-al-vps.sh morral
```

Eso sube la página y la deja en línea de una. Está en:

- **https://morral.179.236.227.115.sslip.io**

Para subir otro producto: crea su carpeta dentro de `subir/` y corre
`./subir-al-vps.sh <nombre>`. Cada producto queda en su propia dirección
`https://<nombre>.179.236.227.115.sslip.io`, sin estorbarse entre ellos.

Cuando compres el dominio, se le apunta al VPS (179.236.227.115) y se cambia
el `Host` del contenedor. Lo de ahora sigue sirviendo mientras tanto.

### B. A un hosting normal (cPanel, plan compartido)

Sube lo que hay dentro de `subir`. Queda así:

- `tudominio.com/morral/`

La carpeta trae un archivo `.htaccess` que puede salir oculto. Súbelo también.
En el VPS ese archivo no se usa: ahí manda nginx.

## 4. Lo único que cambias: `config.js`

Está dentro de `subir/morral`.

- **packs**: los precios. Si cambias uno, cámbialo también en Supabase > Table Editor > `precios`.
- **colores**: si se agota uno, bórralo de la lista.
- **whatsapp**: tu número con 57 adelante. Ya está el `573193418944`.
  Ojo: el WhatsApp es solo el soporte. El pedido queda hecho con el botón de la página y te llega
  a Supabase; el cliente no tiene que escribirte. Si te escribe, el mensaje ya trae el número del pedido.
- **pixel**: el ID de tu pixel de Meta.

## Lo que la página le repite al cliente

Todo el contraentrega está recalcado para que nadie dude de cómo paga:

- Cinta corriendo arriba: envío gratis, contraentrega, pagas en tu casa, hoy no pagas nada, a toda Colombia.
- Sello dorado de envío gratis sobre la foto, y una promesa bajo el título.
- En la etiqueta del pedido dice "Pagas en la puerta", y debajo del botón que hoy no paga nada.
- La barra de abajo lleva siempre el "Pagas en tu casa".
- Dos preguntas al final: cuándo y cómo paga, y qué pasa si al verlo no lo quiere.
- Cuando el pedido queda hecho, la página le dice cuánta plata tener en efectivo.

## Cómo está montado el VPS

En `179.236.227.115`, un VPS de Hostinger con Ubuntu. Todo vive en `/opt/landings`:

```
/opt/landings/
  nginx-landing.conf     la misma config para todas las landings
  desplegar.sh           crea el contenedor de una landing
  morral/sitio/          los archivos de esta página
```

Cada landing es un contenedor aparte (`landing-morral`) y tiene su propia dirección.
El certificado HTTPS lo saca solo. Si tocas los archivos de `sitio/`, el cambio se ve
de una: no hay que reiniciar nada.

Ahí ya estaba el `masajeador-n7`, que sigue en `srv2310277.hstgr.cloud` y en la IP
pelada. No se tocó.

La llave para entrar es `~/.ssh/hostinger_n7`. Se llama `deploy-masajeador-n7` en el
panel de Hostinger, pero es la llave **del servidor**, no de un producto: sirve para
todas las landings.

## Seguridad

La llave `sb_publishable` puede estar en la página: solo sirve para crear pedidos.
La que empieza por `sb_secret` nunca va en una página, en un chat ni en estos archivos.

## Cambiar el diseño (opcional)

Con Node instalado, en la terminal: `cd codigo-fuente/morral`, `npm install` y `npm run build`.
Lo nuevo queda en `dist`: cópialo encima de `subir/morral` (sin borrar el `.htaccess`).
