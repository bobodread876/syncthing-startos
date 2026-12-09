import { VersionGraph } from '@start9labs/start-sdk'
import { current } from './current'
import { v2_1_7_2 } from './v2.1.7_2'
import { v2_1_7_1 } from './v2.1.7_1'
import { v2_1_7_0 } from './v2.1.7_0'

export const versionGraph = VersionGraph.of({
  current,
  other: [v2_1_7_0, v2_1_7_1, v2_1_7_2],
})
