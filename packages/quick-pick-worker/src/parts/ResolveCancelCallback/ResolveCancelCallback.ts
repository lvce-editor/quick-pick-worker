import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { CustomQuickPickOptions } from '../CustomQuickPickOptions/CustomQuickPickOptions.ts'
import * as QuickPickCallbacks from '../QuickPickCallbacks/QuickPickCallbacks.ts'

const getCancelResult = (args: readonly unknown[]): unknown => {
  const last = args.at(-1)
  if (last && typeof last === 'object' && 'mode' in last && last.mode === 'quickPick') {
    return undefined
  }
  return {
    canceled: true,
    inputValue: '',
  }
}

// Resolves the pending showQuickPick/custom callback with a cancel result.
// Worker-owned callbacks resolve locally; renderer-owned callbacks are sent to the renderer.
export const resolveCancelCallback = async (args: readonly unknown[]): Promise<void> => {
  const options = args.at(-1) as CustomQuickPickOptions | undefined
  const resolveId = args[2]
  const result = getCancelResult(args)
  if (options?.callbackOwner === 'quickPickWorker') {
    if (typeof resolveId !== 'number') {
      throw new TypeError('expected resolve id to be a number')
    }
    QuickPickCallbacks.executeCallback(resolveId, result)
  } else {
    await RendererWorker.invoke('QuickPick.executeCallback', resolveId, result)
  }
}
