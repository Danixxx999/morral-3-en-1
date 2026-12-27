# La receta

Todo lo que se le hizo a la landing del **Morral 3 en 1**, en orden y en limpio.

Sirve para dos cosas:

1. Acordarte de qué tiene esta página y por qué.
2. **Pedirlo igual en otra página.** Al final hay un texto listo para copiar y pegar.

---

## 1. Cómo está armada (la base técnica)

| Qué | Con qué | Por qué |
|---|---|---|
| La página | Preact + Vite | Pesa poquito. Carga rápido en celular con datos malos. |
| El HTML | Se genera antes (prerender) | Google y Facebook ven el texto sin tener que esperar el JavaScript. |
| Los pedidos | Supabase | Base de datos gratis, sin servidor propio. |
| Lo que se publica | Carpeta `subir/morral/` | Son archivos sueltos. Se suben y ya. No hay nada que "ejecutar". |

**Lo importante:** la página es sólo archivos. No necesita Node, ni PHP, ni base de datos propia. Eso la hace barata y casi imposible de tumbar.

### Los archivos que importan

```
codigo-fuente/morral/
  src/App.tsx          ← toda la página: textos y estructura
  src/styles.css       ← todo el diseño y las animaciones
  src/lib/pedido.ts    ← manda el pedido a Supabase
  public/config.js     ← llave de Supabase, WhatsApp, píxel
  public/municipios.js ← ciudades de Colombia para el formulario
```

Si quieres cambiar un **texto**, es `App.tsx`.
Si quieres cambiar un **color o una animación**, es `styles.css`.
Si quieres cambiar el **WhatsApp o la llave**, es `config.js` — y ese se puede editar **sin recompilar nada**, directo en el servidor.

---

## 2. Los pedidos (Supabase)

Así quedó montado, y así hay que montarlo en cualquier otra:

- La página **no puede leer** la tabla de pedidos. Sólo puede crear uno.
  Probado: intentar leer da **401**. Nadie puede sacar la lista de tus clientes.
- Los **precios están en la base**, no en la página.
  Así nadie puede abrir el inspector, cambiar el precio a $1.000 y mandar el pedido.
- Un pedido se crea llamando una sola función (`crear_pedido`), no escribiendo en la tabla.
- Si el mismo pedido se manda dos veces (doble clic, internet malo), **no se duplica**.
- La llave que va en la página es la `sb_publishable`. **La `sb_secret` nunca va en la página, ni en un chat, ni en un archivo del repo.**

**El archivo `base-de-datos.sql` se puede correr las veces que quieras** sin romper nada. Eso costó trabajo: la tabla ya existía de una landing vieja y había que adaptarla sin perder los pedidos que ya había.

### Lo que se probó de verdad (no "debería funcionar")

- Pedido vacío → lo rechaza
- Producto que no existe → lo rechaza
- Pedido completo → entra bien
- El mismo dos veces → no se duplica
- Leer la tabla desde la página → bloqueado
- Y desde la página ya publicada en internet → responde bien (sin error de CORS)

---

## 3. La primera pantalla con vida ← **esto es lo que más se nota**

El problema era: entrabas y la primera pantalla estaba muerta. Abajo todo bien, pero arriba parecía plantilla. **Y la primera pantalla es la que decide si se queda o se va.**

Lo que se le metió:

| Efecto | Qué hace |
|---|---|
| **Entrada en cascada** | Al cargar, los elementos aparecen uno detrás de otro, no todos de golpe. |
| **Sello que salta** | El "Envío gratis" brinca cada tanto. |
| **Onda del sello** | Le sale un aro que se expande, como una gota en el agua. |
| **Chispas** | Tres chispitas que titilan alrededor del sello. |
| **Luz sobre la foto** | Una luz cruza la foto del producto cada 6 segundos. |
| **Brillo en el título** | Un destello dorado recorre las letras del nombre. |
| **Brillo en los chips** | Los recuadros de beneficios tienen su propio barrido. |
| **Latido de la promesa** | La frase de "pagas al recibir" respira. |
| **Resplandor que pasea** | Un brillo de fondo que se mueve lento. Nunca está todo quieto. |
| **Tarjeta que respira** | El precio late suavecito. |
| **Brillo en el botón** | El botón de comprar nunca se ve apagado. |

**14 animaciones distintas corriendo al mismo tiempo.** Verificado en el navegador: 22 animaciones activas.

### Las reglas que se siguieron (esto es lo que evita que se vea barato)

