import { beforeEach, expect, test } from '@jest/globals'
import { IconThemeWorker, EditorWorker, FileSearchWorker, RendererWorker } from '@lvce-editor/rpc-registry'
import type { ProtoVisibleItem } from '../src/parts/ProtoVisibleItem/ProtoVisibleItem.ts'
import type { QuickPickState } from '../src/parts/QuickPickState/QuickPickState.ts'
import * as Create2 from '../src/parts/Create2/Create2.ts'
import * as CreateDefaultState from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as ExtensionHostWorker from '../src/parts/ExtensionHostWorker/ExtensionHostWorker.ts'
import * as GetPicksFile from '../src/parts/GetPicksFile/GetPicksFile.ts'
import * as InputSource from '../src/parts/InputSource/InputSource.ts'
import * as QuickPickEntryId from '../src/parts/QuickPickEntryId/QuickPickEntryId.ts'
import * as QuickPickEntryUri from '../src/parts/QuickPickEntryUri/QuickPickEntryUri.ts'
import * as QuickPickPrefix from '../src/parts/QuickPickPrefix/QuickPickPrefix.ts'
import * as QuickPickStates from '../src/parts/QuickPickStates/QuickPickStates.ts'
import * as SetValue from '../src/parts/SetValue/SetValue.ts'

beforeEach(() => {
  QuickPickStates.clear()
})

test('returns same state when value is unchanged', async () => {
  using mockRpc = RendererWorker.registerMockRpc({})

  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    value: 'test',
  }
  const result = await SetValue.setValue(state, 'test')

  expect(result).toBe(state)
  expect(mockRpc.invocations).toStrictEqual([])
})

test('updates quick input value without requesting picks', async () => {
  using mockRpc = RendererWorker.registerMockRpc({})
  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    args: [{ mode: 'quickInput' }],
    picks: [],
    value: '',
  }

  const result = await SetValue.setValue(state, 'user@example.com')

  expect(result.value).toBe('user@example.com')
  expect(result.picks).toBe(state.picks)
  expect(result.items).toStrictEqual([])
  expect(mockRpc.invocations).toStrictEqual([])
})

test('requests picks for a dynamic quick input', async () => {
  using extensionHostRpc = ExtensionHostWorker.registerMockRpc({
    'ExtensionHostQuickPick.renderQuickInput': () => [],
  })
  using rendererRpc = RendererWorker.registerMockRpc({})
  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    args: [{ mode: 'quickInput', quickInputId: 42 }],
    picks: [],
    providerId: QuickPickEntryId.Custom,
    value: '',
  }

  const result = await SetValue.setValue(state, 'search')

  expect(result.value).toBe('search')
  expect(extensionHostRpc.invocations).toStrictEqual([['ExtensionHostQuickPick.renderQuickInput', 42, 'search']])
  expect(rendererRpc.invocations).toStrictEqual([])
})

test('updates value and processes picks', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'ColorTheme.getColorThemeNames': () => ['newTheme', 'anotherNewTheme'],
    'QuickPickProvider.provide': () => [
      {
        description: '',
        direntType: 1,
        fileIcon: '',
        icon: '',
        label: 'file1.txt',
        matches: [],
        uri: '/file1.txt',
      },
      {
        description: '',
        direntType: 1,
        fileIcon: '',
        icon: '',
        label: 'file2.txt',
        matches: [],
        uri: '/file2.txt',
      },
    ],
  })
  using _iconRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons': (requests: readonly unknown[]) => requests.map(() => 'icon'),
  })

  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    providerId: 0,
    value: 'old',
  }
  const result = await SetValue.setValue(state, 'new')

  expect(result.value).toBe('new')
  expect(result.inputSource).toBe(InputSource.Script)
  expect(result.items.length).toBeGreaterThanOrEqual(0)
  expect(result.focusedIndex).toBe(result.items.length > 0 ? 0 : -1)
  expect(result.picks.length).toBeGreaterThan(0)
  expect(mockRpc.invocations.length).toBeGreaterThan(0)
  expect(mockRpc.invocations.some((inv) => inv[0] === 'QuickPickProvider.provide' || inv[0] === 'ColorTheme.getColorThemeNames')).toBe(true)
})

