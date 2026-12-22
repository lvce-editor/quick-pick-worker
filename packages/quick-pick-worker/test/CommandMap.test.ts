import { beforeEach, expect, test } from '@jest/globals'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import { commandMap } from '../src/parts/CommandMap/CommandMap.ts'
import * as CreateDefaultState from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as Diff2 from '../src/parts/Diff2/Diff2.ts'
import * as DiffType from '../src/parts/DiffType/DiffType.ts'
import * as InputSource from '../src/parts/InputSource/InputSource.ts'
import * as QuickPickEntryId from '../src/parts/QuickPickEntryId/QuickPickEntryId.ts'
import * as QuickPickStates from '../src/parts/QuickPickStates/QuickPickStates.ts'
import { renderEventListeners } from '../src/parts/RenderEventListeners/RenderEventListeners.ts'

beforeEach(() => {
  QuickPickStates.clear()
})

test('close command closes the quick pick for its uid', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'Viewlet.closeWidget': () => {},
  })
  const uid = 123
  const state = {
    ...CreateDefaultState.createDefaultState(),
    uid,
  }
  QuickPickStates.set(uid, state, state)

  await commandMap['QuickPick.close'](uid)

  expect(mockRpc.invocations).toStrictEqual([['Viewlet.closeWidget', uid]])
})

test('select current index waits for a pending input update', async () => {
  const { promise: picks, resolve: resolvePicks } = Promise.withResolvers<readonly unknown[]>()
  const { promise: picksRequested, resolve: notifyPicksRequested } = Promise.withResolvers<void>()
  using mockRpc = RendererWorker.registerMockRpc({
    'Account.signIn': () => {},
    'ExtensionHost.getCommands': () => [],
    'Layout.getAllQuickPickMenuEntries': () => {
      notifyPicksRequested()
      return picks
    },
    'Viewlet.closeWidget': () => {},
    'Workspace.close': () => {},
  })
  const uid = 123
  const stalePick = {
    description: '',
    direntType: 0,
    fileIcon: '',
    icon: '',
    id: 'Account.signIn',
    label: 'Account: Sign In',
    matches: [],
    uri: '',
  }
  const state = {
    ...CreateDefaultState.createDefaultState(),
    focusedIndex: 0,
    items: [stalePick],
    picks: [stalePick],
    providerId: QuickPickEntryId.EveryThing,
    uid,
    value: '>',
  }
  QuickPickStates.set(uid, state, state)

  const pendingInput = commandMap['QuickPick.handleInput'](uid, '>Workspace: Close', 17, InputSource.User)
  await picksRequested
  const pendingSelection = commandMap['QuickPick.selectCurrentIndex'](uid)
  resolvePicks([{ id: 'Workspace.close', label: 'Workspace: Close' }])
  await Promise.all([pendingInput, pendingSelection])

  expect(mockRpc.invocations).toStrictEqual([
    ['Preferences.get', 'quickPick.cache'],
    ['Layout.getAllQuickPickMenuEntries', undefined],
    ['ExtensionHost.getCommands', '', 0, undefined, undefined],
    ['Viewlet.closeWidget', uid],
    ['Workspace.close'],
  ])
})

const createBranchNameState = (uid: number): void => {
  const state = {
    ...CreateDefaultState.createDefaultState(),
    args: [[], 0, { initialValue: 'feature/', mode: 'quickInput', type: 'text' }],
    providerId: QuickPickEntryId.Custom,
    uid,
    value: 'feature/',
  }
  QuickPickStates.set(uid, state, state)
}

test('typed text is not written back to the input', async () => {
  const uid = 124
  createBranchNameState(uid)
  const inputListener = renderEventListeners().find((listener) => listener.params.includes('event.target.value'))
  const command = commandMap[`QuickPick.${inputListener?.params[0]}` as 'QuickPick.handleUserInput']

  await command(uid, 'feature/a')

  expect(QuickPickStates.get(uid).newState.value).toBe('feature/a')
  expect(Diff2.diff2(uid)).not.toContain(DiffType.RenderValue)
})

test('a value set by a command is written to the input', async () => {
  const uid = 125
  createBranchNameState(uid)

  await commandMap['QuickPick.handleInput'](uid, 'feature/a')

  expect(QuickPickStates.get(uid).newState.value).toBe('feature/a')
  expect(Diff2.diff2(uid)).toContain(DiffType.RenderValue)
})
