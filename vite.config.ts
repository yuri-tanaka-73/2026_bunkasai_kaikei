import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // GitHub Pages デプロイ時は /リポジトリ名/ をベースパスに設定する
  const base = env.VITE_DEMO_MODE === 'true' ? '/2026_bunkasai_kaikei/' : '/'
  return {
    base,
    plugins: [react(), tailwindcss()],
  }
})
