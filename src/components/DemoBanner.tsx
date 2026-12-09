/**
 * デモモード告知バナー
 *
 * - IS_DEMO が false のときは何も描画しない（本番に影響ゼロ）
 * - 「データをリセット」でシードデータに戻す
 * - GitHub リンクを右端に配置
 */
import { useState } from 'react'
import { IS_DEMO } from '../hooks/useDemoStore'

interface DemoBannerProps {
  onReset: () => void
}

export function DemoBanner({ onReset }: DemoBannerProps) {
  if (!IS_DEMO) return null

  return <DemoBannerInner onReset={onReset} />
}

function DemoBannerInner({ onReset }: DemoBannerProps) {
  const [confirming, setConfirming] = useState(false)

  const handleResetClick = () => {
    if (confirming) {
      onReset()
      setConfirming(false)
    } else {
      setConfirming(true)
    }
  }

  return (
    <div className="bg-indigo-600 text-white px-3 py-1.5 flex items-center gap-2 text-xs shrink-0 flex-wrap">
      {/* 左: 説明テキスト */}
      <span className="font-bold shrink-0">🎪 デモ</span>
      <span className="text-indigo-200 min-w-0">
        データはこのブラウザのみに保存されます。操作はすべて試せます。
      </span>

      {/* 右: ボタン群 */}
      <div className="ml-auto flex items-center gap-2 shrink-0">
        {/* リセットボタン（2段階確認） */}
        <button
          type="button"
          onClick={handleResetClick}
          onBlur={() => setConfirming(false)}
          className={`px-2.5 py-1 rounded-md font-bold transition-colors text-xs ${
            confirming
              ? 'bg-red-500 text-white animate-pulse'
              : 'bg-indigo-500 hover:bg-indigo-400 text-white'
          }`}
        >
          {confirming ? 'もう一度押すとリセット' : 'データをリセット'}
        </button>

        {/* GitHub リンク */}
        <a
          href="https://github.com/yuri-tanaka-73/2026_bunkasai_kaikei"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-500 hover:bg-indigo-400 transition-colors font-bold"
          aria-label="GitHub でソースを見る"
        >
          <GitHubIcon />
          <span>GitHub</span>
        </a>
      </div>
    </div>
  )
}

function GitHubIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="13"
      height="13"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38
        0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13
        -.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87
        2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95
        0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12
        0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27
        1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12
        .51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95
        .29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2
        0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}
