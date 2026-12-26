// Deja la página escrita y con sus estilos dentro del HTML: se ve completa antes de que cargue el código.
import fs from 'node:fs'
import { transform } from 'lightningcss'
const cfg = {}
new Function('window', fs.readFileSync('public/config.js', 'utf8'))(cfg)
globalThis.CONFIG = cfg.CONFIG
const { html } = await import('./.ssr/server.js')
const v = (a, b = 0) => (a << 16) | (b << 8)
const { code } = transform({ filename: 's.css', code: fs.readFileSync('src/styles.css'), minify: true, targets: { chrome: v(80), safari: v(13), ios_saf: v(13), android: v(80), samsung: v(13) } })
const js = fs.readdirSync('dist/app').find(f => /^index-.*\.js$/.test(f))
let t = fs.readFileSync('dist/index.html', 'utf8')
t = t.replace(/\s*<script type="module"[^>]*><\/script>/, '')
  .replace('<!--estilos-->', () => `<style>${code}</style>\n<link rel="modulepreload" href="./app/${js}">`)
  .replace('<!--app-->', () => html())
  .replace('</body>', () => `<script type="module" src="./app/${js}"></script>\n</body>`)
fs.writeFileSync('dist/index.html', t)