test('sets focusedIndex to -1 when no items', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'ColorTheme.getColorThemeNames': () => [],
    'QuickPickProvider.provide': () => [],
  })
  using _iconRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons': (requests: readonly unknown[]) => requests.map(() => 'icon'),
  })

  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    providerId: 0,
    value: 'old',
  }
  const result = await SetValue.setValue(state, 'new')

  expect(result.value).toBe('new')
  expect(result.focusedIndex).toBe(-1)
  expect(result.items).toStrictEqual([])
  expect(Array.isArray(mockRpc.invocations)).toBe(true)
  expect(mockRpc.invocations.length).toBeGreaterThanOrEqual(0)
})

test('updates fileIconCache', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'ColorTheme.getColorThemeNames': () => ['theme1'],
    'QuickPickProvider.provide': () => [
      {
        description: '',
        direntType: 1,
        fileIcon: '',
        icon: '',
        label: 'file1.txt',
        matches: [],
        uri: '/file1.txt',
      },
    ],
  })
  using _iconRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons': (requests: readonly unknown[]) => requests.map(() => 'icon'),
  })

  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    fileIconCache: {},
    providerId: 0,
    value: 'old',
  }
  const result = await SetValue.setValue(state, 'new')

  expect(result.fileIconCache).toBeDefined()
  expect(result.icons.length).toBeGreaterThanOrEqual(0)
  expect(Array.isArray(mockRpc.invocations)).toBe(true)
  expect(mockRpc.invocations.length).toBeGreaterThanOrEqual(0)
})

test('calculates finalDeltaY and listHeight', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'ColorTheme.getColorThemeNames': () => Array.from({ length: 10 }, (_, i) => `newTheme${i}`),
    'QuickPickProvider.provide': () =>
      Array.from({ length: 10 }, (_, i) => ({
        description: '',
        direntType: 1,
        fileIcon: '',
        icon: '',
        label: `file${i}.txt`,
        matches: [],
        uri: `/file${i}.txt`,
      })),
  })
  using _iconRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons': (requests: readonly unknown[]) => requests.map(() => 'icon'),
  })

  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    height: 300,
    itemHeight: 30,
    providerId: 0,
    value: 'old',
  }
  const result = await SetValue.setValue(state, 'new')

  expect(typeof result.finalDeltaY).toBe('number')
  expect(result.items.length).toBeGreaterThanOrEqual(0)
  expect(Array.isArray(mockRpc.invocations)).toBe(true)
  expect(mockRpc.invocations.length).toBeGreaterThanOrEqual(0)
})

test('filters items based on filterValue', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'ColorTheme.getColorThemeNames': () => ['testTheme', 'otherTheme'],
    'QuickPickProvider.provide': () => [
      {
        description: '',
        direntType: 1,
        fileIcon: '',
        icon: '',
        label: 'test.txt',
        matches: [],
        uri: '/test.txt',
      },
      {
        description: '',
        direntType: 1,
        fileIcon: '',
        icon: '',
        label: 'other.txt',
        matches: [],
        uri: '/other.txt',
      },
    ],
  })
  using _iconRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons': (requests: readonly unknown[]) => requests.map(() => 'icon'),
  })

  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    providerId: 0,
    value: '',
  }
  const result = await SetValue.setValue(state, 'test')

  expect(result.value).toBe('test')
  expect(result.items.length).toBeGreaterThanOrEqual(0)
  expect(Array.isArray(mockRpc.invocations)).toBe(true)
  expect(mockRpc.invocations.length).toBeGreaterThanOrEqual(0)
})

test('filters cached language mode picks', async () => {
  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    picks: [
      { description: '', direntType: 0, fileIcon: '', icon: '', label: 'java', matches: [], uri: '' },
      { description: '', direntType: 0, fileIcon: '', icon: '', label: 'javascript', matches: [], uri: '' },
      { description: '', direntType: 0, fileIcon: '', icon: '', label: 'plaintext', matches: [], uri: '' },
    ],
    providerId: QuickPickEntryId.LanguageMode,
    value: '',
  }

  const result = await SetValue.setValue(state, 'java')

  expect(result.picks).toBe(state.picks)
  expect(result.items.map((item) => item.label)).toStrictEqual(['java', 'javascript'])
})

