import { runCLI } from './src/cli.mjs'

await runCLI(new URL('./examples/', import.meta.url))
