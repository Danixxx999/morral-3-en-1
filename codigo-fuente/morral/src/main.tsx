import { hydrate } from 'preact'
import App, { type Guardado } from './App'

// Lo que alguien alcanzó a tocar o escribir antes de que cargara el código no se pierde
const previo: Record<string, string> = {}
document.querySelectorAll<HTMLInputElement>('#pedido input:not([type=radio]),#pedido textarea').forEach(i => { if (i.value) previo[i.name] = i.value })
const tocado = [...document.querySelectorAll<HTMLInputElement>('#pedido [name=pack]')].findIndex(r => r.checked)
const color = (n: number) => document.querySelector<HTMLInputElement>(`#pedido [name=color-${n}]:checked`)?.value
const abrir = (g: Guardado = {}) => hydrate(<App guardado={{ pack: tocado > 0 ? tocado : g.pack, colores: g.colores || [color(0), color(1)], datos: { ...previo, ...g.datos } }} />, document.getElementById('root')!)
const caliente = (window as any).claude?.hot
caliente?.ready ? caliente.ready(abrir) : abrir()
