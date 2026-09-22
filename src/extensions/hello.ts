/**
 * Placeholder extension. It exists so the skeleton has one real extension to
 * register, activate, dispose, and test. Delete it when the first product
 * extension lands.
 */

import { definePlusExtension } from '../extension.ts'

export const helloExtension = definePlusExtension({
  id: 'plus.hello',
  label: { zh: '骨架占位扩展', en: 'Skeleton placeholder' },
  capability: 'placeholder',
  requiresCore: '>=0.4.0',
  activate: (host) => {
    host.log(`plus.hello activated inside StarMap Core ${host.coreVersion} (${host.locale})`)
    return () => {
      host.log('plus.hello disposed')
    }
  },
})
