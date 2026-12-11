// splitModules splits d3-geo and d3-array into modules per declaration group, so the lazily loaded map chunk takes
// only the d3 it uses; copySharedChunks folds small chunks that only lazy chunks share into them; firstScreenGuard
// fails the build if anything only import() reaches lands in the shell's chunk (Orbcraft /bundler, docs/bundling.md).
import { copySharedChunks, firstScreenGuard, splitModules } from '@dajiaohuang/orbcraft/bundler'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [splitModules(), copySharedChunks(), firstScreenGuard()],
  build: { target: 'es2022', reportCompressedSize: false },
})
