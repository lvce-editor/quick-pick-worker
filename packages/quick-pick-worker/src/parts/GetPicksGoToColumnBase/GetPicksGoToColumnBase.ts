import type { ProtoVisibleItem } from '../ProtoVisibleItem/ProtoVisibleItem.ts'
import { getText } from '../GetText/GetText.ts'
import * as QuickPickStrings from '../QuickPickStrings/QuickPickStrings.ts'

export const getPicksGoToColumnBase = async (): Promise<readonly ProtoVisibleItem[]> => {
  const text = await getText()
  return [
    {
      description: '',
      direntType: 0,
      fileIcon: '',
      icon: '',
      label: QuickPickStrings.typeACharacterPositionToGoTo(text.length),
      matches: [],
      uri: '',
    },
  ]
}
