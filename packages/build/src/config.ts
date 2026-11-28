import { join } from 'node:path'
import { root } from './root.ts'

// The baseline measured 615,180 bytes on Linux. Layout-scoped commands measured
// 620,564 on Linux and 620,648 on macOS. Keep modest headroom for platform variance.
export const threshold = 623_000

export const instantiations = 8_000

export const instantiationsPath = join(root, 'packages', 'quick-pick-worker')

export const workerPath = join(root, '.tmp/dist/dist/quickPickWorkerMain.js')

export const playwrightPath = new URL('../../../node_modules/playwright/index.mjs', import.meta.url).toString()
