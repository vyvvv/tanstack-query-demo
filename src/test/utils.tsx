/**
 * test/utils.tsx —— 测试用的小工具
 *
 * 为什么需要它？
 * 组件里用了 useQuery / useMutation，它们必须在 <QueryClientProvider> 里面才能工作。
 * 所以测试时要先「包一层 Provider」再渲染。
 *
 * ⚠️ 关键点（面试常问）：每个测试都 new 一个全新的 QueryClient！
 * 否则上一个测试的缓存会留到下一个测试，测试结果就互相影响了。
 */
import type { ReactNode } from 'react'
import { render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      // 测试里关掉重试：默认失败会重试 3 次（还带延迟），测试会变得很慢甚至超时
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

/** 生成一个 wrapper，给 renderHook 用 */
export function createWrapper(queryClient = createTestQueryClient()) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

/** 代替 RTL 的 render：自动包上 QueryClientProvider */
export function renderWithClient(ui: ReactNode, queryClient = createTestQueryClient()) {
  return { queryClient, ...render(ui, { wrapper: createWrapper(queryClient) }) }
}
