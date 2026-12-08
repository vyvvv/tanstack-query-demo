/**
 * hooks/usePosts.ts —— 把 TanStack Query 的用法封装成自定义 Hook
 *
 * 为什么要封装？
 *  1. 组件里只写 `const { data } = usePosts()`，不用关心 queryKey 怎么拼。
 *  2. queryKey 集中管理，避免不同地方写错导致缓存对不上。
 *  3. 真实项目（比如岗位描述里的 React + TanStack Query + Hono）基本都是这种分层：
 *     api 层（请求） → hooks 层（Query 封装） → 组件层（UI）。
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createPost, fetchPosts, type NewPost, type Post } from '../api/posts'

/**
 * ===== Query Key 工厂 =====
 * queryKey 是缓存的「身份证」：同一个 key = 同一份缓存。
 * key 是一个数组，TanStack Query 会对它做深比较（不是比较引用）。
 * 例如 ['posts', 'list'] 和 ['posts', 'detail', 1] 都以 'posts' 开头，
 * 调用 invalidateQueries({ queryKey: ['posts'] }) 会同时让它们都失效（前缀匹配）。
 */
export const postKeys = {
  all: ['posts'] as const,
  list: () => [...postKeys.all, 'list'] as const,
}

/**
 * ===== useQuery：读数据 =====
 * 它会自动帮你做：
 *  - 请求 + loading / error / success 状态管理
 *  - 缓存（相同 key 的组件共享一份数据，不会重复请求）
 *  - 失败自动重试（默认 3 次）
 *  - 窗口重新聚焦时自动刷新（refetchOnWindowFocus，默认开启）
 *  - 请求去重（两个组件同时挂载只发一次请求）
 */
export function usePosts() {
  return useQuery({
    queryKey: postKeys.list(),
    queryFn: fetchPosts,
    // staleTime：数据多久内算「新鲜」。新鲜期内不会自动重新请求。
    // 默认是 0，即数据一拿到就立刻变「陈旧」，任何触发条件（挂载、聚焦）都会后台刷新。
    staleTime: 30 * 1000, // 30 秒
    // gcTime（v4 叫 cacheTime）：没有组件使用这份缓存后，多久把它从内存里删掉。默认 5 分钟。
    // gcTime: 5 * 60 * 1000,
  })
}

/**
 * ===== useMutation：写数据（增 / 删 / 改）=====
 * 和 useQuery 的区别：
 *  - useQuery 自动执行；useMutation 需要你手动调用 mutate()
 *  - useMutation 没有缓存，它通过回调（onMutate / onSuccess / onError / onSettled）
 *    去「操作」useQuery 的缓存
 *
 * 更新缓存有两种主流做法：
 *  A. 失效重取（invalidateQueries）：成功后告诉 Query「这份数据过期了」，它会自动重新请求。
 *     最简单、最可靠，真实后端（比如你用 Hono 写的 API）首选这个。
 *  B. 乐观更新（optimistic update）：请求还没回来就先改 UI，失败了再回滚。
 *     体验最好（零等待），但代码更多。
 *
 * 本例用 B，原因：JSONPlaceholder 不会真的保存数据，如果用 A，重新请求后新帖子会「消失」。
 */
export function useAddPost() {
  // queryClient 就是那个全局缓存仓库（在 main.tsx 里创建的那一个）
  const queryClient = useQueryClient()

  return useMutation({
    // mutationFn 只能接收一个参数，多个值就包成对象
    mutationFn: ({ post, simulateError }: { post: NewPost; simulateError: boolean }) =>
      createPost(post, simulateError),

    // ① onMutate：在 mutationFn 执行【之前】同步触发 —— 乐观更新就写在这里
    onMutate: async ({ post }) => {
      // 1. 取消正在进行中的列表请求，防止旧数据回来把我们的乐观数据覆盖掉
      await queryClient.cancelQueries({ queryKey: postKeys.list() })

      // 2. 保存一份快照，失败时用来回滚
      const previousPosts = queryClient.getQueryData<Post[]>(postKeys.list())

      // 3. 直接改缓存：把新帖子插到最前面。用负数临时 id，避免和真实 id 冲突
      // pending: true 是我们自己加的前端字段，用来在 UI 上显示「保存中…」
      const tempId = -Date.now()
      queryClient.setQueryData<Post[]>(postKeys.list(), (old = []) => [
        { ...post, id: tempId, pending: true },
        ...old,
      ])

      // 4. 返回值会作为 context 传给 onError / onSuccess / onSettled
      return { previousPosts, tempId }
    },

    // ② onError：请求失败 → 用快照回滚
    // onError: (_error, _variables, context) => {
    //   if (context?.previousPosts) {
    //     queryClient.setQueryData(postKeys.list(), context.previousPosts)
    //   }
    // },

    // ③ onSuccess：请求成功 → 用服务端返回的真实数据替换掉临时数据
    onSuccess: (savedPost, _variables, context) => {
      queryClient.setQueryData<Post[]>(postKeys.list(), (old = []) =>
        old.map((p) =>
          p.id === context?.tempId
            ? // 真实后端这里直接用 savedPost 即可。
              // 但 JSONPlaceholder 每次都返回 id=101，连续新增会出现重复的 React key，
              // 所以演示中仍沿用临时 id，只把 pending 去掉。
              { ...savedPost, id: context.tempId, pending: false }
            : p,
        ),
      )
    },

    // ④ onSettled：无论成功失败都会执行。真实项目通常在这里做一次「兜底」同步：
    onSettled: () => {
      // 如果是真实后端，取消下面这行注释，让列表和服务器最终保持一致：
      // return queryClient.invalidateQueries({ queryKey: postKeys.list() })
      // 小技巧：return 这个 Promise，mutation 会等到重取完成后才变为 isPending = false
    },
  })
}
