/**
 * api/posts.test.ts —— 最简单的一层：测试纯函数（请求层）
 *
 * 思路：单元测试【不应该】真的去请求网络（慢、不稳定、CI 上可能没网）。
 * 所以用 vi.stubGlobal 把全局的 fetch 换成一个假的函数（mock），
 * 然后检查两件事：
 *   1. 我们的函数有没有用正确的参数调用 fetch
 *   2. 拿到不同的响应时，我们的函数行为对不对（返回数据 / 抛错）
 */
import { describe, expect, it, vi } from 'vitest'
import { createPost, fetchPosts } from './posts'

/** 造一个假的 Response 对象 */
function mockResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('fetchPosts', () => {
  it('请求成功时返回帖子数组', async () => {
    // Arrange（准备）：假装服务器返回了 1 条帖子
    const posts = [{ id: 1, userId: 1, title: 'hello', body: 'world' }]
    const fetchMock = vi.fn().mockResolvedValue(mockResponse(posts))
    vi.stubGlobal('fetch', fetchMock)

    // Act（执行）
    const result = await fetchPosts()

    // Assert（断言）
    expect(result).toEqual(posts)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/posts?_limit=10'))
  })

  it('HTTP 状态码不是 2xx 时抛出错误（fetch 本身不会因为 500 而 reject）', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse({}, 500)))

    // 异步函数抛错要用 await expect(...).rejects
    await expect(fetchPosts()).rejects.toThrow('HTTP 500')
  })
})

describe('createPost', () => {
  const newPost = { title: '新标题', body: '内容', userId: 1 }

  it('用 POST 发送 JSON，并返回服务端创建的帖子', async () => {
    const fetchMock = vi.fn().mockResolvedValue(mockResponse({ ...newPost, id: 101 }, 201))
    vi.stubGlobal('fetch', fetchMock)

    const result = await createPost(newPost)

    expect(result.id).toBe(101)
    // mock.calls[0] = 第 1 次调用时传入的参数数组：[url, options]
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toMatch(/\/posts$/)
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body)).toEqual(newPost)
  })

  it('simulateError=true 时请求一个不存在的地址并抛错', async () => {
    const fetchMock = vi.fn().mockResolvedValue(mockResponse({}, 404))
    vi.stubGlobal('fetch', fetchMock)

    await expect(createPost(newPost, true)).rejects.toThrow('新增失败：HTTP 404')
    expect(fetchMock.mock.calls[0][0]).toContain('this-path-does-not-exist')
  })
})
