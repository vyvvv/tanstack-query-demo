import { AddPostForm } from './components/AddPostForm'
import { PostList } from './components/PostList'

export default function App() {
  return (
    <main className="container">
      <h1>TanStack Query 练习：帖子列表</h1>
      <p className="hint">
        数据来自 JSONPlaceholder（免费假 API）。打开右下角的 Devtools 图标，观察缓存变化。
      </p>
      {/* 两个组件之间没有传任何 props！
          它们通过同一个 queryKey 共享 TanStack Query 的缓存：
          AddPostForm 改了缓存，PostList 自动重新渲染。 */}
      <AddPostForm />
      <PostList />
    </main>
  )
}