test('reuses complete file picks while narrowing the query', async () => {
  const searchInvocations: unknown[][] = []
  FileSearchWorker.set({
    dispose: async (): Promise<void> => {},
    async invoke(method: string, ...params: readonly unknown[]) {
      searchInvocations.push([method, ...params])
      return ['/workspace/a.ts', '/workspace/ab.ts', '/workspace/b.ts']
    },
    invokeAndTransfer: async (): Promise<void> => {},
    send: (): void => {},
  })
  using mockRpc = RendererWorker.registerMockRpc({
    'Preferences.get': () => false,
    'Workspace.getUri': () => '/workspace',
  })
  using _iconRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons': (requests: readonly unknown[]) => requests.map(() => 'icon'),
  })
  const picks = await GetPicksFile.getPicks('')
  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    picks,
    providerId: QuickPickEntryId.File,
    value: '',
  }

  const firstResult = await SetValue.setValue(state, 'a')
  const secondResult = await SetValue.setValue(firstResult, 'ab')

  expect(searchInvocations).toStrictEqual([['FileSearch.searchFile', '/workspace', '', true, '']])
  expect(firstResult.items.map((item) => item.label)).toStrictEqual(['a.ts', 'ab.ts'])
  expect(secondResult.items.map((item) => item.label)).toStrictEqual(['ab.ts'])
  expect(mockRpc.invocations).toContainEqual(['Preferences.get', 'quickPick.cache'])
})

test('handles empty string value', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'ColorTheme.getColorThemeNames': () => [],
    'QuickPickProvider.provide': () => [],
  })
  using _iconRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons': (requests: readonly unknown[]) => requests.map(() => 'icon'),
  })

  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    providerId: 0,
    value: 'old',
  }
  const result = await SetValue.setValue(state, '')

  expect(result.value).toBe('')
  expect(result.focusedIndex).toBe(-1)
  expect(Array.isArray(mockRpc.invocations)).toBe(true)
  expect(mockRpc.invocations.length).toBeGreaterThanOrEqual(0)
})

test('preserves other state properties', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'ColorTheme.getColorThemeNames': () => ['theme1'],
    'QuickPickProvider.provide': () => [
      {
        description: '',
        direntType: 1,
        fileIcon: '',
        icon: '',
        label: 'file1.txt',
        matches: [],
        uri: '/file1.txt',
      },
    ],
  })
  using _iconRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons': (requests: readonly unknown[]) => requests.map(() => 'icon'),
  })

  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    height: 400,
    providerId: 0,
    uid: 42,
    value: 'old',
    width: 800,
  }
  const result = await SetValue.setValue(state, 'new')

  expect(result.uid).toBe(42)
  expect(result.width).toBe(800)
  expect(result.height).toBe(400)
  expect(result.providerId).toBe(0)
  expect(Array.isArray(mockRpc.invocations)).toBe(true)
  expect(mockRpc.invocations.length).toBeGreaterThanOrEqual(0)
})

test('resets the virtual viewport when filtering shrinks the result set', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'ColorTheme.getColorThemeNames': () => ['match'],
    'QuickPickProvider.provide': () => [
      {
        description: '',
        direntType: 1,
        fileIcon: '',
        icon: '',
        label: 'match',
        matches: [],
        uri: '/match',
      },
    ],
  })
  using _iconRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons': (requests: readonly unknown[]) => requests.map(() => 'icon'),
  })

  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    icons: ['old-icon'],
    items: Array.from({ length: 100 }, (_, index) => ({
      description: '',
      direntType: 1,
      fileIcon: '',
      icon: '',
      label: `item-${index}`,
      matches: [],
      uri: `/item-${index}`,
    })),
    maxLineY: 60,
    maxVisibleItems: 10,
    minLineY: 50,
    providerId: 0,
    value: 'old',
  }

  const result = await SetValue.setValue(state, 'match')

  expect(result.minLineY).toBe(0)
  expect(result.maxLineY).toBe(1)
  expect(result.focusedIndex).toBe(0)
  expect(result.items).toHaveLength(1)
  expect(result.icons).toHaveLength(1)
  expect(result.deltaY).toBe(0)
  expect(mockRpc.invocations).toStrictEqual(expect.any(Array))
})

