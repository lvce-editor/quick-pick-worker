import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'quickpick.command-filter-whole-label-highlight'

export const test: Test = async ({ expect, Locator, QuickPick }) => {
  // arrange
  await QuickPick.open()

  // act
  await QuickPick.setValue('> File: Save without Formatting')

  // assert
  const highlight = Locator('.QuickPickItem[role="option"]').nth(0).locator('.QuickPickHighlight')
  await expect(highlight).toHaveCount(1)
  await expect(highlight).toHaveText('File: Save without Formatting')
}
