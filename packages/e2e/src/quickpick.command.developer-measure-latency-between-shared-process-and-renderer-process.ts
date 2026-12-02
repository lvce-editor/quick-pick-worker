import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'quickpick.command.developer-measure-latency-between-shared-process-and-renderer-process'

export const skip = 1

export const test: Test = async ({ expect, FileSystem, Locator, QuickPick, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await Workspace.setPath(tmpDir)
  await QuickPick.executeCommand('>Developer: Measure Latency Between Shared Process and Renderer Process')

  // act
  await QuickPick.selectIndex(0)

  // assert
  const quickPick = Locator('.QuickPick')
  await expect(quickPick).toBeHidden()
}