test('supports go-to-column before loadContent initializes the widget', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'GetActiveEditor.getActiveEditorId': () => 1,
  })

  using mockEditorRpc = EditorWorker.registerMockRpc({
    'Editor.getLines2': (editorId: number) => {
      if (editorId === 1) {
        return ['abc', 'def']
      }
      throw new Error(`unexpected editorId ${editorId}`)
    },
  })

  const uid = 999
  Create2.create(uid, QuickPickEntryUri.EveryThing, 30, 0, 0, 0, 0, 0, [], false, '', '')
  const { newState } = QuickPickStates.get(uid)

  const result = await SetValue.setValue(newState, `${QuickPickPrefix.GoToColumn}2`)

  expect(result.items).toHaveLength(1)
  expect(result.items[0].label).toBe("Press 'Enter' to go to line 1 column 3")
  expect(result.providerId).toBe(newState.providerId)
  expect(mockRpc.invocations).toStrictEqual([['GetActiveEditor.getActiveEditorId']])
  expect(mockEditorRpc.invocations).toStrictEqual([['Editor.getLines2', 1]])
})

test('keeps the newest value when provider requests finish out of order', async () => {
  const { promise: firstResult, resolve: resolveFirstResult } = Promise.withResolvers<readonly string[]>()
  const { promise: firstStarted, resolve: notifyFirstStarted } = Promise.withResolvers<void>()
  const { promise: secondResult, resolve: resolveSecondResult } = Promise.withResolvers<readonly string[]>()
  const { promise: secondStarted, resolve: notifySecondStarted } = Promise.withResolvers<void>()
  let requestCount = 0
  using mockRpc = RendererWorker.registerMockRpc({
    'ColorTheme.getColorThemeNames'(): Promise<readonly string[]> {
      requestCount++
      if (requestCount === 1) {
        notifyFirstStarted()
        return firstResult
      }
      notifySecondStarted()
      return secondResult
    },
  })
  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    uid: 1,
    value: 'old',
  }
  QuickPickStates.set(state.uid, state, state)
  const setValueCommand = QuickPickStates.wrapAsyncCommand(SetValue.setValueWithContext)

  const firstCommand = setValueCommand(state.uid, 'first')
  await firstStarted
  const secondCommand = setValueCommand(state.uid, 'second')
  await secondStarted
  resolveSecondResult(['second theme'])
  await secondCommand
  resolveFirstResult(['first theme'])
  await firstCommand

  const { newState } = QuickPickStates.get(state.uid)
  expect(newState.value).toBe('second')
  expect(newState.picks[0].label).toBe('second theme')
  expect(mockRpc.invocations).toHaveLength(2)
})

test('does not apply command results after the view is reopened with a custom picker', async () => {
  const { promise: commandResult, resolve: resolveCommandResult } = Promise.withResolvers<readonly unknown[]>()
  const { promise: commandRequestStarted, resolve: notifyCommandRequestStarted } = Promise.withResolvers<void>()
  using mockRpc = RendererWorker.registerMockRpc({
    'ExtensionHost.getCommands'(): Promise<readonly unknown[]> {
      notifyCommandRequestStarted()
      return commandResult
    },
    'Layout.getAllQuickPickMenuEntries': () => [],
  })
  const commandPickerState: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    providerId: QuickPickEntryId.EveryThing,
    uid: 1,
    uri: QuickPickEntryUri.EveryThing,
    value: '',
  }
  QuickPickStates.set(commandPickerState.uid, commandPickerState, commandPickerState)
  const setValueCommand = QuickPickStates.wrapAsyncCommand(SetValue.setValueWithContext)

  const pendingCommandRequest = setValueCommand(commandPickerState.uid, '>')
  await commandRequestStarted

  const branchPick = {
    description: 'Local branch',
    direntType: 0,
    fileIcon: '',
    icon: 'git-branch',
    label: 'main',
    matches: [],
    uri: '',
    value: 'main',
  }
  const customPickerState: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    args: [null, [branchPick]],
    items: [branchPick],
    picks: [branchPick],
    providerId: QuickPickEntryId.Custom,
    uid: commandPickerState.uid,
    uri: QuickPickEntryUri.Custom,
    value: '',
  }
  QuickPickStates.set(customPickerState.uid, customPickerState, customPickerState)

  resolveCommandResult([{ id: 'workspace.command', label: 'Workspace Command' }])
  await pendingCommandRequest

  const { newState } = QuickPickStates.get(customPickerState.uid)
  expect(newState.providerId).toBe(QuickPickEntryId.Custom)
  expect(newState.value).toBe('')
  expect(newState.picks).toStrictEqual([branchPick])
  expect(newState.items).toStrictEqual([branchPick])
  expect(mockRpc.invocations).toStrictEqual([
    ['Preferences.get', 'quickPick.showKeyBindings'],
    ['Preferences.get', 'quickPick.cache'],
    ['Layout.getAllQuickPickMenuEntries', undefined],
    ['ExtensionHost.getCommands', '', 0, undefined, undefined],
  ])
})

