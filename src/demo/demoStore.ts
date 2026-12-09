/**
 * デモモード用 localStorage 操作層
 *
 * キー: wacafe_demo_v1
 * 本番バックアップ (wacafe_backup_bunkasai2026) とは別キーなので衝突しない。
 */
import type { SharedSettings } from '../hooks/useCloudStore'
import type { Group, Inventory, Transaction } from '../types'

export const DEMO_STORAGE_KEY = 'wacafe_demo_v1'
export const DEMO_COUNTER_KEY = 'wacafe_demo_counters'

export interface DemoCounters {
  liveGroup: number
  testGroup: number
  liveTransaction: number
  testTransaction: number
}

export interface DemoState {
  shared: SharedSettings
  inventory: Inventory
  /** RawGroup 相当（summary・transactions は useDemoStore が導出する） */
  groups: Omit<Group, 'summary' | 'transactions'>[]
  transactions: Transaction[]
  pin: string
}

export function loadDemoState(): DemoState | null {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as DemoState
    // Date 文字列を Date オブジェクトに戻す
    parsed.groups = parsed.groups.map((g) => ({ ...g, createdAt: new Date(g.createdAt) }))
    parsed.transactions = parsed.transactions.map((t) => ({ ...t, createdAt: new Date(t.createdAt) }))
    return parsed
  } catch {
    return null
  }
}

export function saveDemoState(state: DemoState): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // 容量超過などでは諦める
  }
}

export function loadDemoCounters(): DemoCounters {
  try {
    const raw = localStorage.getItem(DEMO_COUNTER_KEY)
    if (!raw) return { liveGroup: 0, testGroup: 0, liveTransaction: 0, testTransaction: 0 }
    return JSON.parse(raw) as DemoCounters
  } catch {
    return { liveGroup: 0, testGroup: 0, liveTransaction: 0, testTransaction: 0 }
  }
}

export function saveDemoCounters(c: DemoCounters): void {
  try {
    localStorage.setItem(DEMO_COUNTER_KEY, JSON.stringify(c))
  } catch {}
}

export function clearDemoStorage(): void {
  try {
    localStorage.removeItem(DEMO_STORAGE_KEY)
    localStorage.removeItem(DEMO_COUNTER_KEY)
  } catch {}
}
