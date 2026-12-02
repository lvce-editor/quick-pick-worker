import type { ProtoVisibleItem } from '../ProtoVisibleItem/ProtoVisibleItem.ts'
import * as Assert from '../Assert/Assert.ts'

export const getPick = (items: readonly ProtoVisibleItem[], index: number): ProtoVisibleItem | undefined => {
  Assert.array(items)
  Assert.number(index)
  return items[index]
}
