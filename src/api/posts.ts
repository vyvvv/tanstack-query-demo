/**
 * api/posts.ts —— 纯粹的「数据请求层」
 *
 * 这里只负责：发 HTTP 请求、检查状态码、返回数据。
 * 这里不关心：缓存、loading 状态、重试……这些全部交给 TanStack Query。
 *
 * 面试要点：TanStack Query 本身【不发请求】，它只管理「异步状态」。
 * 你给它一个返回 Promise 的函数（queryFn / mutationFn），用 fetch、axios、
 * Supabase SDK、Hono 的 RPC client 都行。
 */

const BASE_URL = 'https://jsonplaceholder.typicode.com'

// JSONPlaceholder 返回的帖子结构
export interface Post {
  id: number
  userId: number
  title: string
  body: string
  /** 前端自用字段（不是接口返回的）：乐观更新时标记「还在保存中」 */
  pending?: boolean
}

// 新建帖子时，前端只需要提交这些字段（id 由服务端生成）
export type NewPost = Omit<Post, 'id' | 'pending'>

/**
 * 获取帖子列表
 * 注意：fetch 遇到 404 / 500 不会 reject！只有网络断开才会 reject。
 * 所以必须手动检查 res.ok 并 throw，TanStack Query 才能感知到错误，
 * 进而触发重试（默认失败后重试 3 次）并把 isError 设为 true。
 */
export async function fetchPosts(): Promise<Post[]> {
  const res = await fetch(`${BASE_URL}/posts?_limit=10`) // 只取前 10 条，方便观察
  if (!res.ok) throw new Error(`获取列表失败：HTTP ${res.status}`)
  
  return res.json()
}

/**
 * 新增帖子
 * ⚠️ JSONPlaceholder 是「假」API：POST 会返回 201 和一个 id=101 的对象，
 * 但数据并不会真正保存。再 GET 一次列表，新数据不会出现。
 * 这一点决定了我们在 hooks/usePosts.ts 里如何更新缓存（见那边的注释）。
 *
 * @param simulateError 为 true 时故意请求一个不存在的地址，用来演示「失败回滚」
 */
export async function createPost(newPost: NewPost, simulateError = false): Promise<Post> {
  const url = simulateError ? `${BASE_URL}/this-path-does-not-exist` : `${BASE_URL}/posts`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(newPost),
  })
  if (!res.ok) throw new Error(`新增失败：HTTP ${res.status}`)
  return res.json()
}
