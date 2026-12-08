/**
 * components/AddPostForm.test.tsx —— 集成一点的测试：表单 + 列表一起渲染
 *
 * 用 user-event 模拟真实用户操作（打字、点击），它比 fireEvent 更真实：
 * 会依次触发 keydown / input / keyup 等一整套事件。
 *
 * 这里同时渲染 <AddPostForm /> 和 <PostList />，验证它们通过 TanStack Query 的缓存「联动」：
 * 表单里新增 → 列表里立刻出现（乐观更新）。
 */
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createPost, fetchPosts, type Post } from '../api/posts'
import { renderWithClient } from '../test/utils'
import { AddPostForm } from './AddPostForm'
import { PostList } from './PostList'

vi.mock('../api/posts', () => ({
  fetchPosts: vi.fn(),
  createPost: vi.fn(),
}))

function renderPage() {
  return renderWithClient(
    <>
      <AddPostForm />
      <PostList />
    </>,
  )
}

describe('<AddPostForm />', () => {
  it('输入标题并点击「新增」后，新帖子先以「保存中…」出现，成功后徽标消失、输入框清空', async () => {
    const user = userEvent.setup()
    vi.mocked(fetchPosts).mockResolvedValue([{ id: 1, userId: 1, title: '旧帖子', body: '' }])

    let resolveRequest!: (p: Post) => void
    vi.mocked(createPost).mockReturnValue(new Promise<Post>((r) => (resolveRequest = r)))

    renderPage()
    await screen.findByText('旧帖子') // 等列表加载完

    const input = screen.getByPlaceholderText('输入标题，然后点「新增」')
    await user.type(input, '我的第一条测试帖子')
    await user.click(screen.getByRole('button', { name: '新增' }))

    // 乐观更新：请求还没完成，列表里已经有了，并且带「保存中…」
    const newItem = (await screen.findByText('我的第一条测试帖子')).closest('li')!
    expect(within(newItem).getByText('保存中…')).toBeInTheDocument()
    // 提交过程中按钮被禁用，防止重复提交
    expect(screen.getByRole('button', { name: '提交中…' })).toBeDisabled()

    // 让请求成功
    resolveRequest({ id: 101, userId: 1, title: '我的第一条测试帖子', body: '' })

    expect(await screen.findByRole('button', { name: '新增' })).toBeEnabled()
    expect(screen.queryByText('保存中…')).not.toBeInTheDocument()
    expect(input).toHaveValue('')
  })

  it('标题为空时不会发请求', async () => {
    const user = userEvent.setup()
    vi.mocked(fetchPosts).mockResolvedValue([])

    renderPage()
    await user.click(screen.getByRole('button', { name: '新增' }))

    expect(createPost).not.toHaveBeenCalled()
  })

  it('请求失败时显示错误并回滚（新帖子从列表消失）', async () => {
    const user = userEvent.setup()
    vi.mocked(fetchPosts).mockResolvedValue([{ id: 1, userId: 1, title: '旧帖子', body: '' }])
    vi.mocked(createPost).mockRejectedValue(new Error('新增失败：HTTP 404'))

    renderPage()
    await screen.findByText('旧帖子')

    await user.click(screen.getByLabelText('模拟失败（观察回滚）'))
    await user.type(screen.getByPlaceholderText('输入标题，然后点「新增」'), '注定失败的帖子')
    await user.click(screen.getByRole('button', { name: '新增' }))

    expect(await screen.findByText('新增失败：HTTP 404，已回滚')).toBeInTheDocument()
    expect(screen.queryByText('注定失败的帖子')).not.toBeInTheDocument()
    // 第二个参数 simulateError 应该是 true
    expect(createPost).toHaveBeenCalledWith(expect.objectContaining({ title: '注定失败的帖子' }), true)
  })
})
