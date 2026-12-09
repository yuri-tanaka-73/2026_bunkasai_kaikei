/**
 * デモモード用サンプルデータ
 *
 * - 文化祭2日間（2026-11-14 / 2026-11-15）の想定
 * - 本番グループ 20件、テストグループ 3件
 * - 本番会計 42件、テスト会計 4件
 * - 統計・時間帯グラフ・商品別販売数・割引が全て見栄えするよう構成
 * - 市販菓子セット(showKisho:true)・割引(discountEnabled:true)も有効
 */

import { DEFAULT_EVENT_DATES } from '../data/event'
import { ALL_PRODUCTS, DEFAULT_PRICES, KISHO_SET_KEY, KISHO_PRODUCTS, REGULAR_PRODUCTS } from '../data/products'
import type { SharedSettings } from '../hooks/useCloudStore'
import type { DemoCounters, DemoState } from './demoStore'
import type { Group, Inventory, KishoSet, Transaction } from '../types'

// ── 定数 ──────────────────────────────────────────────
const DAY1 = DEFAULT_EVENT_DATES.day1  // '2026-11-14'
const DAY2 = DEFAULT_EVENT_DATES.day2  // '2026-11-15'

const DISCOUNT_MATCHA_SET = 'd-matcha'
const DISCOUNT_STUDENT    = 'd-student'

const SEED_SHARED: SharedSettings = {
  eventDates: DEFAULT_EVENT_DATES,
  showKisho: true,
  discountEnabled: true,
  discounts: [
    { id: DISCOUNT_MATCHA_SET, name: 'お茶セット割',  amount: 50  },
    { id: DISCOUNT_STUDENT,    name: '学割',           amount: 100 },
  ],
  prices: { ...DEFAULT_PRICES },
}

// ── ヘルパー ──────────────────────────────────────────
let _gid = 0
let _tid = 0
function gid(): string { return `demo-g-${String(++_gid).padStart(4, '0')}` }
function tid(): string { return `demo-t-${String(++_tid).padStart(4, '0')}` }

/** YYYY-MM-DD + HH:MM を Date に変換 */
function dt(dateStr: string, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date(dateStr)
  d.setHours(h, m, 0, 0)
  return d
}

/** 市販菓子セットを1件生成（ランダム2品） */
function kishoSet(item1: string, item2: string): KishoSet {
  return { id: `ks-${Math.random().toString(36).slice(2, 7)}`, item1, item2 }
}

const K = KISHO_PRODUCTS  // [momoyama, kurimam, nyuka, matcha_manju, soba_manju]
const R = REGULAR_PRODUCTS // [matcha, nerikiri, kuzumanju, domyoji]

// ── グループ・会計ファクトリ ──────────────────────────

type TransactionInput = {
  groupId: string
  num: string
  date: string
  time: string
  matcha?: number
  nerikiri?: number
  kuzumanju?: number
  domyoji?: number
  kishoSets?: [string, string][]
  discountId?: string
  discountCount?: number
  received?: number
  mode?: 'live' | 'test'
}

function makeTrans(input: TransactionInput): Transaction {
  const {
    groupId, num, date, time,
    matcha = 0, nerikiri = 0, kuzumanju = 0, domyoji = 0,
    kishoSets: kishoInputs = [],
    discountId, discountCount = 1,
    received,
    mode = 'live',
  } = input

  const prices = DEFAULT_PRICES

  const items = [
    ...(matcha    > 0 ? [{ product: R[0], quantity: matcha    }] : []),
    ...(nerikiri  > 0 ? [{ product: R[1], quantity: nerikiri  }] : []),
    ...(kuzumanju > 0 ? [{ product: R[2], quantity: kuzumanju }] : []),
    ...(domyoji   > 0 ? [{ product: R[3], quantity: domyoji   }] : []),
  ]

  const ksets: KishoSet[] = kishoInputs.map(([i1, i2]) => kishoSet(i1, i2))
  const completeSets = ksets.length

  const regularAmount = items.reduce((s, i) => s + i.product.price * i.quantity, 0)
  const kishoSetPrice = prices[KISHO_SET_KEY]
  const kishoAmount   = completeSets * kishoSetPrice
  const subtotalAmount = regularAmount + kishoAmount

  const appliedDiscounts = discountId
    ? SEED_SHARED.discounts
        .filter((d) => d.id === discountId)
        .map((d) => ({ ...d, count: discountCount }))
    : []
  const discountAmount = appliedDiscounts.reduce((s, d) => s + d.amount * d.count, 0)
  const totalAmount    = Math.max(0, subtotalAmount - discountAmount)
  const receivedAmount = received ?? Math.ceil(totalAmount / 100) * 100  // 100円切り上げ
  const changeAmount   = receivedAmount - totalAmount

  return {
    id:               tid(),
    transactionNumber: num,
    groupId,
    items,
    kishoSets:        ksets,
    subtotalAmount,
    kishoSetPrice,
    appliedDiscounts,
    discountAmount,
    totalAmount,
    receivedAmount,
    changeAmount,
    isCancelled:      false,
    mode,
    createdAt:        dt(date, time),
  }
}

