import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'quickpick.file-filter-folder'

export const test: Test = async ({ expect, FileSystem, Locator, QuickPick, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.setFiles([
    { content: '', uri: `${tmpDir}/editor.opencode/install.sh` },
    { content: '', uri: `${tmpDir}/editor.opencode/README.md` },
    { content: '', uri: `${tmpDir}/editor.other/install.sh` },
  ])
  await Workspace.setPath(tmpDir)
  await QuickPick.open()

  const rows = Locator('.QuickPickItem')
  const label = Locator('.QuickPickItemLabel')
  const description = Locator('.QuickPickItemDescription')
  const firstDescription = description.nth(0)
  const secondDescription = description.nth(1)

  await QuickPick.setValue('opencode')
  await expect(rows).toHaveCount(2)
  await expect(firstDescription).toHaveText('editor.opencode')
  await expect(secondDescription).toHaveText('editor.opencode')

  await QuickPick.setValue('open')
  await QuickPick.setValue('open install')
  await expect(rows).toHaveCount(1)
  await expect(label).toHaveText('install.sh')
  await expect(description).toHaveText('editor.opencode')
}
