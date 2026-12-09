/**
 * デモモード用ストア
 *
 * useCloudStore と完全に同じ戻り値の型を返す。
 * Firebase / Firestore には一切接続しない。
 * 状態は localStorage (wacafe_demo_v1) に永続化する。
 * 初回起動（キーが存在しない）時に demoSeed のデータを投入する。
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_EVENT_DATES } from '../data/event'
import { ALL_PRODUCTS, DEFAULT_PRICES, KISHO_SET_KEY, REGULAR_PRODUCTS } from '../data/products'
import { buildSeedData } from '../demo/demoSeed'
import {
  clearDemoStorage,
  loadDemoCounters,
  loadDemoState,
  saveDemoCounters,
  saveDemoState,
} from '../demo/demoStore'
import { buildGroupSummary } from '../utils/summary'
import type {
  AppSettings,
  Discount,
  Group,
  Inventory,
  OperationMode,
  Product,
  SyncStatus,
  Transaction,
} from '../types'
import type { SharedSettings } from './useCloudStore'
import type { CreateGroupResult, ResetResult, StockItem, TransactionDraft } from './useCloudStore'

export const DEFAULT_PIN = '2026'

type RawGroup = Omit<Group, 'summary' | 'transactions'>

const pad3 = (n: number) => String(n).padStart(3, '0')
const fmtGroup = (mode: OperationMode, n: number) =>
  `${mode === 'test' ? 'T' : 'G'}${pad3(n)}`
const fmtTrans = (mode: OperationMode, n: number) =>
  `${mode === 'test' ? 'T-' : 'No.'}${pad3(n)}`

function buildDefaultInventory(): Inventory {
  const inv: Inventory = {}
  for (const p of ALL_PRODUCTS) inv[p.id] = { productId: p.id, stock: 0, isSoldOut: false }
  return inv
}

const DEFAULT_SHARED: SharedSettings = {
  eventDates: DEFAULT_EVENT_DATES,
  showKisho: false,
  discountEnabled: false,
  discounts: [],
  prices: DEFAULT_PRICES,
}

/** デモ用初期状態（seedまたはlocalStorageから） */
function loadInitial() {
  // localStorage に既存データがあればそれを使う
  const saved = loadDemoState()
  if (saved) {
    return {
      shared:       saved.shared,
      inventory:    saved.inventory,
      groups:       saved.groups,
      transactions: saved.transactions,
      pin:          saved.pin,
    }
  }
  // 初回 → シードデータを注入
  const { state, counters } = buildSeedData()
  saveDemoState(state)
  saveDemoCounters(counters)
  return {
    shared:       state.shared,
    inventory:    state.inventory,
    groups:       state.groups,
    transactions: state.transactions,
    pin:          state.pin,
  }
}

/** デモモードでは同期は常に "online" */
const DEMO_SYNC: SyncStatus = { state: 'online', lastSyncAt: null }

