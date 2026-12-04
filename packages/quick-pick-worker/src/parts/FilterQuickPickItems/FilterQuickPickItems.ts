import type { ProtoVisibleItem } from '../ProtoVisibleItem/ProtoVisibleItem.ts'
import { emptyMatches } from '../EmptyMatches/EmptyMatches.ts'
import * as FilterQuickPickItem from '../FilterQuickPickItem/FilterQuickPickItem.ts'
import * as QuickPickEntryId from '../QuickPickEntryId/QuickPickEntryId.ts'
import * as RankCommandPicks from '../RankCommandPicks/RankCommandPicks.ts'

const matchFilePath = (item: ProtoVisibleItem, folderTerms: readonly string[], lastTerm: string): ProtoVisibleItem | undefined => {
  const directory = item.description.toLowerCase()
  let offset = 0
  for (const term of folderTerms) {
    const index = directory.indexOf(term, offset)
    if (index === -1) {
      return undefined
    }
    offset = index + term.length
  }
  if (folderTerms.length > 0) {
    const matches = FilterQuickPickItem.filterQuickPickItem(lastTerm, item.label)
    if (matches.length > 0) {
      return { ...item, matches }
    }
  }
  if (directory.includes(lastTerm.toLowerCase(), offset)) {
    return { ...item, matches: emptyMatches }
  }
  return undefined
}

export const filterQuickPickItems = (items: readonly ProtoVisibleItem[], value: string, providerId?: number): readonly ProtoVisibleItem[] => {
  const searchFiles = providerId === QuickPickEntryId.File
  const query = searchFiles ? value.trim() : value
  if (!query) {
    return items
  }
  const terms = searchFiles ? query.split(/\s+/) : []
  const lastTerm = terms.pop() ?? ''
  const folderTerms = terms.map((term) => term.toLowerCase())
  const results: ProtoVisibleItem[] = []
  const pathResults: ProtoVisibleItem[] = []
  for (const item of items) {
    const matches = FilterQuickPickItem.filterQuickPickItem(query, item.label)
    if (matches.length > 0) {
      results.push({ ...item, matches })
    } else if (searchFiles && item.description) {
      const pathMatch = matchFilePath(item, folderTerms, lastTerm)
      if (pathMatch) {
        pathResults.push(pathMatch)
      }
    }
  }
  if (providerId === QuickPickEntryId.Commands) {
    return RankCommandPicks.rankCommandPicks(results, query)
  }
  return pathResults.length > 0 ? [...results, ...pathResults] : results
}