type GroupInput = {
  num: string
  date: string
  time: string
  mode?: 'live' | 'test'
}

function makeGroup(input: GroupInput): Omit<Group, 'summary' | 'transactions'> {
  return {
    id:          gid(),
    groupNumber: input.num,
    mode:        input.mode ?? 'live',
    createdAt:   dt(input.date, input.time),
  }
}

// ── サンプルデータ本体 ────────────────────────────────

export function buildSeedData(): { state: DemoState; counters: DemoCounters } {
  _gid = 0
  _tid = 0

  // グループ定義（本番20件 + テスト3件）
  const G = {
    // 1日目（2026-11-14）: 10グループ
    g01: makeGroup({ num: 'G001', date: DAY1, time: '10:02' }),
    g02: makeGroup({ num: 'G002', date: DAY1, time: '10:18' }),
    g03: makeGroup({ num: 'G003', date: DAY1, time: '10:35' }),
    g04: makeGroup({ num: 'G004', date: DAY1, time: '11:04' }),
    g05: makeGroup({ num: 'G005', date: DAY1, time: '11:22' }),
    g06: makeGroup({ num: 'G006', date: DAY1, time: '11:48' }),
    g07: makeGroup({ num: 'G007', date: DAY1, time: '12:10' }),
    g08: makeGroup({ num: 'G008', date: DAY1, time: '13:05' }),
    g09: makeGroup({ num: 'G009', date: DAY1, time: '13:40' }),
    g10: makeGroup({ num: 'G010', date: DAY1, time: '14:20' }),
    // 2日目（2026-11-15）: 10グループ
    g11: makeGroup({ num: 'G011', date: DAY2, time: '10:08' }),
    g12: makeGroup({ num: 'G012', date: DAY2, time: '10:30' }),
    g13: makeGroup({ num: 'G013', date: DAY2, time: '11:00' }),
    g14: makeGroup({ num: 'G014', date: DAY2, time: '11:35' }),
    g15: makeGroup({ num: 'G015', date: DAY2, time: '12:00' }),
    g16: makeGroup({ num: 'G016', date: DAY2, time: '12:28' }),
    g17: makeGroup({ num: 'G017', date: DAY2, time: '13:10' }),
    g18: makeGroup({ num: 'G018', date: DAY2, time: '13:50' }),
    g19: makeGroup({ num: 'G019', date: DAY2, time: '14:15' }),
    g20: makeGroup({ num: 'G020', date: DAY2, time: '14:55' }),
    // テスト
    t01: makeGroup({ num: 'T001', date: DAY1, time: '09:05', mode: 'test' }),
    t02: makeGroup({ num: 'T002', date: DAY1, time: '09:12', mode: 'test' }),
    t03: makeGroup({ num: 'T003', date: DAY2, time: '09:08', mode: 'test' }),
  }

  const groups = Object.values(G)

  // 会計履歴（本番42件 + テスト4件）
  // ── 1日目 ──────────────────────────────────────────
  const transactions: Transaction[] = [
    // G001: 2人家族、抹茶メイン、市販セット付き
    makeTrans({ groupId: G.g01.id, num: 'No.001', date: DAY1, time: '10:05', matcha: 2, nerikiri: 1 }),
    makeTrans({ groupId: G.g01.id, num: 'No.002', date: DAY1, time: '10:08', matcha: 1, kishoSets: [[K[0].id, K[1].id]] }),

    // G002: 1人、割引あり
    makeTrans({ groupId: G.g02.id, num: 'No.003', date: DAY1, time: '10:22', nerikiri: 2, discountId: DISCOUNT_MATCHA_SET }),

    // G003: 大人数グループ、全種類
    makeTrans({ groupId: G.g03.id, num: 'No.004', date: DAY1, time: '10:38', matcha: 2, nerikiri: 2, kuzumanju: 1, domyoji: 1 }),
    makeTrans({ groupId: G.g03.id, num: 'No.005', date: DAY1, time: '10:42', kishoSets: [[K[2].id, K[3].id], [K[0].id, K[4].id]] }),

    // G004: 昼前ピーク前
    makeTrans({ groupId: G.g04.id, num: 'No.006', date: DAY1, time: '11:07', matcha: 1, domyoji: 1 }),
    makeTrans({ groupId: G.g04.id, num: 'No.007', date: DAY1, time: '11:10', kuzumanju: 2, discountId: DISCOUNT_STUDENT }),

    // G005: 市販セット多め
    makeTrans({ groupId: G.g05.id, num: 'No.008', date: DAY1, time: '11:25', matcha: 1, kishoSets: [[K[1].id, K[2].id]] }),
    makeTrans({ groupId: G.g05.id, num: 'No.009', date: DAY1, time: '11:28', kishoSets: [[K[0].id, K[3].id], [K[4].id, K[1].id]] }),

    // G006: ランチ前ピーク
    makeTrans({ groupId: G.g06.id, num: 'No.010', date: DAY1, time: '11:50', nerikiri: 3, domyoji: 1 }),
    makeTrans({ groupId: G.g06.id, num: 'No.011', date: DAY1, time: '11:53', matcha: 2, nerikiri: 1, discountId: DISCOUNT_MATCHA_SET, discountCount: 2 }),

    // G007: 昼ピーク
    makeTrans({ groupId: G.g07.id, num: 'No.012', date: DAY1, time: '12:13', matcha: 2, kuzumanju: 2 }),
    makeTrans({ groupId: G.g07.id, num: 'No.013', date: DAY1, time: '12:16', nerikiri: 1, domyoji: 2, kishoSets: [[K[0].id, K[2].id]] }),
    makeTrans({ groupId: G.g07.id, num: 'No.014', date: DAY1, time: '12:20', matcha: 1, discountId: DISCOUNT_STUDENT }),

    // G008: 午後 – 1件取消あり
    makeTrans({ groupId: G.g08.id, num: 'No.015', date: DAY1, time: '13:08', kuzumanju: 2, domyoji: 1 }),
    {
      ...makeTrans({ groupId: G.g08.id, num: 'No.016', date: DAY1, time: '13:11', matcha: 1 }),
      isCancelled: true,
    },
    makeTrans({ groupId: G.g08.id, num: 'No.017', date: DAY1, time: '13:15', matcha: 1, nerikiri: 1, kishoSets: [[K[3].id, K[4].id]] }),

    // G009: 閉店2時間前
    makeTrans({ groupId: G.g09.id, num: 'No.018', date: DAY1, time: '13:42', domyoji: 2, discountId: DISCOUNT_MATCHA_SET }),
    makeTrans({ groupId: G.g09.id, num: 'No.019', date: DAY1, time: '13:46', matcha: 1, kuzumanju: 1 }),

    // G010: 午後遅め
    makeTrans({ groupId: G.g10.id, num: 'No.020', date: DAY1, time: '14:22', matcha: 2, nerikiri: 1, kishoSets: [[K[1].id, K[0].id]] }),
    makeTrans({ groupId: G.g10.id, num: 'No.021', date: DAY1, time: '14:25', kuzumanju: 1, domyoji: 1 }),

    // ── 2日目 ──────────────────────────────────────────
    // G011: 朝一番、市販セット試し
    makeTrans({ groupId: G.g11.id, num: 'No.022', date: DAY2, time: '10:10', matcha: 2, nerikiri: 1 }),
    makeTrans({ groupId: G.g11.id, num: 'No.023', date: DAY2, time: '10:14', kishoSets: [[K[0].id, K[1].id], [K[2].id, K[0].id]] }),

    // G012: 2日目も割引活用
    makeTrans({ groupId: G.g12.id, num: 'No.024', date: DAY2, time: '10:33', nerikiri: 2, discountId: DISCOUNT_STUDENT }),
    makeTrans({ groupId: G.g12.id, num: 'No.025', date: DAY2, time: '10:36', matcha: 1, domyoji: 1 }),

    // G013: 2日目ピーク前
    makeTrans({ groupId: G.g13.id, num: 'No.026', date: DAY2, time: '11:02', matcha: 1, nerikiri: 1, kuzumanju: 1 }),
    makeTrans({ groupId: G.g13.id, num: 'No.027', date: DAY2, time: '11:06', domyoji: 2, kishoSets: [[K[4].id, K[2].id]] }),

    // G014: 昼前ピーク
    makeTrans({ groupId: G.g14.id, num: 'No.028', date: DAY2, time: '11:37', matcha: 3, discountId: DISCOUNT_MATCHA_SET, discountCount: 2 }),
    makeTrans({ groupId: G.g14.id, num: 'No.029', date: DAY2, time: '11:40', nerikiri: 2, kuzumanju: 1 }),

    // G015: 昼ピーク最高潮
    makeTrans({ groupId: G.g15.id, num: 'No.030', date: DAY2, time: '12:03', matcha: 2, nerikiri: 2, kishoSets: [[K[0].id, K[3].id]] }),
    makeTrans({ groupId: G.g15.id, num: 'No.031', date: DAY2, time: '12:06', kuzumanju: 2, domyoji: 2, discountId: DISCOUNT_STUDENT }),
    makeTrans({ groupId: G.g15.id, num: 'No.032', date: DAY2, time: '12:10', matcha: 1, kishoSets: [[K[1].id, K[4].id]] }),

    // G016: 昼過ぎ
    makeTrans({ groupId: G.g16.id, num: 'No.033', date: DAY2, time: '12:30', nerikiri: 3, domyoji: 1 }),
    makeTrans({ groupId: G.g16.id, num: 'No.034', date: DAY2, time: '12:34', matcha: 2, kishoSets: [[K[3].id, K[2].id]] }),

    // G017: 午後
    makeTrans({ groupId: G.g17.id, num: 'No.035', date: DAY2, time: '13:12', kuzumanju: 2, discountId: DISCOUNT_MATCHA_SET }),
    makeTrans({ groupId: G.g17.id, num: 'No.036', date: DAY2, time: '13:16', matcha: 1, domyoji: 1, kishoSets: [[K[0].id, K[1].id]] }),

    // G018: 午後後半
    makeTrans({ groupId: G.g18.id, num: 'No.037', date: DAY2, time: '13:52', nerikiri: 1, kuzumanju: 1, domyoji: 1 }),
    makeTrans({ groupId: G.g18.id, num: 'No.038', date: DAY2, time: '13:55', matcha: 2, discountId: DISCOUNT_STUDENT }),

    // G019: 閉店前
    makeTrans({ groupId: G.g19.id, num: 'No.039', date: DAY2, time: '14:17', matcha: 1, nerikiri: 1, kishoSets: [[K[2].id, K[4].id]] }),
    makeTrans({ groupId: G.g19.id, num: 'No.040', date: DAY2, time: '14:20', domyoji: 2 }),

    // G020: ラスト
    makeTrans({ groupId: G.g20.id, num: 'No.041', date: DAY2, time: '14:57', matcha: 1, kuzumanju: 1 }),
    makeTrans({ groupId: G.g20.id, num: 'No.042', date: DAY2, time: '15:00', nerikiri: 1, kishoSets: [[K[0].id, K[3].id]] }),

    // ── テスト会計 ──────────────────────────────────────
    makeTrans({ groupId: G.t01.id, num: 'T-001', date: DAY1, time: '09:06', matcha: 1, mode: 'test' }),
    makeTrans({ groupId: G.t01.id, num: 'T-002', date: DAY1, time: '09:08', nerikiri: 1, kishoSets: [[K[0].id, K[1].id]], mode: 'test' }),
    makeTrans({ groupId: G.t02.id, num: 'T-003', date: DAY1, time: '09:14', kuzumanju: 1, domyoji: 1, mode: 'test' }),
    makeTrans({ groupId: G.t03.id, num: 'T-004', date: DAY2, time: '09:10', matcha: 2, discountId: DISCOUNT_STUDENT, mode: 'test' }),
  ]

  // ── 在庫（開始時 20個設定 + 売れた分だけ減算）──────────
  const sold: Record<string, number> = {}
  for (const t of transactions) {
    if (t.isCancelled || t.mode === 'test') continue
    for (const item of t.items) {
      sold[item.product.id] = (sold[item.product.id] ?? 0) + item.quantity
    }
    for (const set of t.kishoSets) {
      if (set.item1) sold[set.item1] = (sold[set.item1] ?? 0) + 1
      if (set.item2) sold[set.item2] = (sold[set.item2] ?? 0) + 1
    }
  }

  const INITIAL_STOCK: Record<string, number> = {
    matcha: 50, nerikiri: 50, kuzumanju: 40, domyoji: 40,
    momoyama: 30, kurimam: 30, nyuka: 30, matcha_manju: 30, soba_manju: 30,
  }

  const inventory: Inventory = {}
  for (const p of ALL_PRODUCTS) {
    const stock = Math.max(0, (INITIAL_STOCK[p.id] ?? 20) - (sold[p.id] ?? 0))
    inventory[p.id] = { productId: p.id, stock, isSoldOut: false }
  }

  const state: DemoState = {
    shared: SEED_SHARED,
    inventory,
    groups,
    transactions,
    pin: '2026',
  }

  const counters: DemoCounters = {
    liveGroup:        20,
    testGroup:        3,
    liveTransaction:  42,
    testTransaction:  4,
  }

  return { state, counters }
}
