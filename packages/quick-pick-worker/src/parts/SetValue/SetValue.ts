import type { AsyncCommandContext } from '@lvce-editor/viewlet-registry'
import type { CustomQuickPickOptions } from '../CustomQuickPickOptions/CustomQuickPickOptions.ts'
import type { QuickPickState } from '../QuickPickState/QuickPickState.ts'
import * as CanReuseFilePicks from '../CanReuseFilePicks/CanReuseFilePicks.ts'
import * as FilterQuickPickItems from '../FilterQuickPickItems/FilterQuickPickItems.ts'
import * as GetFilterValue from '../GetFilterValue/GetFilterValue.ts'
import * as GetFinalDeltaY from '../GetFinalDeltaY/GetFinalDeltaY.ts'
import * as GetListHeight from '../GetListHeight/GetListHeight.ts'
import * as GetPicks from '../GetPicks/GetPicks.ts'
import * as GetQuickPickFileIcons from '../GetQuickPickFileIcons/GetQuickPickFileIcons.ts'
import * as GetQuickPickPrefix from '../GetQuickPickPrefix/GetQuickPickPrefix.ts'
import * as GetQuickPickSubProviderId from '../GetQuickPickSubProviderId/GetQuickPickSubProviderId.ts'
import * as InputSource from '../InputSource/InputSource.ts'
import * as IsTextInput from '../IsTextInput/IsTextInput.ts'
import { loadCommandKeyBindings } from '../LoadCommandKeyBindings/LoadCommandKeyBindings.ts'
import * as QuickPickEntryId from '../QuickPickEntryId/QuickPickEntryId.ts'

const requestVersions = new Map<number, number>()
const requestVersionGenerator = { value: 0 }

const isSamePicker = (state: QuickPickState, latestState: QuickPickState): boolean => {
  const { args, uri } = state
  return latestState.uri === uri && latestState.args === args
}

const isQuickInput = (args: readonly unknown[]): boolean => {
  const options = args.at(-1) as CustomQuickPickOptions | undefined
  return options?.mode === 'quickInput'
}

const isStaticQuickInput = (args: readonly unknown[]): boolean => {
  const options = args.at(-1) as CustomQuickPickOptions | undefined
  return options?.mode === 'quickInput' && options.quickInputId === undefined
}

export const setValue = async (state: QuickPickState, newValue: string): Promise<QuickPickState> => {
  const {
    applicationId,
    args,
    assetDir,
    commandKeyBindings: currentCommandKeyBindings,
    commandPaletteLayout,
    fileIconCache,
    height,
    initial,
    itemHeight,
    maxVisibleItems,
    picks,
    platform,
    providerId,
    value,
  } = state
  if (value === newValue) {
    return state
  }
  if (IsTextInput.isTextInput(args)) {
    return { ...state, inputSource: InputSource.Script, value: newValue }
  }
  const prefix = GetQuickPickPrefix.getQuickPickPrefix(newValue)
  const subId = GetQuickPickSubProviderId.getQuickPickSubProviderId(providerId, prefix)
  const previousSubId = GetQuickPickSubProviderId.getQuickPickSubProviderId(providerId, GetQuickPickPrefix.getQuickPickPrefix(value))
  const commandKeyBindings =
    previousSubId !== subId && subId === QuickPickEntryId.Commands ? await loadCommandKeyBindings(applicationId) : currentCommandKeyBindings
  const quickInput = isQuickInput(args)
  const reuseFilePicks = !initial && CanReuseFilePicks.canReuseFilePicks(providerId, value, newValue, picks.length)
  const newPicks =
    reuseFilePicks || subId === QuickPickEntryId.LanguageMode || isStaticQuickInput(args)
      ? picks
      : await GetPicks.getPicks(subId, newValue, args, {
          applicationId,
          assetDir,
          commandPaletteLayout,
          platform,
        })
  const filterValue = quickInput ? '' : GetFilterValue.getFilterValue(providerId, subId, newValue)
  const items = FilterQuickPickItems.filterQuickPickItems(newPicks, filterValue, subId)
  const focusedIndex = items.length === 0 ? -1 : 0
  const minLineY = 0
  const maxLineY = Math.min(maxVisibleItems, items.length)
  const sliced = items.slice(minLineY, maxLineY)
  const { icons, newFileIconCache } = await GetQuickPickFileIcons.getQuickPickFileIcons(sliced, fileIconCache)

  const listHeight = GetListHeight.getListHeight(items.length, itemHeight, height)
  const finalDeltaY = GetFinalDeltaY.getFinalDeltaY(listHeight, itemHeight, items.length)

  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- picks are derived from this snapshot; wrapCommand and setValueWithContext only apply current results
    ...state,
    commandKeyBindings,
    deltaY: 0,
    fileIconCache: newFileIconCache,
    finalDeltaY,
    focusedIndex,
    icons,
    inputSource: InputSource.Script,
    items,
    maxLineY,
    minLineY,
    picks: newPicks,
    value: newValue,
  }
}

export const setValueWithContext = async (
  context: AsyncCommandContext<QuickPickState>,
  newValue: string,
  inputSource = InputSource.Script,
): Promise<void> => {
  const state = context.getState()
  const { uid, value } = state
  if (value === newValue) {
    return
  }
  const requestVersion = ++requestVersionGenerator.value
  requestVersions.set(uid, requestVersion)
  const result = await setValue(state, newValue)
  await context.updateState((latestState) => {
    if (requestVersions.get(latestState.uid) !== requestVersion || !isSamePicker(state, latestState)) {
      return latestState
    }
    return {
      ...latestState,
      commandKeyBindings: result.commandKeyBindings,
      deltaY: result.deltaY,
      fileIconCache: result.fileIconCache,
      finalDeltaY: result.finalDeltaY,
      focusedIndex: result.focusedIndex,
      icons: result.icons,
      inputSource,
      items: result.items,
      maxLineY: result.maxLineY,
      minLineY: result.minLineY,
      picks: result.picks,
      value: result.value,
    }
  })
  if (requestVersions.get(uid) === requestVersion) {
    requestVersions.delete(uid)
  }
}
