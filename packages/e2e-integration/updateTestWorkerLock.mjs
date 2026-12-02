import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

if (!process.argv[2]) {
  throw new Error('Pass the path to the disposable LVCE checkout')
}

const application = resolve(process.argv[2])
const packageJson = JSON.parse(await readFile(resolve(application, 'package.json'), 'utf8'))
if (packageJson.name !== 'lvce-editor') {
  throw new Error('Expected an LVCE application checkout')
}

const lockPath = resolve(application, 'package-lock.json')
const packageLock = JSON.parse(await readFile(lockPath, 'utf8'))
const testWorker = packageLock.packages?.['node_modules/@lvce-editor/test-worker']
if (!testWorker) {
  throw new Error('Expected @lvce-editor/test-worker in the LVCE application lockfile')
}

const ownerLock = JSON.parse(await readFile(new URL('../../package-lock.json', import.meta.url), 'utf8'))
const workerPath = 'node_modules/@lvce-editor/test-worker'
const lockedWorker = ownerLock.packages?.[`packages/e2e/${workerPath}`] ?? ownerLock.packages?.[workerPath]
if (!lockedWorker?.version || !lockedWorker.resolved || !lockedWorker.integrity) {
  throw new Error('Expected a published @lvce-editor/test-worker in the Quick Pick Worker lockfile')
}

const { version, resolved, integrity } = lockedWorker
Object.assign(testWorker, { version, resolved, integrity })

await writeFile(lockPath, `${JSON.stringify(packageLock, null, 2)}\n`)
