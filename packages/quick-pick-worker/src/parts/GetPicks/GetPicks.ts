import type { CommandPaletteLayout } from '../CommandPaletteScope/CommandPaletteScope.ts'
import type { ProtoVisibleItem } from '../ProtoVisibleItem/ProtoVisibleItem.ts'
import * as QuickPickEntries from '../QuickPickEntries/QuickPickEntries.ts'

interface PickContext {
  readonly applicationId?: string
  readonly assetDir: string
  readonly commandPaletteLayout?: CommandPaletteLayout
  readonly platform: number
}

export interface IGetPicks {
  (value: string, args: readonly unknown[], context: PickContext): Promise<readonly ProtoVisibleItem[]>
}

export const getPicks = (id: number, searchValue: string, args: readonly unknown[], context: PickContext): Promise<readonly ProtoVisibleItem[]> => {
  const fn = QuickPickEntries.getPicks(id)
  return fn(searchValue, args, context)
}
