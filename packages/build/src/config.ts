import { join } from 'node:path'
import { root } from './root.ts'

// Direct icon theme RPC raised the macOS measurement from 621,424 to 623,064 bytes.
// Keep roughly 2 KB of headroom for platform variance.
export const threshold = 625_000

export const instantiations = 8_000

export const instantiationsPath = join(root, 'packages', 'quick-pick-worker')

export const workerPath = join(root, '.tmp/dist/dist/quickPickWorkerMain.js')

export const playwrightPath = new URL('../../../node_modules/playwright/index.mjs', import.meta.url).toString()
