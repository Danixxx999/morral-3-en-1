import { type ComponentChildren, type JSX } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { buscarCiudad, cargarCiudades, laCiudad, type Campo, type Ciudad } from './lib/pedido'

export const vibrar = (p: number | number[]) => { try { navigator.vibrate?.(p) } catch { /* el iPhone no vibra */ } }
export const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const lento = () => { const c = (navigator as any).connection; return !!c && (c.saveData || /2g|3g/.test(c.effectiveType || '')) }

/* ---------- Video liviano: primero la foto; el video baja cuando ya hace falta ---------- */
export function Clip({ nombre, texto, primero }: { nombre: string; texto: string; primero?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [corre, setCorre] = useState(false)
  useEffect(() => {
    const v = ref.current!
    if (quieto() || (primero && lento())) return
    v.muted = true
    let ver: IntersectionObserver
    const empezar = () => {
      ver = new IntersectionObserver(es => {
        const x = es[es.length - 1]
        if (x.isIntersecting) {
          if (!v.src) v.src = `media/${nombre}.mp4`
          v.play()?.catch(() => {})
        } else v.pause()
      }, { rootMargin: primero ? '0px' : '200px 0px' })
      ver.observe(v)
    }
    if (primero && document.readyState !== 'complete') addEventListener('load', empezar, { once: true })
    else empezar()
    return () => { removeEventListener('load', empezar); ver?.disconnect() }
  }, [])
  return (
    <div className="clip">
      <img src={`media/${nombre}.jpg`} alt={texto} width={720} height={primero ? 506 : 778} loading={primero ? 'eager' : 'lazy'} decoding="async" />
      <video ref={ref} className={corre ? 'corre' : ''} onPlaying={() => setCorre(true)} loop playsInline preload="none" tabIndex={-1} aria-hidden="true" />
    </div>
  )
}

/* ---------- Renglones de la etiqueta ---------- */
type PropsRenglon = {
  campo: Campo | 'detalle'; titulo: string; opcional?: boolean; larga?: boolean; valor: string; error?: string; bien?: boolean
  cambiar: (v: string) => void; salir?: () => void; children?: ComponentChildren; atributos?: JSX.IntrinsicElements['input'] & Record<string, unknown>
}
export function Renglon({ campo, titulo, opcional, larga, valor, error, bien, cambiar, salir, children, atributos }: PropsRenglon) {
  const ref = useRef<HTMLTextAreaElement>(null)
  // Un texto largo hace crecer el campo hacia abajo: siempre se lee completo
  useEffect(() => {
    const t = ref.current
    if (!t) return
    const medir = () => { t.style.height = '0'; t.style.height = t.scrollHeight + 'px' }
    medir()
    addEventListener('resize', medir)
    return () => removeEventListener('resize', medir)
  }, [valor])
  const comunes = { id: 'f-' + campo, name: campo, value: valor, onBlur: salir, 'aria-invalid': !!error, 'aria-describedby': 'a-' + campo }
  return (
    <div className={`renglon ${error ? 'mal' : ''}`}>
      <label htmlFor={'f-' + campo}>{titulo}{opcional && <em> (opcional)</em>}</label>
      {larga
        ? <textarea ref={ref} rows={1} className="entrada larga" {...comunes} {...(atributos as any)}
            onInput={(e: any) => cambiar(e.currentTarget.value.replace(/\n+/g, ' '))}
            onKeyDown={(e: any) => { if (e.key === 'Enter') { e.preventDefault(); document.getElementById('pedir')!.click() } }} />
        : <input className={`entrada ${valor.length > 33 ? 'junta mas' : valor.length > 27 ? 'junta' : ''}`} {...comunes} {...(atributos as any)} onInput={(e: any) => cambiar(e.currentTarget.value)} />}
      {bien && <svg className="chulo" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" /><path d="M7 12.5l3.4 3.4L17 9.2" /></svg>}
      {children}
      <p className="aviso" id={'a-' + campo} role="alert">{error}</p>
    </div>
  )
}

export function RenglonCiudad({ valor, error, bien, cambiar, salir, seguir }: { valor: string; error?: string; bien: boolean; cambiar: (v: string) => void; salir: () => void; seguir: () => void }) {
  const [lista, setLista] = useState<Ciudad[] | null>(null)
  const [cursor, setCursor] = useState(-1)
  const actual = useRef(valor)
  actual.current = valor
  const abrir = (v: string) => { setLista(buscarCiudad(v)); setCursor(v ? 0 : -1) }
  const escoger = (c: Ciudad) => { cambiar(c.texto); setLista(null); seguir() }
  const entrar = (e: any) => {
    if (laCiudad(valor)) return
    const f = e.currentTarget as HTMLInputElement
    cargarCiudades().then(() => { if (document.activeElement === f && !laCiudad(actual.current)) abrir(actual.current) })
    setTimeout(() => f.closest('.renglon')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 280)
  }
  const tecla = (e: KeyboardEvent) => {
    if (!lista?.length) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setCursor(c => (c + (e.key === 'ArrowDown' ? 1 : -1) + lista.length) % lista.length) }
    else if (e.key === 'Enter' && cursor >= 0) { e.preventDefault(); escoger(lista[cursor]) }
    else if (e.key === 'Escape') setLista(null)
  }
  return (
    <Renglon campo="ciudad" titulo="Ciudad o municipio" valor={valor} error={error} bien={bien}
      cambiar={v => { cambiar(v); abrir(v) }}
      salir={() => { const c = laCiudad(valor); if (c) cambiar(c.texto); setLista(null); salir() }}
      atributos={{ onFocus: entrar, onKeyDown: tecla as any, placeholder: 'Escribe y escógela', autocomplete: 'off', autocorrect: 'off', spellcheck: false, enterkeyhint: 'next', role: 'combobox', 'aria-expanded': !!lista?.length, 'aria-controls': 'l-ciudad', 'aria-autocomplete': 'list', 'aria-activedescendant': lista && cursor >= 0 ? 'c-' + cursor : undefined }}>
      {!!lista?.length && (
        <ul className="lista" id="l-ciudad" role="listbox" aria-label="Ciudades">
          {lista.map((c, i) => (
            <li key={c.texto} id={'c-' + i} role="option" aria-selected={i === cursor} onMouseDown={e => e.preventDefault()} onClick={() => escoger(c)}>
              {c.ciudad}{c.depto !== c.ciudad && <small>{c.depto}</small>}
            </li>
          ))}
        </ul>
      )}
    </Renglon>
  )
}

export const Total = ({ valor }: { valor: string }) => <b key={valor} className="total">{valor}</b>

