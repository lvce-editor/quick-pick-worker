import { fileURLToPath } from 'node:url'

const testWorkerDirectory = fileURLToPath(new URL('../', import.meta.resolve('@lvce-editor/test-worker')))

export default {
  link: ['../../.tmp/dist', testWorkerDirectory],
  onlyExtension: './extension',
  reusePage: true,
  serverPath: '../server/src/server.js',
  testPath: '.',
}
