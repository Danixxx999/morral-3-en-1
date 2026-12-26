import { useEffect, useRef, useState } from 'preact/hooks'
import { Pieza } from './App'
import { quieto } from './comun'

/* La cremallera se abre con el dedo: el avance del deslizar mueve el cierre y separa las dos telas.
   Sin código o con "reducir movimiento" se ve abierta, con las 3 piezas a la vista. */
export function Cremallera({ color }: { color: string }) {
  const caja = useRef<HTMLElement>(null)
  const [viva, setViva] = useState(false)
  const [abierta, setAbierta] = useState(true)

  useEffect(() => { if (!quieto() && innerHeight >= 520) { setViva(true); setAbierta(false) } }, [])
  useEffect(() => {
    if (!viva) return
    const s = caja.current!, $ = (c: string) => s.querySelector(c) as SVGGraphicsElement & HTMLElement
    const arriba = $('.t1'), abajo = $('.t2'), hilo1 = $('.h1'), hilo2 = $('.h2'), cinta1 = $('.c1'), cinta2 = $('.c2'), d1 = $('.d1'), d2 = $('.d2'), cierre = $('.cierre-metal'), jala = $('.jala'), letrero = $('.pregunta'), guia = $('.guia'), escena = $('.escena'), svg = $('svg')
    let W = 0, H = 0, pedido = 0, cerca = false, antes = 0, reposo = 0, abierto = false
    const medir = () => { W = escena.clientWidth; H = escena.clientHeight; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); pintar() }
    const pintar = () => {
      pedido = 0
      const total = s.offsetHeight - H, p = Math.min(1, Math.max(0, -s.getBoundingClientRect().top / total))
      const e = Math.min(1, p / 0.6), fuera = Math.max(0, Math.min(1, (p - 0.4) / 0.24)), cy = H * 0.56
      const sx = -44 + e * (W + 130), g = Math.max(0, sx) * 0.55, y = fuera * fuera * H * 0.68
      const borde = (k: number, q = 0) => `M0 ${cy + k * (g + y + q)}Q${sx * 0.62} ${cy + k * (g * 0.13 + y + q)} ${sx} ${cy + k * (y + q)}L${W} ${cy + k * (y + q)}`
      const a = borde(-1), b = borde(1)
      arriba.setAttribute('d', a + 'V-9H0Z'); abajo.setAttribute('d', b + `V${H + 9}H0Z`)
      d1.setAttribute('d', borde(-1, -1)); d2.setAttribute('d', borde(1, -1))
      cinta1.setAttribute('d', borde(-1, 13)); cinta2.setAttribute('d', borde(1, 13))
      hilo1.setAttribute('d', borde(-1, 34)); hilo2.setAttribute('d', borde(1, 34))
      cierre.setAttribute('transform', `translate(${sx} ${cy})`)
      jala.style.transform = `rotate(${Math.max(-18, Math.min(18, (antes - p) * 700))}deg)`
      clearTimeout(reposo); reposo = window.setTimeout(() => { jala.style.transform = 'none' }, 90)
      antes = p
      letrero.style.opacity = guia.style.opacity = String(Math.max(0, 1 - p / 0.11))
      letrero.style.transform = `translateY(${-p * 300}px)`
      svg.style.visibility = p >= 0.645 ? 'hidden' : 'visible'
      if ((p > 0.625) !== abierto) { abierto = p > 0.625; setAbierta(abierto) }
    }
    const mover = () => { if (cerca && !pedido) pedido = requestAnimationFrame(pintar) }
    const ver = new IntersectionObserver(es => { cerca = es[es.length - 1].isIntersecting; mover() }, { rootMargin: '120px' })
    medir(); ver.observe(s)
    addEventListener('scroll', mover, { passive: true }); addEventListener('resize', medir)
    return () => { ver.disconnect(); clearTimeout(reposo); cancelAnimationFrame(pedido); removeEventListener('scroll', mover); removeEventListener('resize', medir) }
  }, [viva])

  return (
    <section ref={caja} className={`cremallera ${viva ? 'viva' : ''} ${abierta ? 'abierta' : ''}`}>
      <div className="escena">
        <div className="adentro">
          <h2>¡Son 3 piezas!</h2>
          <ol className="tres">
            <li className="p-morral"><Pieza pieza="morral" color={color} /><span><b>1</b>Morral</span></li>
            <li className="p-bolso"><Pieza pieza="bolso" color={color} /><span><b>2</b>Bolso</span></li>
            <li className="p-cartuchera"><Pieza pieza="cartuchera" color={color} /><span><b>3</b>Cartuchera</span></li>
          </ol>
        </div>
        {viva && <>
          <svg className="tela" aria-hidden="true">
            <defs><pattern id="trama" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#1b1b21" /><rect width="3" height="6" fill="#1f1f26" /></pattern></defs>
            <path className="t1" fill="url(#trama)" /><path className="t2" fill="url(#trama)" />
            <path className="hilo h1" /><path className="hilo h2" />
            <path className="cinta c1" /><path className="cinta c2" />
            <path className="diente d1" /><path className="diente d2" />
            <g className="cierre-metal">
              <path d="M-30-17Q-30-25-20-25H14Q30-22 34-9V9Q30 22 14 25H-20Q-30 25-30 17Z" fill="#8d9097" />
              <path d="M-26-15Q-26-21-18-21H12Q25-18 29-7V7Q25 18 12 21H-18Q-26 21-26 15Z" fill="#c9ccd2" />
              <rect x="-14" y="-8" width="32" height="16" rx="7" fill="#70737a" />
              <g className="jala">
                <path d="M2-3H34V3H2Z" fill="#e6e8ec" />
                <rect x="26" y="-15" width="78" height="30" rx="11" fill="#2b2c33" stroke="#8d9097" stroke-width="2.5" />
                <rect x="38" y="-7" width="54" height="14" rx="7" fill="#ffcd0f" />
              </g>
            </g>
          </svg>
          <h2 className="pregunta">¿Crees que solo es <em>un morral?</em></h2>
          <p className="guia">Sigue bajando y ábrelo</p>
        </>}
      </div>
    </section>
  )
}