export function useDemoStore() {
  const init = useRef(loadInitial())

  const [shared,       setShared]       = useState<SharedSettings>(init.current.shared)
  const [inventory,    setInventory]    = useState<Inventory>(init.current.inventory)
  const [rawGroups,    setRawGroups]    = useState<RawGroup[]>(init.current.groups)
  const [transactions, setTransactions] = useState<Transaction[]>(init.current.transactions)
  const [adminPin,     setAdminPinState]= useState<string>(init.current.pin)

  // ── localStorage への自動保存（デバウンス 500ms）──────────
  useEffect(() => {
    const timer = setTimeout(() => {
      saveDemoState({ shared, inventory, groups: rawGroups, transactions, pin: adminPin })
    }, 500)
    return () => clearTimeout(timer)
  }, [shared, inventory, rawGroups, transactions, adminPin])

  // ── 導出データ ────────────────────────────────────────────
  const groups = useMemo<Group[]>(() => {
    const byGroup = new Map<string, Transaction[]>()
    for (const t of transactions) {
      const list = byGroup.get(t.groupId)
      if (list) list.push(t)
      else byGroup.set(t.groupId, [t])
    }
    return rawGroups.map((g) => ({
      ...g,
      summary:      buildGroupSummary(byGroup.get(g.id) ?? []),
      transactions: (byGroup.get(g.id) ?? []).map((t) => t.id),
    }))
  }, [rawGroups, transactions])

  const regularProducts = useMemo<Product[]>(
    () => REGULAR_PRODUCTS.map((p) => ({ ...p, price: shared.prices[p.id] ?? p.price })),
    [shared.prices]
  )
  const kishoSetPrice = shared.prices[KISHO_SET_KEY] ?? DEFAULT_PRICES[KISHO_SET_KEY]

  // ── 在庫 ──────────────────────────────────────────────────
  const setStock = (productId: string, stock: number) => {
    setInventory((prev) => ({
      ...prev,
      [productId]: { ...prev[productId], productId, stock: Math.max(0, Math.floor(stock)) },
    }))
  }

  const toggleSoldOut = (productId: string) => {
    setInventory((prev) => ({
      ...prev,
      [productId]: { ...prev[productId], isSoldOut: !prev[productId]?.isSoldOut },
    }))
  }

  // ── 設定 ──────────────────────────────────────────────────
  const toggleShowKisho = () =>
    setShared((prev) => ({ ...prev, showKisho: !prev.showKisho }))

  const toggleDiscountEnabled = () =>
    setShared((prev) => ({ ...prev, discountEnabled: !prev.discountEnabled }))

  const setEventDate = (key: 'day1' | 'day2', date: string) =>
    setShared((prev) => ({
      ...prev,
      eventDates: { ...prev.eventDates, [key]: date },
    }))

  const setPrice = (key: string, price: number) =>
    setShared((prev) => ({
      ...prev,
      prices: { ...prev.prices, [key]: Math.max(0, Math.floor(price)) },
    }))

  const setAdminPin = (pin: string) => setAdminPinState(pin)

  // ── 割引 ──────────────────────────────────────────────────
  const addDiscount = (name: string, amount: number) => {
    const id = `demo-disc-${Date.now()}`
    setShared((prev) => ({
      ...prev,
      discounts: [...prev.discounts, { id, name, amount }],
    }))
  }

  const removeDiscount = (discountId: string) => {
    setShared((prev) => ({
      ...prev,
      discounts: prev.discounts.filter((d) => d.id !== discountId),
    }))
  }

  const updateDiscount = (discountId: string, name: string, amount: number) => {
    setShared((prev) => ({
      ...prev,
      discounts: prev.discounts.map((d) =>
        d.id === discountId ? { ...d, name, amount } : d
      ),
    }))
  }

  // ── グループ作成（採番は localStorage カウンターで行う）────
  const createGroup = async (mode: OperationMode): Promise<CreateGroupResult> => {
    const counters = loadDemoCounters()
    const next = mode === 'test' ? ++counters.testGroup : ++counters.liveGroup
    saveDemoCounters(counters)

    const id = `demo-g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const newGroup: RawGroup = {
      id,
      groupNumber: fmtGroup(mode, next),
      mode,
      createdAt:   new Date(),
    }
    setRawGroups((prev) => [...prev, newGroup])
    return { ok: true, id }
  }

  // ── 会計保存（採番 + 在庫減算）──────────────────────────────
  const addTransaction = async (
    draft: TransactionDraft,
    stockItems: StockItem[]
  ): Promise<Transaction> => {
    const counters = loadDemoCounters()
    const next =
      draft.mode === 'test' ? ++counters.testTransaction : ++counters.liveTransaction
    saveDemoCounters(counters)

    const id = `demo-t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const saved: Transaction = {
      ...draft,
      id,
      transactionNumber: fmtTrans(draft.mode, next),
      createdAt:         new Date(),
    }

    setTransactions((prev) => [...prev, saved])

    // 在庫減算
    const merged: Record<string, number> = {}
    for (const { productId, quantity } of stockItems) {
      merged[productId] = (merged[productId] ?? 0) + quantity
    }
    setInventory((prev) => {
      const next = { ...prev }
      for (const [productId, qty] of Object.entries(merged)) {
        const cur = next[productId]
        if (cur) next[productId] = { ...cur, stock: Math.max(0, cur.stock - qty) }
      }
      return next
    })

    return saved
  }

  // ── 会計取消 ──────────────────────────────────────────────
  const cancelTransaction = (transId: string) => {
    setTransactions((prev) =>
      prev.map((t) => (t.id === transId ? { ...t, isCancelled: true } : t))
    )
  }

  // ── データ初期化（指定モードのグループ・会計を削除）─────────
  const resetData = async (mode: OperationMode): Promise<ResetResult> => {
    setRawGroups((prev) => prev.filter((g) => g.mode !== mode))
    setTransactions((prev) => prev.filter((t) => t.mode !== mode))
    // カウンターもリセット
    const counters = loadDemoCounters()
    if (mode === 'live') { counters.liveGroup = 0; counters.liveTransaction = 0 }
    else                 { counters.testGroup = 0; counters.testTransaction = 0 }
    saveDemoCounters(counters)
    return { ok: true }
  }

  // ── デモ固有: 全データをシードに戻す ───────────────────────
  const resetToSeed = () => {
    clearDemoStorage()
    const { state, counters } = buildSeedData()
    saveDemoState(state)
    saveDemoCounters(counters)
    setShared(state.shared)
    setInventory(state.inventory)
    setRawGroups(state.groups)
    setTransactions(state.transactions)
    setAdminPinState(state.pin)
  }

  return {
    shared,
    inventory,
    groups,
    transactions,
    adminPin,
    sync: DEMO_SYNC,
    regularProducts,
    kishoSetPrice,
    setStock,
    toggleSoldOut,
    toggleShowKisho,
    toggleDiscountEnabled,
    setEventDate,
    setPrice,
    setAdminPin,
    addDiscount,
    removeDiscount,
    updateDiscount,
    createGroup,
    addTransaction,
    cancelTransaction,
    resetData,
    // デモ専用
    resetToSeed,
  }
}

/** デモモード判定フラグ */
export const IS_DEMO = import.meta.env.VITE_DEMO_MODE === 'true'
