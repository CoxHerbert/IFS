import { defineStore } from 'pinia'
import { marketApi } from '@/api/market'
import type { DialCodeOption, DictOption } from '@/types/market'

const KIND_DICT_CACHE = 'market-kind-dict'
const DIAL_CODE_DICT_CACHE = 'market-phone-dial-code-dict'
const fallbackKinds: DictOption[] = [{ label: '供给', value: 'supply', tag: 'blue' }, { label: '需求', value: 'demand', tag: 'orange' }]
const fallbackDialCodes: DialCodeOption[] = [{ label: '+86', value: '86' }, { label: '+852', value: '852' }, { label: '+853', value: '853' }, { label: '+886', value: '886' }, { label: '+1', value: '1' }, { label: '+44', value: '44' }, { label: '+65', value: '65' }, { label: '+61', value: '61' }, { label: '+971', value: '971' }]

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {}
}

function listFrom(payload: unknown): Record<string, unknown>[] {
  const root = asRecord(payload)
  const data = asRecord(root.data)
  if (Array.isArray(payload)) return payload
  const list = root.rows || data.rows || root.data || []
  return Array.isArray(list) ? list.map(asRecord) : []
}

function readCachedList<T>(key: string, fallback: T[]): T[] {
  const cached: unknown = uni.getStorageSync(key)
  return Array.isArray(cached) && cached.length ? cached as T[] : fallback
}

export const usePreferencesStore = defineStore('market-preferences', {
  state: () => ({
    kindOptions: readCachedList(KIND_DICT_CACHE, fallbackKinds) as DictOption[],
    dialCodes: readCachedList(DIAL_CODE_DICT_CACHE, fallbackDialCodes) as DialCodeOption[],
    kindLoading: null as Promise<DictOption[]> | null,
    dialCodeLoading: null as Promise<DialCodeOption[]> | null
  }),
  actions: {
    async loadKindDict(force = false): Promise<DictOption[]> {
      if (this.kindLoading && !force) return this.kindLoading
      this.kindLoading = marketApi.kinds().then(payload => {
        const values = listFrom(payload).map(item => ({
          label: String(item.dictLabel ?? item.dict_label ?? item.label ?? ''),
          value: String(item.dictValue ?? item.dict_value ?? item.value ?? ''),
          tag: String(item.listClass ?? item.list_class ?? item.tag ?? ''),
          remark: String(item.remark || '')
        })).filter(item => item.value && item.label)
        if (values.length) {
          this.kindOptions = values
          uni.setStorageSync(KIND_DICT_CACHE, values)
        }
        return this.kindOptions
      }).catch(() => {
        this.kindLoading = null
        return this.kindOptions.length ? this.kindOptions : fallbackKinds
      })
      return this.kindLoading
    },
    async loadDialCodeDict(force = false): Promise<DialCodeOption[]> {
      if (this.dialCodeLoading && !force) return this.dialCodeLoading
      this.dialCodeLoading = marketApi.phoneCodes().then(payload => {
        const values = listFrom(payload).map(item => ({
          label: String(item.dictLabel ?? item.dict_label ?? item.label ?? ''),
          value: String(item.dictValue ?? item.dict_value ?? item.value ?? '').replace(/^\+/, '')
        })).filter(item => item.label && item.value)
        if (values.length) {
          this.dialCodes = values
          uni.setStorageSync(DIAL_CODE_DICT_CACHE, values)
        }
        return this.dialCodes
      }).catch(() => {
        this.dialCodeLoading = null
        return this.dialCodes.length ? this.dialCodes : fallbackDialCodes
      })
      return this.dialCodeLoading
    },
    kindLabel(value: unknown): string {
      return this.kindOptions.find(item => String(item.value) === String(value))?.label ?? String(value ?? '')
    }
  }
})

