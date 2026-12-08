/**
 * components/PostList.test.tsx —— 组件测试：站在「用户」的角度看页面
 *
 * React Testing Library 的理念：
 *   「测试越像用户使用软件的方式，越能给你信心。」
 * 所以我们按用户能看到的东西去找元素：文字（getByText）、角色（getByRole），
 * 而不是按 className、组件内部 state 去找。
 *
 * 三种查询的区别（面试常问）：
 *   getBy...   找不到立刻报错（用于「现在一定在」的元素）
 *   queryBy... 找不到返回 null（用于断言「不在页面上」）
 *   findBy...  返回 Promise，会等一段时间直到出现（用于异步出现的元素）
 */
import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { fetchPosts } from '../api/posts'
import { renderWithClient } from '../test/utils'
import { PostList } from './PostList'

vi.mock('../api/posts', () => ({
  fetchPosts: vi.fn(),
  createPost: vi.fn(),
}))

describe('<PostList />', () => {
  it('先显示加载中，然后显示帖子列表和数量', async () => {
    vi.mocked(fetchPosts).mockResolvedValue([
      { id: 1, userId: 1, title: '第一条', body: '内容 1' },
      { id: 2, userId: 1, title: '第二条', body: '内容 2' },
    ])

    renderWithClient(<PostList />)

    expect(screen.getByText('首次加载中…')).toBeInTheDocument()
    expect(await screen.findByText('第一条')).toBeInTheDocument()
    expect(screen.getByText('第二条')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '帖子（2）' })).toBeInTheDocument()
    expect(screen.queryByText('首次加载中…')).not.toBeInTheDocument()
  })

  it('请求失败时显示错误信息', async () => {
    vi.mocked(fetchPosts).mockRejectedValue(new Error('获取列表失败：HTTP 500'))

    renderWithClient(<PostList />)

    expect(await screen.findByText(/出错了：获取列表失败：HTTP 500/)).toBeInTheDocument()
  })
})
