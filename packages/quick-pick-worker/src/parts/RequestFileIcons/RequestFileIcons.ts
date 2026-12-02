import { IconThemeWorker } from '@lvce-editor/rpc-registry'
import type { IconRequest } from '../IconRequest/IconRequest.ts'
import * as DirentType from '../DirentType/DirentType.ts'

export const requestFileIcons = async (requests: readonly IconRequest[]): Promise<readonly string[]> => {
  const namedRequests = requests.filter((request) => request.name)
  if (namedRequests.length === 0) {
    return requests.map(() => '')
  }
  const icons = await IconThemeWorker.getIcons(namedRequests.map(({ name, type }) => ({ name, type: type === DirentType.File ? 1 : 2 })))
  let iconIndex = 0
  return requests.map((request) => (request.name ? icons[iconIndex++] : ''))
}
