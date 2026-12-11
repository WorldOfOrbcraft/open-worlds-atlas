// splitModules splits d3-geo and d3-array into modules per declaration group, so the lazily loaded map chunk takes
// only the d3 it uses; copySharedChunks folds small chunks that only lazy chunks share into them; firstScreenGuard
// fails the build if anything only import() reaches lands in the shell's chunk (Orbcraft /bundler, docs/bundling.md).
import { copySharedChunks, firstScreenGuard, splitModules } from '@dajiaohuang/orbcraft/bundler'
import { defineConfig, type Plugin } from 'vite'

export default defineConfig({
  // copySharedChunks' declared hook type does not match Vite 7's PluginContext (its `meta` lacks rolldownVersion), so
  // it is cast; the plugin runs unchanged (library request in docs/library-requests.md).
  plugins: [splitModules(), copySharedChunks() as unknown as Plugin, firstScreenGuard()],
  build: { target: 'es2022', reportCompressedSize: false },
})
