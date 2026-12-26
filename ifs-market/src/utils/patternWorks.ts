import type { StudioPattern } from '@/stores/studio'

export type SavedPatternWork = {
  id: string
  title: string
  savedAt: number
  pattern: StudioPattern
}

const storageKey = 'bead-pattern-works-v1'

export function readPatternWorks(): SavedPatternWork[] {
  try {
    const value = uni.getStorageSync(storageKey)
    return Array.isArray(value) ? value.filter(item => item?.id && item?.pattern?.cells) : []
  } catch {
    return []
  }
}

export function savePatternWork(work: SavedPatternWork): boolean {
  try {
    const works = [work, ...readPatternWorks().filter(item => item.id !== work.id)].slice(0, 30)
    uni.setStorageSync(storageKey, works)
    return true
  } catch {
    return false
  }
}

export function deletePatternWork(id: string): boolean {
  try {
    uni.setStorageSync(storageKey, readPatternWorks().filter(item => item.id !== id))
    return true
  } catch {
    return false
  }
}
