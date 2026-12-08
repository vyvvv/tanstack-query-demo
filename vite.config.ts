/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],

  // ===== Vitest 配置 =====
  // Vitest 直接复用 Vite 的配置（插件、别名等），所以不用像 Jest 那样再配一遍 Babel/TS 转换。
  // 这是面试里常说的「为什么 Vite 项目选 Vitest」的主要原因。
  test: {
    // 测试运行在哪种环境：'node'（默认，没有 DOM）或 'jsdom'（用 JS 模拟浏览器的 document/window）
    // 我们要渲染 React 组件，所以需要 jsdom
    environment: 'jsdom',
    // 每个测试文件运行前先执行这个文件（注册 jest-dom 的断言、每个测试后清理 DOM 等）
    setupFiles: ['./src/test/setup.ts'],
    // 每个测试结束后自动还原 vi.fn() / vi.stubGlobal() 等 mock，避免测试之间互相污染
    restoreMocks: true,
    unstubGlobals: true,
    // 覆盖率报告（npm run coverage）
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/test/**', 'src/**/*.test.{ts,tsx}'],
    },
  },
})
