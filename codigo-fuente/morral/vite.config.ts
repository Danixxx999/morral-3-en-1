import { defineConfig } from 'vite'
export default defineConfig(({ isSsrBuild }) => ({
  base: './',
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  build: { copyPublicDir: !isSsrBuild, assetsDir: 'app', modulePreload: { polyfill: false }, target: isSsrBuild ? 'node20' : ['es2019', 'chrome80', 'safari13'] },
  ssr: { noExternal: true }
}))
