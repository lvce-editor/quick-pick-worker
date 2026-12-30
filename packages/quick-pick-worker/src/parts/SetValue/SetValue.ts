import type { AsyncCommandContext } from '@lvce-editor/viewlet-registry'
import type { CustomQuickPickOptions } from '../CustomQuickPickOptions/CustomQuickPickOptions.ts'
import type { ProtoVisibleItem } from '../ProtoVisibleItem/ProtoVisibleItem.ts'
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

const getSubProviderIds = (providerId: number, value: string, newValue: string): { readonly previousSubId: number; readonly subId: number } => {
  return {
    previousSubId: GetQuickPickSubProviderId.getQuickPickSubProviderId(providerId, GetQuickPickPrefix.getQuickPickPrefix(value)),
    subId: GetQuickPickSubProviderId.getQuickPickSubProviderId(providerId, GetQuickPickPrefix.getQuickPickPrefix(newValue)),
  }
}

// Picks that setValue keeps without asking the provider again.
const shouldReusePicks = (state: QuickPickState, newValue: string, subId: number): boolean => {
  const { args, initial, picks, providerId, value } = state
  const reuseFilePicks = !initial && CanReuseFilePicks.canReuseFilePicks(providerId, value, newValue, picks.length)
  return reuseFilePicks || subId === QuickPickEntryId.LanguageMode || isStaticQuickInput(args)
}

const filterPicks = (state: QuickPickState, picks: readonly ProtoVisibleItem[], newValue: string, subId: number): readonly ProtoVisibleItem[] => {
  const { args, providerId } = state
  const filterValue = isQuickInput(args) ? '' : GetFilterValue.getFilterValue(providerId, subId, newValue)
  return FilterQuickPickItems.filterQuickPickItems(picks, filterValue, subId)
}

type ListLayout = Pick<QuickPickState, 'deltaY' | 'finalDeltaY' | 'focusedIndex' | 'items' | 'maxLineY' | 'minLineY'>

const getListLayout = (state: QuickPickState, items: readonly ProtoVisibleItem[]): ListLayout => {
  const { height, itemHeight, maxVisibleItems } = state
  const maxLineY = Math.min(maxVisibleItems, items.length)
  const listHeight = GetListHeight.getListHeight(items.length, itemHeight, height)
  return {
    deltaY: 0,
    finalDeltaY: GetFinalDeltaY.getFinalDeltaY(listHeight, itemHeight, items.length),
    focusedIndex: items.length === 0 ? -1 : 0,
    items,
    maxLineY,
    minLineY: 0,
  }
}

// First phase of a value change. It runs against the latest state, before any picks request starts,
// so the visible list follows the input and no item from the previous list stays focusable.
// Returns undefined when setValue can update the list without waiting for a request.
const getPendingState = (state: QuickPickState, newValue: string): Partial<QuickPickState> | undefined => {
  const { args, picks, providerId, value } = state
  if (value === newValue || IsTextInput.isTextInput(args)) {
    return undefined
  }
  const { previousSubId, subId } = getSubProviderIds(providerId, value, newValue)
  if (shouldReusePicks(state, newValue, subId)) {
    return undefined
  }
  // Loaded command picks are the full command list, so the new filter can be applied to them right away.
  // Anything else (another provider, or no loaded picks) is cleared: the old items must not stay selectable.
  const filterLoadedCommands =
    subId === QuickPickEntryId.Commands && previousSubId === QuickPickEntryId.Commands && picks.length > 0 && !isQuickInput(args)
  const items = filterLoadedCommands ? filterPicks(state, picks, newValue, subId) : []
  return {
    ...getListLayout(state, items),
    icons: [],
    picks: filterLoadedCommands ? picks : [],
    picksPending: true,
    value: newValue,
  }
}

// Command ids gain an 'ext.' prefix when they are fetched, so the label identifies the item across refreshes.
const getItemKey = (item: ProtoVisibleItem): string => {
  return JSON.stringify([item.uri, item.label])
}

// Keeps the item the user moved to while the refresh was pending, if the refreshed list still shows it.
const getFocusedIndexAfterRefresh = (latestState: QuickPickState, result: QuickPickState, pendingFocusedIndex: number | undefined): number => {
  if (pendingFocusedIndex === undefined || latestState.focusedIndex === pendingFocusedIndex) {
    return result.focusedIndex
  }
  const focusedItem = latestState.items.at(latestState.focusedIndex)
  if (!focusedItem) {
    return result.focusedIndex
  }
  const key = getItemKey(focusedItem)
  const index = result.items.findIndex((item) => getItemKey(item) === key)
  return index !== -1 && index < result.maxLineY ? index : result.focusedIndex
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
  const { previousSubId, subId } = getSubProviderIds(providerId, value, newValue)
  const commandKeyBindings =
    previousSubId !== subId && subId === QuickPickEntryId.Commands ? await loadCommandKeyBindings(applicationId) : currentCommandKeyBindings
  const newPicks = shouldReusePicks(state, newValue, subId)
    ? picks
    : await GetPicks.getPicks(subId, newValue, args, {
        applicationId,
        assetDir,
        commandPaletteLayout,
        platform,
      })
  const items = filterPicks(state, newPicks, newValue, subId)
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
  const isCurrentRequest = (latestState: QuickPickState): boolean => {
    return requestVersions.get(latestState.uid) === requestVersion && isSamePicker(state, latestState)
  }
  let pendingFocusedIndex: number | undefined
  await context.updateState((latestState) => {
    const pending = isCurrentRequest(latestState) ? getPendingState(latestState, newValue) : undefined
    if (!pending) {
      return latestState
    }
    pendingFocusedIndex = pending.focusedIndex
    return { ...latestState, ...pending, inputSource }
  })
  try {
    const result = await setValue(state, newValue)
    await context.updateState((latestState) => {
      if (!isCurrentRequest(latestState)) {
        return latestState
      }
      return {
        ...latestState,
        commandKeyBindings: result.commandKeyBindings,
        deltaY: result.deltaY,
        fileIconCache: result.fileIconCache,
        finalDeltaY: result.finalDeltaY,
        focusedIndex: getFocusedIndexAfterRefresh(latestState, result, pendingFocusedIndex),
        icons: result.icons,
        inputSource,
        items: result.items,
        maxLineY: result.maxLineY,
        minLineY: result.minLineY,
        picks: result.picks,
        picksPending: false,
        value: result.value,
      }
    })
  } catch (error) {
    await context.updateState((latestState) => {
      return isCurrentRequest(latestState) ? { ...latestState, picksPending: false } : latestState
    })
    throw error
  } finally {
    if (requestVersions.get(uid) === requestVersion) {
      requestVersions.delete(uid)
    }
  }
}
