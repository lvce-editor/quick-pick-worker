import { expect, test } from '@jest/globals'
import { IconThemeWorker } from '@lvce-editor/rpc-registry'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import * as RequestFileIcons from '../src/parts/RequestFileIcons/RequestFileIcons.ts'

test('batches file and folder icons and preserves unnamed positions', async () => {
  using mockRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons': () => ['/icons/file.svg', '/icons/folder.svg', '/icons/other.svg'],
  })

  const requests = [
    { name: 'test.txt', path: '/test.txt', type: DirentType.File },
    { name: '', path: '/unnamed', type: DirentType.Directory },
    { name: 'src', path: '/src', type: DirentType.Directory },
    { name: 'other.txt', path: '/other.txt', type: DirentType.File },
  ]

  expect(await RequestFileIcons.requestFileIcons(requests)).toStrictEqual(['/icons/file.svg', '', '/icons/folder.svg', '/icons/other.svg'])
  expect(mockRpc.invocations).toStrictEqual([
    [
      'IconTheme.getIcons',
      [
        { name: 'test.txt', type: 1 },
        { name: 'src', type: 2 },
        { name: 'other.txt', type: 1 },
      ],
    ],
  ])
})

test('skips the worker call when there are no named requests', async () => {
  using mockRpc = IconThemeWorker.registerMockRpc({})
  expect(await RequestFileIcons.requestFileIcons([])).toStrictEqual([])
  expect(await RequestFileIcons.requestFileIcons([{ name: '', path: '/unnamed', type: DirentType.File }])).toStrictEqual([''])
  expect(mockRpc.invocations).toStrictEqual([])
})
