/**
 * main.tsx —— 应用入口：在这里「安装」TanStack Query
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import App from './App'
import './index.css'

/**
 * QueryClient = 整个应用共享的「缓存仓库」。
 * ⚠️ 一定要在组件外面创建（或用 useState 包一下），
 * 否则每次重新渲染都会 new 一个新仓库，缓存全丢。
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1, // 默认失败重试 3 次，练习时改成 1 次，报错能更快看到
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Provider 通过 React Context 把 queryClient 提供给所有子组件，
        子组件里的 useQuery / useMutation / useQueryClient 都依赖它 */}
    <QueryClientProvider client={queryClient}>
      <App />
      {/* 开发调试工具：页面右下角的小图标，可以看到每个 query 的状态、缓存数据。
          只在开发环境出现，生产构建会自动去掉。强烈建议打开玩一玩！ */}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </StrictMode>,
)