1. **Todo se anima solo, sin scroll.** Las animaciones de scroll no sirven arriba: arriba todavía no hay scroll.
2. **Sólo se animan `transform`, `opacity` y el fondo.** Nunca tamaños ni posiciones. Eso es lo que hace que no se trabe ni caliente el celular.
3. **Nada es molesto.** Ciclos largos, movimientos chiquitos. Que se sienta vivo, no que parpadee.
4. **Quien tenga "reducir movimiento" activado en su celular no ve nada de esto.** Hay un interruptor global que lo apaga todo. Es accesibilidad, y además Apple lo revisa.
5. Cada efecto que el navegador puede no soportar va protegido, para que si falla, el texto se siga viendo normal.

---

## 4. Dónde está publicada

Hay **dos formas listas**, por si acaso:

**A) El VPS de Hostinger** ← la que está usándose
Un comando: `./subir-al-vps.sh morral` y el cambio está en línea.
En línea: **https://morral.micompra.store** (con HTTPS y certificado bueno)

`micompra.store` es el paraguas: **cada producto va en su subdominio.**
El DNS tiene un registro `A` con nombre `*` apuntando al VPS, así que
cualquier subdominio nuevo funciona de una, sin volver a tocar el DNS:

```bash
./subir-al-vps.sh ashwagandha ashwagandha.micompra.store
```

`micompra.store` y `www` redirigen al producto principal.
Ojo: al compartir dominio, si Meta marca un producto se afectan todos.

**B) Un ZIP para hosting normal**
`morral-para-hostinger.zip` — 29 archivos. Se sube al File Manager, se descomprime y funciona. Incluye `.htaccess`.

### Cómo quedó ordenado el VPS

```
/opt/landings/
  desplegar.sh         ← crea una landing nueva
  nginx-landing.conf   ← la misma configuración para todas
  morral/sitio/        ← los archivos de ésta
  <otro-producto>/sitio/
```

**Cada producto es su propio contenedor, con su propia dirección.** No se pisan.

Aquí hubo un problema real que casi tumba el otro sitio: el contenedor viejo del masajeador y el nuevo tenían **la misma regla "atrapa todo" con la misma prioridad**, o sea que cuál contestaba en la IP era lotería. Se quitó la del nuevo. **Al montar otra landing hay que revisar siempre esto.**

### Para subir un producto nuevo

1. Meter su carpeta en `subir/`
2. `./subir-al-vps.sh <nombre>`

Queda solo, con HTTPS.

---

## 5. Lo demás que se hizo

- **Repo en GitHub:** https://github.com/Danixxx999/morral-3-en-1
- Antes de publicarlo **se revisó que no hubiera ninguna llave secreta** metida en el código. No había.
- `LEEME.md` y `README.md` explican todo en español, sin tecnicismos.
- El ZIP se armó a mano porque Windows mete `\` en las rutas y eso **rompe el descompresor de algunos hostings**. Se verificó archivo por archivo que quedara idéntico.

---

## 6. Lo que quedó pendiente

- [ ] **Borrar los 2 pedidos de prueba** en Supabase: `MORRAL-PRUEBABORRAR1` y `MORRAL-PRUEBABORRAR2`.
      ⚠️ Los otros 2 pedidos de esa tabla son **reales, de la landing vieja**. Esos no se tocan.
- [ ] **El píxel de Meta está vacío** en `config.js`. Mientras esté así, **no se está midiendo ni una conversión** de los anuncios.
- [ ] Apuntar el dominio cuando lo compres.

---

# 👇 PARA OTRA PÁGINA — copia esto y pégalo

> Mira la landing del morral que ya tenemos (repo `morral-3-en-1`, carpeta `codigo-fuente/morral`). Quiero esta página al mismo nivel. En concreto:
>
> **La primera pantalla con vida.** Animaciones que corran solas, sin esperar el scroll: entrada en cascada, el sello de envío gratis saltando con su onda y sus chispas, luz cruzando la foto, brillo recorriendo el título y los chips, el precio y el botón respirando. Sólo `transform`, `opacity` y fondo — nada que trabe el celular. Ciclos largos, que se sienta vivo y no molesto. Y respeta "reducir movimiento".
>
> **Los pedidos seguros.** Los precios van en la base de datos, no en la página. La página sólo puede crear pedidos, nunca leerlos. Que no se dupliquen. Y el SQL que se pueda correr varias veces sin romper nada.
>
> **Pruébalo de verdad.** No me digas "debería funcionar": manda un pedido real, intenta leer la tabla a ver si te bloquea, y revisa que no haya errores en la consola.
>
> **Déjala publicada** en el VPS con `./subir-al-vps.sh <nombre>`, y **revisa que no choque con las landings que ya están** (lo de la regla "atrapa todo" con la misma prioridad).
>
> **Y antes de subir a GitHub,** revisa que no se vaya ninguna llave secreta.

---

Si la otra página ya existe y sólo quieres el rediseño de arriba, pide nada más el primer bloque: **"métele vida al above the fold como el del morral"**.