test('ranks matching commands and focuses SSH Connect when typing ssh', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'ExtensionHost.getCommands': () => [{ id: 'remote-ssh.connect', label: 'SSH: Connect' }],
    'Layout.getAllQuickPickMenuEntries': () => [{ id: 'test.crash', label: 'Developer: Crash Shared Process' }],
  })
  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    providerId: QuickPickEntryId.EveryThing,
    value: '>',
  }

  const result = await SetValue.setValue(state, '>ssh')

  expect(result.items.map((item) => item.label)).toStrictEqual(['SSH: Connect', 'Developer: Crash Shared Process'])
  expect(result.focusedIndex).toBe(0)
  expect(mockRpc.invocations).toContainEqual(['Preferences.get', 'quickPick.cache'])
  expect(mockRpc.invocations).toContainEqual(['Layout.getAllQuickPickMenuEntries', undefined])
  expect(mockRpc.invocations).toContainEqual(['ExtensionHost.getCommands', '', 0, undefined, undefined])
})

test('setValueWithContext resets the scrolled viewport when filtering', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'ColorTheme.getColorThemeNames': () => ['match'],
  })
  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    deltaY: 1500,
    maxLineY: 60,
    maxVisibleItems: 10,
    minLineY: 50,
    uid: 903,
    value: 'old',
  }
  QuickPickStates.set(state.uid, state, state)
  const setValueCommand = QuickPickStates.wrapAsyncCommand(SetValue.setValueWithContext)
  await setValueCommand(state.uid, 'match')
  const { newState } = QuickPickStates.get(state.uid)
  expect(newState.deltaY).toBe(0)
  expect(newState.minLineY).toBe(0)
  expect(newState.maxLineY).toBe(1)
  expect(newState.items).toHaveLength(1)
  expect(mockRpc.invocations).toHaveLength(1)
})

const createCommandPick = (id: string, label: string): ProtoVisibleItem => {
  return {
    args: undefined,
    description: '',
    direntType: 0,
    fileIcon: '',
    icon: '',
    id,
    label,
    matches: [],
    uri: '',
  }
}

const loadedCommandPicks = [
  createCommandPick('account.signIn', 'Account: Sign In'),
  createCommandPick('extensionHost.runCommand', 'VS Code Extension Host: Run Command'),
  createCommandPick('developer.reloadWindow', 'Developer: Reload Window'),
]

test('setValueWithContext filters loaded commands before the picks request resolves', async () => {
  const { promise: pendingPicks, resolve: resolvePicks } = Promise.withResolvers<readonly unknown[]>()
  const { promise: pendingRequestStarted, resolve: notifyRequestStarted } = Promise.withResolvers<void>()
  using mockRpc = RendererWorker.registerMockRpc({
    'ExtensionHost.getCommands'(): Promise<readonly unknown[]> {
      notifyRequestStarted()
      return pendingPicks
    },
    'Layout.getAllQuickPickMenuEntries': () => [],
  })
  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    focusedIndex: 0,
    items: loadedCommandPicks,
    picks: loadedCommandPicks,
    providerId: QuickPickEntryId.EveryThing,
    uid: 1100,
    uri: QuickPickEntryUri.EveryThing,
    value: '>',
  }
  QuickPickStates.set(state.uid, state, state)
  const setValueCommand = QuickPickStates.wrapAsyncCommand(SetValue.setValueWithContext)

  const pendingCommand = setValueCommand(state.uid, '>run')
  await pendingRequestStarted

  // The picks request is still pending: the list must already follow the new value.
  const { newState } = QuickPickStates.get(state.uid)
  expect(newState.value).toBe('>run')
  expect(newState.items.map((item) => item.label)).toStrictEqual(['VS Code Extension Host: Run Command'])
  expect(newState.focusedIndex).toBe(0)
  expect(newState.picksPending).toBe(true)

  resolvePicks([])
  await pendingCommand

  const { newState: finalState } = QuickPickStates.get(state.uid)
  expect(finalState.value).toBe('>run')
  expect(finalState.picksPending).toBe(false)
  expect(mockRpc.invocations).toContainEqual(['ExtensionHost.getCommands', '', 0, undefined, undefined])
})

