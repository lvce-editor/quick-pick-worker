import type { StateTuple } from '@lvce-editor/viewlet-registry'
import * as ViewletRegistry from '@lvce-editor/viewlet-registry'
import type { QuickPickState } from '../QuickPickState/QuickPickState.ts'

const registry = ViewletRegistry.create<QuickPickState>()

export const { clear, dispose, get, getCommandIds, registerCommands, set, wrapAsyncCommand, wrapCommand } = registry

// The registry has no entry for unknown uids or quick picks disposed while loading.
export const getIfExists = (uid: number): StateTuple<QuickPickState> | undefined => registry.get(uid)
