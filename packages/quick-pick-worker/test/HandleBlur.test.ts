import { expect, test } from '@jest/globals'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { QuickPickState } from '../src/parts/QuickPickState/QuickPickState.ts'
import * as CreateDefaultState from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as HandleBlur from '../src/parts/HandleBlur/HandleBlur.ts'
import * as QuickPickCallbacks from '../src/parts/QuickPickCallbacks/QuickPickCallbacks.ts'
import * as QuickPickEntryId from '../src/parts/QuickPickEntryId/QuickPickEntryId.ts'

test('returns state unchanged', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'Viewlet.closeWidget': () => {},
  })

  const state: QuickPickState = { ...CreateDefaultState.createDefaultState(), uid: 1, value: 'test' }
  const result = await HandleBlur.handleBlur(state)
  expect(result).toBe(state)
  expect(mockRpc.invocations).toStrictEqual([['Viewlet.closeWidget', 1]])
})

test('returns state with different properties unchanged', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'Viewlet.closeWidget': () => {},
  })

  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    height: 500,
    uid: 42,
    value: 'some value',
    width: 800,
  }
  const result = await HandleBlur.handleBlur(state)
  expect(result).toBe(state)
  expect(result.height).toBe(500)
  expect(result.uid).toBe(42)
  expect(result.value).toBe('some value')
  expect(result.width).toBe(800)
  expect(mockRpc.invocations).toStrictEqual([['Viewlet.closeWidget', 42]])
})

test('returns state with focused property unchanged', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'Viewlet.closeWidget': () => {},
  })

  const state: QuickPickState = { ...CreateDefaultState.createDefaultState(), focused: true }
  const result = await HandleBlur.handleBlur(state)
  expect(result).toBe(state)
  expect(result.focused).toBe(true)
  expect(mockRpc.invocations).toStrictEqual([['Viewlet.closeWidget', state.uid]])
})

test('returns state with focused false unchanged', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'Viewlet.closeWidget': () => {},
  })

  const state: QuickPickState = { ...CreateDefaultState.createDefaultState(), focused: false }
  const result = await HandleBlur.handleBlur(state)
  expect(result).toBe(state)
  expect(result.focused).toBe(false)
  expect(mockRpc.invocations).toStrictEqual([['Viewlet.closeWidget', state.uid]])
})

test('returns state with items and focusedIndex unchanged', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'Viewlet.closeWidget': () => {},
  })

  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    focusedIndex: 2,
    items: [
      { description: '', direntType: 0, fileIcon: '', icon: '', label: 'item1', matches: [], uri: '' },
      { description: '', direntType: 0, fileIcon: '', icon: '', label: 'item2', matches: [], uri: '' },
      { description: '', direntType: 0, fileIcon: '', icon: '', label: 'item3', matches: [], uri: '' },
    ],
  }
  const result = await HandleBlur.handleBlur(state)
  expect(result).toBe(state)
  expect(result.focusedIndex).toBe(2)
  expect(result.items).toHaveLength(3)
  expect(result.items[0].label).toBe('item1')
  expect(mockRpc.invocations).toStrictEqual([['Viewlet.closeWidget', state.uid]])
})

test('returns state with complex configuration unchanged', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'Viewlet.closeWidget': () => {},
  })

  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    cursorOffset: 5,
    focused: true,
    focusedIndex: 1,
    height: 600,
    items: [{ description: '', direntType: 0, fileIcon: '', icon: '', label: 'test', matches: [], uri: '' }],
    uid: 999,
    value: 'complex state',
    width: 1000,
  }
  const result = await HandleBlur.handleBlur(state)
  expect(result).toBe(state)
  expect(result.cursorOffset).toBe(5)
  expect(result.focused).toBe(true)
  expect(result.focusedIndex).toBe(1)
  expect(result.height).toBe(600)
  expect(result.items).toHaveLength(1)
  expect(result.uid).toBe(999)
  expect(result.value).toBe('complex state')
  expect(result.width).toBe(1000)
  expect(mockRpc.invocations).toStrictEqual([['Viewlet.closeWidget', 999]])
})

test('calls closeWidget with quick pick uid', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'Viewlet.closeWidget': () => {},
  })

  const state: QuickPickState = { ...CreateDefaultState.createDefaultState(), uid: 123 }
  await HandleBlur.handleBlur(state)

  expect(mockRpc.invocations).toStrictEqual([['Viewlet.closeWidget', 123]])
})

test('does not resolve a callback when executable custom items lose focus', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'QuickPick.executeCallback': () => {
      throw new Error('should not resolve a callback')
    },
    'Viewlet.closeWidget': () => {},
  })

  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    args: ['custom', [], undefined, { executeItemCommand: true }],
    providerId: QuickPickEntryId.Custom,
    uid: 123,
  }

  const result = await HandleBlur.handleBlur(state)

  expect(result).toBe(state)
  expect(mockRpc.invocations).toStrictEqual([['Viewlet.closeWidget', 123]])
})

test('resolves worker-owned callbacks locally when the quick pick loses focus', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'QuickPick.executeCallback': () => {
      throw new Error('should not resolve a renderer callback for a worker-owned callback')
    },
    'Viewlet.closeWidget': () => {},
  })

  const { id, promise } = QuickPickCallbacks.registerCallback()
  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    args: ['custom', [], id, { callbackOwner: 'quickPickWorker', mode: 'quickPick' }],
    providerId: QuickPickEntryId.Custom,
    uid: 123,
  }

  const result = await HandleBlur.handleBlur(state)

  expect(result).toBe(state)
  expect(await promise).toBeUndefined()
  expect(mockRpc.invocations).toStrictEqual([['Viewlet.closeWidget', 123]])
})

test('resolves worker-owned quick input callbacks with a canceled result when the widget loses focus', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'QuickPick.executeCallback': () => {
      throw new Error('should not resolve a renderer callback for a worker-owned callback')
    },
    'Viewlet.closeWidget': () => {},
  })

  const { id, promise } = QuickPickCallbacks.registerCallback()
  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    args: ['custom', [], id, { callbackOwner: 'quickPickWorker', mode: 'quickInput' }],
    providerId: QuickPickEntryId.Custom,
    uid: 124,
  }

  await HandleBlur.handleBlur(state)

  expect(await promise).toStrictEqual({ canceled: true, inputValue: '' })
  expect(mockRpc.invocations).toStrictEqual([['Viewlet.closeWidget', 124]])
})

test('still resolves renderer-owned callbacks when the quick pick loses focus', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'QuickPick.executeCallback': () => {},
    'Viewlet.closeWidget': () => {},
  })

  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    args: ['custom', [], 77, { mode: 'quickPick' }],
    providerId: QuickPickEntryId.Custom,
    uid: 125,
  }

  await HandleBlur.handleBlur(state)

  expect(mockRpc.invocations).toStrictEqual([
    ['QuickPick.executeCallback', 77, undefined],
    ['Viewlet.closeWidget', 125],
  ])
})
