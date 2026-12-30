import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import type { VisibleItem } from '../VisibleItem/VisibleItem.ts'
import * as GetQuickPickItemVirtualDom from '../GetQuickPickItemVirtualDom/GetQuickPickItemVirtualDom.ts'
import * as GetQuickPickNoResultsVirtualDom from '../GetQuickPickNoResultsVirtualDom/GetQuickPickNoResultsVirtualDom.ts'

// While picks are loading, an empty list is not a result yet, so "No Results" is not shown.
export const getQuickPickItemsVirtualDom = (visibleItems: readonly VisibleItem[], picksPending = false): readonly VirtualDomNode[] => {
  if (visibleItems.length === 0) {
    return picksPending ? [] : GetQuickPickNoResultsVirtualDom.getQuickPickNoResultsVirtualDom()
  }
  const dom = visibleItems.flatMap(GetQuickPickItemVirtualDom.getQuickPickItemVirtualDom)
  return dom
}
