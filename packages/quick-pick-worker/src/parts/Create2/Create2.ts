import type { CommandPaletteLayout } from '../CommandPaletteScope/CommandPaletteScope.ts'
import type { QuickPickState } from '../QuickPickState/QuickPickState.ts'
import * as GetQuickPickProviderId from '../GetQuickPickProviderId/GetQuickPickProviderId.ts'
import * as InputSource from '../InputSource/InputSource.ts'
import * as MinimumSliderSize from '../MinimumSliderSize/MinimumSliderSize.ts'
import * as QuickPickOpenState from '../QuickPickOpenState/QuickPickOpenState.ts'
import * as QuickPickStates from '../QuickPickStates/QuickPickStates.ts'
import * as VirtualList from '../VirtualList/VirtualList.ts'

export const create = (
  uid: number,
  uri: string,
  listItemHeight: number,
  x: number,
  y: number,
  width: number,
  height: number,
  platform: number,
  args: readonly unknown[],
  _renderAllItems: boolean,
  workspaceUri: string,
  assetDir: string,
  applicationId?: string,
  commandPaletteLayout?: CommandPaletteLayout,
): void => {
  const providerId = GetQuickPickProviderId.getQuickPickProviderId(uri)
  const state: QuickPickState = {
    allowEmptyResult: false,
    applicationId,
    commandKeyBindings: {},
    commandPaletteLayout,
    cursorOffset: 0,
    height: 300,
    icons: [],
    initial: true,
    maxVisibleItems: 12,
    picks: [],
    picksPending: false,
    recentPickIds: Object.create(null),
    recentPicks: [],
    state: QuickPickOpenState.Default,
    top: 50,
    uid,
    uri,
    versionId: 0,
    warned: [],
    width: 600,
    workspaceUri,
    ...VirtualList.create({
      headerHeight: 38,
      itemHeight: listItemHeight,
      minimumSliderSize: MinimumSliderSize.minimumSliderSize,
    }),
    args,
    assetDir,
    fileIconCache: Object.create(null),
    focused: false,
    inputSource: InputSource.User,
    placeholder: '',
    platform,
    providerId,
    value: '',
  }
  QuickPickStates.set(uid, state, state)
}
