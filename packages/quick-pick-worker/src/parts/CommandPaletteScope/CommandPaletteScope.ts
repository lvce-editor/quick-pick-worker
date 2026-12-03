export type CommandPaletteLayout = 'board' | 'chat' | 'ide'
export type CommandPaletteScope = CommandPaletteLayout | 'global'

const layoutCommands = new Set([
  'ext.chat2.showAiNativeLayout',
  'ext.chat2.showBoardLayout',
  'ext.chat2.showIdeLayout',
  'ext.chat2.toggleAiNativeLayout',
])

const ideCommandGroups = new Set([
  'Debug',
  'DebugConsole',
  'Editor',
  'EditorText',
  'Explorer',
  'Git',
  'MainArea',
  'Output',
  'Panel',
  'Problems',
  'RunAndDebug',
  'Search',
  'SourceControl',
  'StatusBar',
  'Tasks',
  'Terminal',
  'devcontainer',
  'eslint',
  'git',
  'notebook',
])

const ideCommands = new Set([
  'Focus.Extensions',
  'Focus.debugAndRun',
  'Focus.debugConsole',
  'Focus.explorer',
  'Focus.nextTerminal',
  'Focus.output',
  'Focus.previousTerminal',
  'Focus.problems',
  'Focus.search',
  'Focus.sourceControl',
  'Focus.statusBar',
  'Focus.terminal',
  'Focus.titleBar',
  'Layout.closeChat',
  'Layout.hidePreview',
  'Layout.hideSecondaryPreview',
  'Layout.hideSecondarySideBar',
  'Layout.maximizePanel',
  'Layout.openChat',
  'Layout.showPreview',
  'Layout.showSecondaryPreview',
  'Layout.showSecondarySideBar',
  'Layout.toggleMenuBar',
  'Layout.togglePanel',
  'Layout.togglePreview',
  'Layout.toggleSecondaryPreview',
  'Layout.toggleSideBar',
  'Layout.toggleSideBarPosition',
  'Layout.toggleStatusBar',
  'Layout.unmaximizePanel',
  'Main.CloseEditor',
  'Main.closeAllEditors',
  'Main.openKeyBindings',
  'Main.reopenEditorWith',
  'Main.saveWithoutFormatting',
  'Main.splitDown',
  'Main.splitLeft',
  'Main.splitRight',
  'Main.splitUp',
  'Preview.toggleOrientation',
  'QuickPick.changeLanguageMode',
])

const scopes: readonly unknown[] = ['board', 'chat', 'global', 'ide']

export const isCommandPaletteScope = (scope: unknown): scope is CommandPaletteScope => scopes.includes(scope)

const getDefaultScope = (id: string): CommandPaletteScope => {
  if (layoutCommands.has(id)) {
    return 'global'
  }
  if (id.startsWith('ext.chat2.') || id.startsWith('ext.codex.')) {
    return 'chat'
  }
  const commandId = id.startsWith('ext.') ? id.slice(4) : id
  const separator = commandId.indexOf('.')
  const isIdeCommand = ideCommands.has(commandId) || (separator !== -1 && ideCommandGroups.has(commandId.slice(0, separator)))
  return isIdeCommand ? 'ide' : 'global'
}

export const isVisibleInLayout = (item: { readonly id?: unknown; readonly paletteScope?: unknown }, layout: CommandPaletteLayout): boolean => {
  const defaultScope = typeof item.id === 'string' ? getDefaultScope(item.id) : 'global'
  const scope = isCommandPaletteScope(item.paletteScope) ? item.paletteScope : defaultScope
  // The IDE also hosts the chat sidebar and Codex sessions.
  return scope === 'global' || scope === layout || (layout === 'ide' && scope === 'chat')
}
