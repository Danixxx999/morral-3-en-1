export type Pack = { cantidad: number; precio: number }
export type Datos = { nombre: string; celular: string; ciudad: string; direccion: string; detalle: string }
export type Campo = 'nombre' | 'celular' | 'ciudad' | 'direccion'
export type Ciudad = { ciudad: string; depto: string; texto: string; clave: string; todo: string; rango: number }
export type Orden = { id: string; producto: string; colores: string; cantidad: number; total: number; nombre: string; celular: string; direccion: string; detalle: string; ciudad: string; departamento: string }

export const CONFIG: { packs: Pack[]; colores: string[]; whatsapp: string; hoja: string; pixel: string; supabase?: { url: string; llave: string } } = (globalThis as any).CONFIG
export const CAMPOS: Campo[] = ['nombre', 'celular', 'ciudad', 'direccion']
export const VACIO: Datos = { nombre: '', celular: '', ciudad: '', direccion: '', detalle: '' }

export const pesos = (n: number) => '$' + String(n).replace(/\B(?=(\d{3})+$)/g, '.')
export const limpio = (s: string) => s.replace(/\s+/g, ' ').trim()
export const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
export const unidades = (n: number) => n + (n === 1 ? ' kit' : ' kits')
export const digitos = (s: string) => { const d = s.replace(/\D/g, ''); return d.length === 12 && d.startsWith('57') ? d.slice(2) : d }
export const celularBonito = (d: string) => d.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3')

/* ---------- Ciudades (DIVIPOLA, DANE) ---------- */
declare const MUNICIPIOS: Record<string, string[]>
const PRINCIPALES = ['Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Cartagena', 'Bucaramanga', 'Cúcuta', 'Pereira', 'Santa Marta', 'Ibagué', 'Soacha', 'Villavicencio', 'Manizales', 'Neiva', 'Pasto', 'Montería', 'Armenia', 'Valledupar', 'Popayán', 'Sincelejo', 'Tunja', 'Bello', 'Soledad', 'Itagüí', 'Envigado', 'Palmira']
const CORTOS: Record<string, string> = { 'Cartagena de Indias': 'Cartagena', 'Santiago de Cali': 'Cali', 'San José de Cúcuta': 'Cúcuta' }
const DEPTO: Record<string, string> = { Cartagena: 'Bolívar', Armenia: 'Quindío', Soledad: 'Atlántico' }
let guardadas: Ciudad[] = []
let cargando: Promise<boolean> | null = null
/** La lista de municipios se baja sola cuando la página ya abrió. Si el internet falla, el cliente igual puede pedir. */
export const cargarCiudades = () => cargando ||= new Promise<boolean>(ok => {
  const s = document.createElement('script')
  s.src = './municipios.js'
  s.onload = () => ok(true)
  s.onerror = () => { cargando = null; ok(false) }
  document.head.append(s)
})
export const hayLista = () => ciudades().length > 0
const ciudades = () => {
  if (guardadas.length || typeof MUNICIPIOS === 'undefined') return guardadas
  return guardadas = Object.entries(MUNICIPIOS).flatMap(([depto, lista]) => lista.map(n => {
    const ciudad = CORTOS[n] || n, puesto = PRINCIPALES.indexOf(ciudad)
    return {
      ciudad, depto, texto: ciudad === depto ? ciudad : ciudad + ', ' + depto,
      clave: plano(ciudad), todo: plano(ciudad + ' ' + depto),
      rango: puesto >= 0 && (!DEPTO[ciudad] || DEPTO[ciudad] === depto) ? puesto : 99
    }
  }))
}
const sinDC = (q: string) => plano(q).replace(/ (d c|dc)$/, '')
export const buscarCiudad = (texto: string) => {
  const q = sinDC(texto)
  if (!q) return ciudades().filter(c => c.rango < 6).sort((a, b) => a.rango - b.rango)
  const nota = (c: Ciudad) => c.clave === q ? 0 : c.clave.startsWith(q) ? 1 : (' ' + c.clave).includes(' ' + q) ? 2 : c.todo.startsWith(q) ? 3 : (' ' + c.todo).includes(' ' + q) ? 4 : 9
  return ciudades().map(c => [nota(c), c] as const).filter(x => x[0] < 9)
    .sort((a, b) => a[0] - b[0] || a[1].rango - b[1].rango || a[1].texto.localeCompare(b[1].texto, 'es')).slice(0, 7).map(x => x[1])
}
export const laCiudad = (texto: string) => {
  const q = plano(texto)
  if (!q) return null
  const justa = ciudades().find(c => plano(c.texto) === q)
  if (justa) return justa
  const mismas = ciudades().filter(c => c.clave === sinDC(texto))
  return mismas.length === 1 ? mismas[0] : null
}

