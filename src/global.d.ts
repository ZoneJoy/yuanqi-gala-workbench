import type {
  LoadStateResult,
  PersistedState,
  PickMediaResult,
  SaveStateResult,
} from './persistence'
import type { YuanqiAudienceApi } from './audience'

export {}

declare global {
  interface OpenNeteaseResult {
    ok: boolean
    error?: string
    path?: string
  }

  interface YuanqiPersistenceApi {
    loadState: () => Promise<LoadStateResult>
    saveState: (state: PersistedState, revision: number) => Promise<SaveStateResult>
    saveStateSync: (state: PersistedState, revision: number) => SaveStateResult
    pickMedia: () => Promise<PickMediaResult>
  }

  interface Window {
    yuanqiDesktop?: {
      isDesktop: true
      windowControl: (action: 'minimize' | 'maximize' | 'close') => void
      persistence: YuanqiPersistenceApi
      audience: YuanqiAudienceApi
      netease: {
        open: () => Promise<OpenNeteaseResult>
      }
    }
  }
}