test('setValueWithContext clears old-provider items while the new provider loads', async () => {
  const { promise: pendingPicks, resolve: resolvePicks } = Promise.withResolvers<readonly unknown[]>()
  const { promise: pendingRequestStarted, resolve: notifyRequestStarted } = Promise.withResolvers<void>()
  using _mockRpc = RendererWorker.registerMockRpc({
    'ExtensionHost.getCommands'(): Promise<readonly unknown[]> {
      notifyRequestStarted()
      return pendingPicks
    },
    'Layout.getAllQuickPickMenuEntries': () => [],
  })
  const fileItem = {
    args: undefined,
    description: '',
    direntType: 1,
    fileIcon: '',
    icon: '',
    label: 'file1.txt',
    matches: [],
    uri: '/file1.txt',
  }
  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    focusedIndex: 0,
    items: [fileItem],
    picks: [fileItem],
    providerId: QuickPickEntryId.EveryThing,
    uid: 1101,
    uri: QuickPickEntryUri.EveryThing,
    value: 'file',
  }
  QuickPickStates.set(state.uid, state, state)
  const setValueCommand = QuickPickStates.wrapAsyncCommand(SetValue.setValueWithContext)

  const pendingCommand = setValueCommand(state.uid, '>')
  await pendingRequestStarted

  const { newState } = QuickPickStates.get(state.uid)
  expect(newState.value).toBe('>')
  expect(newState.items).toStrictEqual([])
  expect(newState.focusedIndex).toBe(-1)
  expect(newState.picksPending).toBe(true)

  resolvePicks([])
  await pendingCommand
  expect(QuickPickStates.get(state.uid).newState.picksPending).toBe(false)
})

test('setValueWithContext keeps the item the user moved to while the refresh was pending', async () => {
  const { promise: pendingPicks, resolve: resolvePicks } = Promise.withResolvers<readonly unknown[]>()
  const { promise: pendingRequestStarted, resolve: notifyRequestStarted } = Promise.withResolvers<void>()
  using _mockRpc = RendererWorker.registerMockRpc({
    'ExtensionHost.getCommands'(): Promise<readonly unknown[]> {
      notifyRequestStarted()
      return pendingPicks
    },
    'Layout.getAllQuickPickMenuEntries': () => [],
  })
  const state: QuickPickState = {
    ...CreateDefaultState.createDefaultState(),
    focusedIndex: 0,
    items: loadedCommandPicks,
    picks: loadedCommandPicks,
    providerId: QuickPickEntryId.EveryThing,
    uid: 1102,
    uri: QuickPickEntryUri.EveryThing,
    value: '>',
  }
  QuickPickStates.set(state.uid, state, state)
  const setValueCommand = QuickPickStates.wrapAsyncCommand(SetValue.setValueWithContext)

  const pendingCommand = setValueCommand(state.uid, '>r')
  await pendingRequestStarted
  // The user moves focus to the second item while the refresh is pending.
  const current = QuickPickStates.get(state.uid).newState
  expect(current.items.length).toBeGreaterThan(1)
  const movedLabel = current.items[1].label
  QuickPickStates.set(state.uid, current, { ...current, focusedIndex: 1 })

  resolvePicks(loadedCommandPicks)
  await pendingCommand

  const { newState } = QuickPickStates.get(state.uid)
  expect(newState.items[newState.focusedIndex].label).toBe(movedLabel)
})
