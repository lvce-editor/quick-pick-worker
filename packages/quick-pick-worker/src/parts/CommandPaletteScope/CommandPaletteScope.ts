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

// Process, cache and profiling tools target the IDE workbench, not the board.
const developerCommandGroups = new Set(['ContentTracing', 'DebugSharedProcess', 'Developer', 'RebuildNodePty'])

const developerLabelPrefix = 'Developer:'

const scopes: readonly unknown[] = ['board', 'chat', 'global', 'ide']

export const isCommandPaletteScope = (scope: unknown): scope is CommandPaletteScope => scopes.includes(scope)

const getCommandId = (id: string): string => (id.startsWith('ext.') ? id.slice(4) : id)

const getCommandGroup = (commandId: string): string => {
  const separator = commandId.indexOf('.')
  return separator === -1 ? '' : commandId.slice(0, separator)
}

const isDeveloperCommand = (item: { readonly id?: unknown; readonly label?: unknown }): boolean => {
  if (typeof item.label === 'string' && item.label.startsWith(developerLabelPrefix)) {
    return true
  }
  return typeof item.id === 'string' && developerCommandGroups.has(getCommandGroup(getCommandId(item.id)))
}

const getDefaultScope = (id: string): CommandPaletteScope => {
  if (layoutCommands.has(id)) {
    return 'global'
  }
  if (id.startsWith('ext.chat2.') || id.startsWith('ext.codex.')) {
    return 'chat'
  }
  const commandId = getCommandId(id)
  const isIdeCommand = ideCommands.has(commandId) || ideCommandGroups.has(getCommandGroup(commandId))
  return isIdeCommand ? 'ide' : 'global'
}

// The IDE also hosts the chat sidebar and Codex sessions.
const isScopeVisible = (scope: CommandPaletteScope, layout: CommandPaletteLayout): boolean => {
  return scope === 'global' || scope === layout || (layout === 'ide' && scope === 'chat')
}

export const isVisibleInLayout = (
  item: { readonly id?: unknown; readonly label?: unknown; readonly paletteScope?: unknown },
  layout: CommandPaletteLayout,
): boolean => {
  if (isCommandPaletteScope(item.paletteScope)) {
    return isScopeVisible(item.paletteScope, layout)
  }
  if (layout === 'board' && isDeveloperCommand(item)) {
    return false
  }
  const scope = typeof item.id === 'string' ? getDefaultScope(item.id) : 'global'
  return isScopeVisible(scope, layout)
}
