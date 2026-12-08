/**
 * test/setup.ts —— 每个测试文件运行前都会先执行这里（在 vite.config.ts 的 test.setupFiles 里配置）
 */
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// 给 expect 增加 DOM 相关的断言，例如：
//   expect(按钮).toBeDisabled()
//   expect(元素).toBeInTheDocument()
//   expect(元素).toHaveTextContent('xxx')
import '@testing-library/jest-dom/vitest'

// 每个测试结束后卸载渲染的组件、清空 document.body，保证下一个测试从干净的页面开始
afterEach(() => {
  cleanup()
})
