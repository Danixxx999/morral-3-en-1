import { type ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { Clip, Renglon, RenglonCiudad, Total, quieto, vibrar } from './comun'
import { Cremallera } from './Cremallera'
import {
  CAMPOS, CONFIG, VACIO, cargarCiudades, celularBonito, digitos, enlaceAyuda, enlaceWhatsapp, enviarPedido, Rechazo, conectada, evento, iniciarPixel,
  laCiudad, limpio, pesos, revisar, unidades, type Campo, type Datos, type Orden
} from './lib/pedido'

export type Guardado = { datos?: Partial<Datos>; pack?: number; colores?: (string | undefined)[] }
type Modo = 'hoja' | 'whatsapp' | 'prueba'

const base = CONFIG.packs[0].precio
const COLORES = CONFIG.colores
const INICIO = [COLORES[0], COLORES[1] || COLORES[0]]
const TONO: Record<string, string> = { Negro: '#1b1b1f', Rojo: '#8f2329', Azul: '#1f458f', Gris: '#8b8e93' }

/* ---------- Las 3 piezas, en el color escogido ---------- */
const MEDIDA = { morral: [310, 452], bolso: [280, 286], cartuchera: [290, 96] } as const
export const Pieza = ({ pieza, color, pronto }: { pieza: keyof typeof MEDIDA; color: string; pronto?: boolean }) =>
  <img key={color} className={pieza} src={`media/${pieza}-${color.toLowerCase()}.webp`} alt="" width={MEDIDA[pieza][0]} height={MEDIDA[pieza][1]} loading={pronto ? 'eager' : 'lazy'} decoding="async" />
const Kit = ({ color, pronto }: { color: string; pronto?: boolean }) => (
  <span className="kit"><span className="sombra" /><Pieza pieza="morral" color={color} pronto={pronto} /><Pieza pieza="bolso" color={color} pronto={pronto} /><Pieza pieza="cartuchera" color={color} pronto={pronto} /></span>
)

/* ---------- Los 2 precios: el kit se sale de la tarjeta y se despliega al escogerlo ---------- */
function Precios({ pack, colores, elegir }: { pack: number; colores: string[]; elegir: (i: number) => void }) {
  return (
    <fieldset className="packs" style={{ '--x': pack } as any}>
      <legend>¿Cuántos kits quieres?</legend>
      <span className="fondo" aria-hidden="true" />
      {CONFIG.packs.map((p, i) => {
        const ahorro = base * p.cantidad - p.precio
        return (
          <label key={i} className={`pack ${pack === i ? 'activo' : ''}`}>
            <input type="radio" name="pack" value={i} checked={pack === i} onChange={() => elegir(i)} />
            <span className={`cosas n${p.cantidad}`} aria-hidden="true"><span className="salto"><span className="flota">
              {colores.slice(0, p.cantidad).map((c, n) => <Kit key={n} color={c} pronto />)}
            </span></span></span>
            <span className="lleva">{unidades(p.cantidad)} <em>{p.cantidad * 3} piezas</em></span>
            <b data-precio={i}>{pesos(p.precio)}</b>
            <small className={ahorro > 0 ? 'ahorra' : ''}>{ahorro > 0 ? <>Ahorras <span data-ahorro={i}>{pesos(ahorro)}</span></> : 'Envío gratis'}</small>
          </label>
        )
      })}
    </fieldset>
  )
}

const Color = ({ n, varios, color, elegir }: { n: number; varios: boolean; color: string; elegir: (c: string) => void }) => (
  <fieldset className="color">
    <legend>{varios ? `Color del kit ${n + 1}:` : 'Color:'} <b>{color}</b></legend>
    <div>
      {COLORES.map(c => (
        <label key={c} className={c === color ? 'este' : ''}>
          <input type="radio" name={`color-${n}`} value={c} checked={c === color} onChange={() => elegir(c)} />
          <i style={{ background: TONO[c] }} /><span>{c}</span>
        </label>
      ))}
    </div>
  </fieldset>
)

/* ---------- La cinta de arriba: lo primero que ve, corriendo sola ---------- */
const PROMESAS = ['Envío gratis', 'Contraentrega', 'Pagas en tu casa', 'Hoy no pagas nada', 'A toda Colombia']
const Tira = () => (
  <div className="tira">
    <p className="solo-lectores">{PROMESAS.join('. ')}.</p>
    <div className="rueda" aria-hidden="true">
      {[0, 1].map(v => <span key={v} className="vuelta">{PROMESAS.map(t => <b key={t}>{t}</b>)}</span>)}
    </div>
  </div>
)

const Tarjeta = ({ color, titulo, children }: { color: string; titulo: string; children: ComponentChildren }) =>
  <article className={'tarjeta ' + color} data-wao="3d"><h3>{titulo}</h3><div className="marco">{children}</div></article>

export default function App({ guardado }: { guardado?: Guardado }) {
  const [pack, setPack] = useState(0)
  const [colores, setColores] = useState(INICIO)
  const [datos, setDatos] = useState<Datos>(VACIO)
  const [errores, setErrores] = useState<Partial<Record<Campo, string>>>({})
  const [aceptada, setAceptada] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [fallo, setFallo] = useState('')
  const [respaldo, setRespaldo] = useState<Orden | null>(null)
  const [listo, setListo] = useState<{ orden: Orden; modo: Modo } | null>(null)
  const [otroBoton, setOtroBoton] = useState(true)
  const [, refrescar] = useState(0)
  const empezo = useRef(false)
  const ultimos = useRef(datos)
  const numero = useRef('')

  const p = CONFIG.packs[pack]
  const total = pesos(p.precio)
  const mios = colores.slice(0, p.cantidad)
  const enPalabras = mios.length > 1 ? (mios[0] === mios[1] ? `los dos en ${mios[0].toLowerCase()}` : `${mios[0].toLowerCase()} y ${mios[1].toLowerCase()}`) : mios[0].toLowerCase()
  const faltan = CAMPOS.filter(c => revisar(c, datos, aceptada))

  useEffect(() => {
    if (guardado?.pack) setPack(guardado.pack)
    if (guardado?.colores) setColores(INICIO.map((c, i) => guardado.colores![i] && COLORES.includes(guardado.colores![i]!) ? guardado.colores![i]! : c))
    if (guardado?.datos && Object.keys(guardado.datos).length) setDatos(ultimos.current = { ...VACIO, ...guardado.datos })
    // Lo que no hace falta para pedir espera a que la página ya esté abierta
    const despues = () => setTimeout(() => {
      iniciarPixel(); evento('ViewContent', CONFIG.packs[0])
      cargarCiudades().then(() => refrescar(1))
      // Los demás colores quedan listos para que el cambio sea instantáneo
      COLORES.forEach(c => ['morral', 'bolso', 'cartuchera'].forEach(x => { new Image().src = `media/${x}-${c.toLowerCase()}.webp` }))
    }, 200)
    document.readyState === 'complete' ? despues() : addEventListener('load', despues, { once: true })

    // Lo que está más abajo entra con movimiento al deslizar. Sin este código, igual se ve todo.
    if (quieto()) return
    const piezas = [...document.querySelectorAll<HTMLElement>('[data-wao]')].filter(x => x.getBoundingClientRect().top > innerHeight * 0.9)
    piezas.forEach(x => x.classList.add('espera'))
    const ver = new IntersectionObserver(es => es.forEach(x => {
      if (x.isIntersecting || x.boundingClientRect.top < 0) { x.target.classList.remove('espera'); ver.unobserve(x.target) }
    }), { rootMargin: '0px 0px -9% 0px' })
    piezas.forEach(x => ver.observe(x))
    return () => ver.disconnect()
  }, [])
  useEffect(() => { (window as any).claude?.hot?.snapshot?.(() => ({ datos, pack, colores })) }, [datos, pack, colores])
  useEffect(() => {
    // La barra solo sale cuando los precios, el formulario y el botón final están fuera de la vista
    const vistos = new Set<Element>()
    const ver = new IntersectionObserver(es => {
      es.forEach(x => x.isIntersecting ? vistos.add(x.target) : vistos.delete(x.target))
      setOtroBoton(vistos.size > 0)
    })
    document.querySelectorAll('.compra,.final').forEach(x => ver.observe(x))
    return () => ver.disconnect()
  }, [listo])

  const cambiar = (campo: keyof Datos) => (v: string) => {
    if (!empezo.current) { empezo.current = true; evento('InitiateCheckout', p) }
    ultimos.current = { ...ultimos.current, [campo]: v }
    setDatos(ultimos.current)
    setErrores(e => ({ ...e, [campo]: '' }))
  }
  const salir = (campo: Campo) => () => { const d = ultimos.current; if (d[campo].trim()) setErrores(e => ({ ...e, [campo]: revisar(campo, d, aceptada) })) }
  const elegir = (i: number) => { if (i !== pack) { setPack(i); vibrar(12) } }
  const pintarKit = (n: number) => (c: string) => { setColores(x => x.map((v, i) => i === n ? c : v)); vibrar(12) }
  const ir = (campo?: string) => {
    if (!campo) return document.getElementById('etiqueta')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    const f = document.getElementById('f-' + campo)!
    f.focus({ preventScroll: true })
    f.closest('.renglon')!.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }
  const pedirAhora = () => listo ? document.getElementById('listo')?.scrollIntoView({ block: 'center', behavior: 'smooth' }) : ir(faltan[0])

  const enviar = async (e: Event) => {
    e.preventDefault()
    if (enviando) return
    const d = ultimos.current
    const malos = CAMPOS.map(c => [c, revisar(c, d, aceptada)] as const).filter(x => x[1])
    setErrores(Object.fromEntries(malos))
    if (malos.length) {
      if (malos.some(x => x[0] === 'direccion')) setAceptada(limpio(d.direccion))
      return ir(malos[0][0])
    }
    const c = laCiudad(d.ciudad)
    numero.current = numero.current || 'MORRAL-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase()
    const orden: Orden = { id: numero.current, producto: 'Morral 3 en 1', colores: mios.length > 1 ? mios.map((x, i) => `Kit ${i + 1} ${x}`).join(', ') : mios[0], cantidad: p.cantidad, total: p.precio, nombre: limpio(d.nombre), celular: digitos(d.celular), direccion: limpio(d.direccion), detalle: limpio(d.detalle), ciudad: c ? c.ciudad : limpio(d.ciudad), departamento: c ? c.depto : '' }
    setFallo('')
    let modo: Modo = 'prueba'
    if (conectada()) {
      setEnviando(true)
      try { await enviarPedido(orden) } catch (e) {
        setEnviando(false)
        setRespaldo(orden)
        return setFallo(e instanceof Rechazo && e.message === 'limite' ? 'Ya tenemos varios pedidos de hoy con ese celular. Te contactamos para confirmarlos.' : 'No se pudo enviar. Revisa tu internet y dale otra vez; tus datos siguen aquí.')
      }
      setEnviando(false)
      evento('Purchase', p, { eventID: orden.id })
      numero.current = ''
      modo = 'hoja'
    } else if (CONFIG.whatsapp) {
      evento('Lead', p, { eventID: orden.id })
      modo = 'whatsapp'
      setTimeout(() => { location.href = enlaceWhatsapp(orden) }, 900)
    }
    setListo({ orden, modo })
    vibrar([30, 40, 60])
    setTimeout(() => {
      const s = document.getElementById('listo')
      s?.scrollIntoView({ block: 'center' }); s?.focus({ preventScroll: true })
    }, 60)
    if (modo !== 'whatsapp' && !quieto()) import('canvas-confetti').then(m => m.default({ particleCount: 70, spread: 100, startVelocity: 34, ticks: 110, origin: { y: 0.15 }, colors: ['#17171c', '#ffffff', '#c81e2b', '#1f458f'] })).catch(() => {})
  }

  const o = listo?.orden
  const nombre = o?.nombre.split(' ')[0]
  return (
    <>
      <Tira />

      <main className="compra">
        <div className="foto">
          <Clip nombre="hero" texto="Kit 3 en 1 negro sobre un banco de madera: morral, bolso y cartuchera" primero />
          {/* La luz cruza la foto cada tanto: la primera pantalla nunca se queda quieta */}
          <span className="luz" aria-hidden="true" />
          <span className="gratis" aria-hidden="true">
            <b className="chispa c1" /><b className="chispa c2" /><b className="chispa c3" />
            <i>Envío</i><em>gratis</em>
          </span>
        </div>

        <div className="panel">
          <header className="nombre">
            <h1>Kit 3 en 1</h1>
            <p>Morral, bolso y cartuchera a juego</p>
            <p className="promesa">Lo pides hoy y lo pagas <em>en tu casa</em>, cuando ya lo tengas en la mano.</p>
            <ul><li>Envío gratis</li><li>Contraentrega</li><li>Hoy no pagas nada</li></ul>
          </header>

          {!listo && (
            <form id="pedido" noValidate onSubmit={enviar}>
              <Precios pack={pack} colores={colores} elegir={elegir} />
              <div className="colores">
                {mios.map((c, n) => <Color key={n} n={n} varios={mios.length > 1} color={c} elegir={pintarKit(n)} />)}
              </div>

              <section className="etiqueta" id="etiqueta" aria-label="Etiqueta del pedido">
                <header>
                  <span className="ojal" aria-hidden="true" />
                  <h2>¿A dónde te lo mandamos?</h2>
                  {faltan.length
                    ? <span className="puntadas" aria-hidden="true">{CAMPOS.map((c, i) => <i key={c} className={i < 4 - faltan.length ? 'cosida' : ''} />)}</span>
                    : <span className="sello">Listo para salir</span>}
                </header>
                <Renglon campo="nombre" titulo="Nombre y apellido" valor={datos.nombre} error={errores.nombre} bien={!faltan.includes('nombre')} cambiar={cambiar('nombre')} salir={salir('nombre')} atributos={{ autocomplete: 'name', autocapitalize: 'words', enterkeyhint: 'next', placeholder: 'Como sale en tu cédula' }} />
                <Renglon campo="celular" titulo="Celular" valor={datos.celular} error={errores.celular} bien={!faltan.includes('celular')} cambiar={cambiar('celular')} salir={salir('celular')} atributos={{ type: 'tel', inputmode: 'tel', autocomplete: 'tel-national', enterkeyhint: 'next', placeholder: '300 000 0000' }} />
                <RenglonCiudad valor={datos.ciudad} error={errores.ciudad} bien={!faltan.includes('ciudad')} cambiar={cambiar('ciudad')} salir={salir('ciudad')} seguir={() => document.getElementById('f-direccion')?.focus()} />
                <Renglon larga campo="direccion" titulo="Dirección" valor={datos.direccion} error={errores.direccion} bien={!faltan.includes('direccion')} cambiar={cambiar('direccion')} salir={salir('direccion')} atributos={{ autocomplete: 'street-address', enterkeyhint: 'next', placeholder: 'Calle 45 # 12-30' }} />
                <Renglon larga campo="detalle" titulo="Barrio, apto o conjunto" opcional valor={datos.detalle} cambiar={cambiar('detalle')} atributos={{ autocomplete: 'off', enterkeyhint: 'done', placeholder: 'Barrio La Paz, apto 301' }} />
                <footer>
                  <span>Va adentro<b>{unidades(p.cantidad)}, {enPalabras}</b></span>
                  <span>Pagas en la puerta<Total valor={total} /></span>
                </footer>
              </section>

              <button type="submit" id="pedir" className="pedir" disabled={enviando}>{enviando ? 'Enviando tu pedido…' : `Pedir ${unidades(p.cantidad)} por ${total}`}</button>
              {fallo && <p className="aviso centro" role="alert">{fallo}</p>}
              {fallo && respaldo && CONFIG.whatsapp && <a className="respaldo" href={enlaceWhatsapp(respaldo)} target="_blank" rel="noopener">Pedir por WhatsApp</a>}
              <p className="nota"><b>Hoy no pagas nada.</b> Pagas en efectivo cuando el mensajero te entregue el paquete en tu casa. Al pedir autorizas que usemos tus datos para entregarte este pedido.</p>
              {CONFIG.whatsapp && <p className="ayuda">¿Algún problema? <a href={enlaceAyuda()} target="_blank" rel="noopener">escríbenos por WhatsApp</a></p>}
            </form>
          )}

          {o && listo && (
            <section id="listo" className="listo" tabIndex={-1}>
              <img src="media/mesa.jpg" alt="" width={650} height={500} />
              <h2>{{ hoja: `¡Listo, ${nombre}! Ya tenemos tu pedido`, whatsapp: `${nombre}, falta un toque`, prueba: 'Vista de prueba: todo funciona' }[listo.modo]}</h2>
              <p className="efectivo"><span>Ten listos en efectivo</span><b>{pesos(o.total)}</b><i>Eso es todo: el envío es gratis</i></p>
              <p>{{
                hoja: `Esa plata se la das al mensajero cuando te entregue el paquete, en tu casa. Si te escribimos o llamamos al ${celularBonito(o.celular)}, contéstanos para despacharlo.`,
                whatsapp: 'Envía el mensaje que te abrimos en WhatsApp. Con eso queda hecho tu pedido y lo pagas cuando te llegue.',
                prueba: 'Esta es la vista previa, así que este pedido no se envió. En la página que subes a tu hosting sí llegan a tu base de datos.'
              }[listo.modo]}</p>
              <p>{unidades(o.cantidad)}, {enPalabras}, para {[o.direccion, o.detalle, o.ciudad].filter(Boolean).join(', ')}.</p>
              {CONFIG.whatsapp && (listo.modo === 'hoja'
                ? <p className="ayuda clara">¿Algún problema con tu pedido? <a href={enlaceAyuda(o)} target="_blank" rel="noopener">escríbenos por WhatsApp</a></p>
                : <a href={enlaceWhatsapp(o)} target="_blank" rel="noopener">Abrir WhatsApp</a>)}
              {listo.modo !== 'hoja' && <button type="button" onClick={() => { setListo(null); setTimeout(() => ir(), 60) }}>Corregir mis datos</button>}
            </section>
          )}
        </div>
      </main>

      <Cremallera color={mios[0]} />

      <section className="pila" aria-label="Así se usa">
        <Tarjeta color="noche" titulo="Todo organizado"><Clip nombre="orden" texto="Una mano guarda un cable en la cartuchera, junto al morral y el bolso rojos" /></Tarjeta>
        <Tarjeta color="blanca" titulo="Y todo a juego"><Clip nombre="juego" texto="El morral negro, y al lado aparecen el bolso y la cartuchera del mismo color" /></Tarjeta>
      </section>

      <section className="final">
        <div className={`podio k${mios.length}`} data-wao="podio" aria-hidden="true">{mios.map((c, n) => <Kit key={n} color={c} />)}</div>
        <div>
          <h2>Así sale el tuyo</h2>
          <p className="tuyo">{unidades(p.cantidad)}, {enPalabras}, por {total}.</p>
          <button type="button" className="pedir" onClick={pedirAhora}>{listo ? 'Ver mi pedido' : 'Pedir el mío'}</button>
          <dl>
            <div data-wao="sube"><dt>¿Qué me llega?</dt><dd>Un morral, un bolso y una cartuchera del mismo color. Con 2 kits te llegan 6 piezas, y cada kit puede ser de un color distinto.</dd></div>
            <div data-wao="sube"><dt>¿Cuándo y cómo pago?</dt><dd>En tu casa, en efectivo, cuando el mensajero te entregue el paquete. Hoy no pagas nada y aquí no te pedimos tarjeta, ni adelanto, ni datos del banco.</dd></div>
            <div data-wao="sube"><dt>¿Y si al verlo no lo quiero?</dt><dd>No lo recibes y no pagas nada. El mensajero se lo lleva de vuelta y a ti no te cuesta ni el envío.</dd></div>
            <div data-wao="sube"><dt>¿Me cobran el envío?</dt><dd>No, el envío es gratis a toda Colombia. El precio que ves es lo que pagas en la puerta.</dd></div>
          </dl>
          <p className="credito">Lista de municipios: DIVIPOLA, DANE (CC BY-SA 4.0).</p>
        </div>
      </section>

      <div className={`fija ${otroBoton || listo ? 'fuera' : ''}`}>
        <p>
          <span className="cod">Pagas en tu casa</span>
          {faltan.length === 4 ? 'Envío gratis' : faltan.length ? `Te falta${faltan.length > 1 ? 'n' : ''} ${faltan.length} dato${faltan.length > 1 ? 's' : ''}` : 'Todo listo'}
          <Total valor={total} />
        </p>
        <button className="pedir plano" type="button" onClick={() => faltan.length ? pedirAhora() : ir()}>{faltan.length && faltan.length < 4 ? 'Terminar pedido' : 'Pedir ahora'}</button>
      </div>
    </>
  )
}
