/**
 * hooks/usePosts.test.tsx —— 测试自定义 Hook（TanStack Query 的封装）
 *
 * 这一层我们不关心 fetch 了（上一层已经测过），
 * 所以直接用 vi.mock 把整个 '../api/posts' 模块换成假的。
 * 这样可以精确控制「请求什么时候成功 / 失败」，专心测试缓存逻辑（乐观更新、回滚）。
 *
 * renderHook：在一个看不见的测试组件里调用 Hook，拿到它的返回值 result.current
 * waitFor：反复执行回调，直到里面的断言通过（或超时）。异步状态变化都用它等。
 */
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPost, fetchPosts, type Post } from '../api/posts'
import { createTestQueryClient, createWrapper } from '../test/utils'
import { postKeys, useAddPost, usePosts } from './usePosts'

// vi.mock 会被 Vitest「提升」到文件最顶部执行，所以上面 import 进来的已经是假函数了
vi.mock('../api/posts', () => ({
  fetchPosts: vi.fn(),
  createPost: vi.fn(),
}))

// vi.mocked() 只是给 TypeScript 用的：告诉它「这是个 mock」，这样才能调用 .mockResolvedValue 等方法
const mockedFetchPosts = vi.mocked(fetchPosts)
const mockedCreatePost = vi.mocked(createPost)

const existingPosts: Post[] = [{ id: 1, userId: 1, title: '已有的帖子', body: '...' }]

beforeEach(() => {
  mockedFetchPosts.mockReset()
  mockedCreatePost.mockReset()
})

describe('usePosts', () => {
  it('一开始是 pending，请求完成后变成 success 并拿到数据', async () => {
    mockedFetchPosts.mockResolvedValue(existingPosts)

    const { result } = renderHook(() => usePosts(), { wrapper: createWrapper() })

    expect(result.current.isPending).toBe(true)
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(existingPosts)
  })

  it('请求失败时 isError=true，并带上错误信息', async () => {
    mockedFetchPosts.mockRejectedValue(new Error('网络炸了'))

    const { result } = renderHook(() => usePosts(), { wrapper: createWrapper() })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('网络炸了')
  })
})

describe('useAddPost（乐观更新）', () => {
  const newPost = { title: '新帖子', body: '内容', userId: 1 }

  it('请求还没返回时，新帖子就已经以 pending 状态出现在缓存最前面；成功后 pending 变为 false', async () => {
    const queryClient = createTestQueryClient()
    // 先往缓存里塞一份「已有列表」，模拟页面上已经加载好的数据
    queryClient.setQueryData(postKeys.list(), existingPosts)

    // 自己控制 Promise 什么时候 resolve —— 这样才能观察到「请求进行中」那一刻
    let resolveRequest!: (p: Post) => void
    mockedCreatePost.mockReturnValue(new Promise<Post>((r) => (resolveRequest = r)))

    const { result } = renderHook(() => useAddPost(), { wrapper: createWrapper(queryClient) })

    act(() => {
      result.current.mutate({ post: newPost, simulateError: false })
    })

    // ① 乐观更新：服务器还没回应，缓存里已经有新帖子了
    await waitFor(() => {
      const list = queryClient.getQueryData<Post[]>(postKeys.list())!
      expect(list).toHaveLength(2)
      expect(list[0]).toMatchObject({ title: '新帖子', pending: true })
    })

    // ② 服务器返回成功
    await act(async () => {
      resolveRequest({ ...newPost, id: 101 })
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const list = queryClient.getQueryData<Post[]>(postKeys.list())!
    expect(list[0]).toMatchObject({ title: '新帖子', pending: false })
    expect(list).toHaveLength(2)
  })

  it('请求失败时回滚到原来的列表', async () => {
    const queryClient = createTestQueryClient()
    queryClient.setQueryData(postKeys.list(), existingPosts)
    mockedCreatePost.mockRejectedValue(new Error('新增失败：HTTP 404'))

    const { result } = renderHook(() => useAddPost(), { wrapper: createWrapper(queryClient) })

    act(() => {
      result.current.mutate({ post: newPost, simulateError: true })
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    // 缓存恢复成了快照：新帖子不见了
    expect(queryClient.getQueryData(postKeys.list())).toEqual(existingPosts)
  })
})
