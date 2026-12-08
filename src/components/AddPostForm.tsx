/**
 * AddPostForm —— 「新增」按钮，演示 useMutation + 乐观更新
 */
import { useState, type FormEvent } from 'react'
import { useAddPost } from '../hooks/usePosts'

export function AddPostForm() {
  const [title, setTitle] = useState('')
  const [simulateError, setSimulateError] = useState(false)

  // mutation 对象上常用的字段：
  //   mutate(变量)  触发请求（不返回 Promise，错误由 onError 处理）
  //   mutateAsync   返回 Promise 的版本，需要自己 try/catch
  //   isPending     请求进行中（v4 里叫 isLoading）
  //   isError / error / isSuccess / reset()
  const addPost = useAddPost()

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    addPost.mutate(
      { post: { title, body: '这是我用 useMutation 新增的帖子', userId: 1 }, simulateError },
      {
        // 这里也可以写回调。它们在 hook 里定义的回调【之后】执行，
        // 适合放「只和这个组件有关」的逻辑，比如清空输入框。
        onSuccess: () => setTitle(''),
      },
    )
  }

  return (
    <form onSubmit={handleSubmit} className="form">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="输入标题，然后点「新增」"
      />
      <button type="submit" disabled={addPost.isPending}>
        {addPost.isPending ? '提交中…' : '新增'}
      </button>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={simulateError}
          onChange={(e) => setSimulateError(e.target.checked)}
        />
        模拟失败（观察回滚）
      </label>
      {addPost.isError && <p className="error">{addPost.error.message}，已回滚</p>}
    </form>
  )
}
