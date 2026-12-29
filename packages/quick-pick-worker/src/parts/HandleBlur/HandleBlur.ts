import type { CustomQuickPickOptions } from '../CustomQuickPickOptions/CustomQuickPickOptions.ts'
import type { QuickPickState } from '../QuickPickState/QuickPickState.ts'
import * as CloseWidget from '../CloseWidget/CloseWidget.ts'
import * as QuickPickEntryId from '../QuickPickEntryId/QuickPickEntryId.ts'
import * as ResolveCancelCallback from '../ResolveCancelCallback/ResolveCancelCallback.ts'

export const handleBlur = async (state: QuickPickState): Promise<QuickPickState> => {
  const { args, providerId, uid } = state
  if (providerId === QuickPickEntryId.Custom) {
    const options = args.at(-1) as CustomQuickPickOptions | undefined
    if (!options?.executeItemCommand) {
      await ResolveCancelCallback.resolveCancelCallback(args)
    }
  }
  await CloseWidget.closeWidget(uid)
  return state
}
