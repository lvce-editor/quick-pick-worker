import { exportStatic } from '@lvce-editor/shared-process'
import { cp, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { root } from './root.ts'

process.env.PATH_PREFIX = '/quick-pick-worker'
const { commitHash } = await exportStatic({
  root,
  extensionPath: '',
})

const rendererWorkerPath = join(root, 'dist', commitHash, 'packages', 'renderer-worker', 'dist', 'rendererWorkerMain.js')

const content = await readFile(rendererWorkerPath, 'utf8')
const workerPath = join(root, '.tmp/dist/dist/quickPickWorkerMain.js')

const occurrence = '`${assetDir}/packages/renderer-worker/node_modules/@lvce-editor/quick-pick-worker/dist/quickPickWorkerMain.js`'
const replacement = `\`\${assetDir}/packages/quick-pick-worker/dist/quickPickWorkerMain.js\``
if (!content.includes(occurrence)) {
  throw new Error('quick pick worker URL occurrence not found')
}
await writeFile(rendererWorkerPath, content.replace(occurrence, replacement))

await cp(workerPath, join(root, 'dist', commitHash, 'packages', 'quick-pick-worker', 'dist', 'quickPickWorkerMain.js'))

const distPath = join(root, 'dist')
await cp(distPath, join(root, '.tmp', 'static'), { recursive: true })