/* ---------- Revisión de los datos: '' quiere decir que está bien ---------- */
const RURAL = /\b(vereda|vda|finca|corregimiento|km|kilometro|via|lote|hacienda|parcela|sector|caserio)\b/
export const revisar = (campo: Campo, d: Datos, aceptada = ''): string => {
  if (campo === 'nombre') {
    const v = limpio(d.nombre)
    return !v ? 'Escribe tu nombre.' : v.split(' ').filter(p => p.length > 1).length < 2 ? 'Falta el apellido.' : ''
  }
  if (campo === 'celular') {
    const c = digitos(d.celular)
    return !c ? 'Escribe tu celular.' : c.length !== 10 ? `Un celular tiene 10 números y aquí hay ${c.length}.` : c[0] !== '3' ? 'El celular empieza por 3.' : ''
  }
  if (campo === 'ciudad' && !hayLista()) return plano(d.ciudad).length > 2 ? '' : 'Escribe tu ciudad.'
  if (campo === 'ciudad') return laCiudad(d.ciudad) ? '' : d.ciudad.trim() ? 'Escoge tu ciudad de la lista.' : 'Escribe tu ciudad.'
  const v = limpio(d.direccion)
  if (!v) return 'Escribe tu dirección.'
  if (v === aceptada) return ''
  const numeros = (v.match(/\d+/g) || []).length
  if (RURAL.test(plano(v)) ? v.length >= 8 : numeros >= 2) return ''
  return 'Parece que falta el número de la casa. Ejemplo: Calle 45 # 12-30. Si así está bien, dale otra vez al botón.'
}

/* ---------- Pixel de Meta ---------- */
export const iniciarPixel = () => {
  const w = window as any
  if (!CONFIG.pixel || w.fbq) return
  const n: any = w.fbq = (...a: any[]) => n.callMethod ? n.callMethod(...a) : n.queue.push(a)
  w._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = []
  const s = document.createElement('script')
  s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js'
  document.head.append(s)
  w.fbq('init', CONFIG.pixel); w.fbq('track', 'PageView')
}
export const evento = (nombre: string, p: Pack, extra?: object) =>
  (window as any).fbq?.('track', nombre, { value: p.precio, currency: 'COP', content_name: 'Morral 3 en 1', content_ids: ['MORRAL'], content_type: 'product', num_items: p.cantidad }, extra)

/* ---------- Envío ---------- */
export const enlaceWhatsapp = (o: Orden) => `https://wa.me/${CONFIG.whatsapp}?text=` + encodeURIComponent(
  `Hola, quiero ${unidades(o.cantidad)} del morral 3 en 1 por ${pesos(o.total)}, pago al recibir.\n\nPedido: ${o.id}\nColor: ${o.colores}\nNombre: ${o.nombre}\nCelular: ${o.celular}\nDirección: ${o.direccion}${o.detalle ? '\nDetalle: ' + o.detalle : ''}\nCiudad: ${[o.ciudad, o.departamento].filter(Boolean).join(', ')}`)
/** WhatsApp como soporte: el cliente no tiene que escribir para pedir, solo si algo se le complica.
 *  Si ya hizo el pedido, el mensaje sale con el número para no preguntárselo. */
export const enlaceAyuda = (o?: Orden) => `https://wa.me/${CONFIG.whatsapp}?text=` + encodeURIComponent(
  o ? `Hola, necesito ayuda con mi pedido ${o.id}.` : 'Hola, tengo una pregunta sobre el morral 3 en 1.')
/** ¿Los pedidos ya tienen a dónde llegar sin salir de la página? */
export const conectada = () => !!(CONFIG.supabase?.url && CONFIG.supabase.llave) || !!CONFIG.hoja
export class Rechazo extends Error {}

const intentar = async (o: Orden) => {
  const corta = new AbortController(), reloj = setTimeout(() => corta.abort(), 12000)
  try {
    const b = CONFIG.supabase
    // La llave pública solo puede crear pedidos: no lee, no cambia y no borra nada
    const r = b?.url && b.llave
      ? await fetch(b.url.replace(/\/$/, '') + '/rest/v1/rpc/crear_pedido', { method: 'POST', headers: { apikey: b.llave, 'Content-Type': 'application/json' }, body: JSON.stringify({ p: o }), signal: corta.signal })
      : await fetch(CONFIG.hoja, { method: 'POST', body: JSON.stringify(o), signal: corta.signal })
    if (!r.ok) throw new Error('Respuesta ' + r.status)
    const d = await r.json()
    if (!d.ok) throw new Rechazo(d.motivo || '')
  } finally { clearTimeout(reloj) }
}
/** Si se cae la señal, prueba otra vez solo. El número del pedido evita que quede doble. */
export const enviarPedido = async (o: Orden) => {
  try { await intentar(o) } catch (e) {
    if (e instanceof Rechazo) throw e
    await new Promise(f => setTimeout(f, 1200))
    await intentar(o)
  }
}
