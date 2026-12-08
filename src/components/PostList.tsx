/**
 * PostList —— 列表页，演示 useQuery 的各种状态
 */
import { usePosts } from '../hooks/usePosts'

export function PostList() {
  const {
    data, //         请求成功后的数据（初次加载前是 undefined）
    isPending, //    还没有任何数据（首次加载中）。v4 里叫 isLoading
    isError, //      请求失败（重试完也失败了）
    error, //        错误对象
    isFetching, //   是否有请求正在进行（包括后台刷新）。
    //               和 isPending 的区别：有缓存时后台刷新，isPending=false 但 isFetching=true
    refetch, //      手动重新请求
    dataUpdatedAt, // 数据最后更新时间
  } = usePosts()

  // 常见写法：先处理 pending 和 error，下面的代码里 data 就一定有值了（TS 也能推断出来）
  if (isPending) return <p>首次加载中…</p>
  if (isError) return <p className="error">出错了：{error.message}</p>

  return (
    <section>
      <div className="toolbar">
        <h2>帖子（{data.length}）</h2>
        <button onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? '刷新中…' : '手动刷新'}
        </button>
      </div>
      <p className="hint">
        数据更新于 {new Date(dataUpdatedAt).toLocaleTimeString()}。
        切换到别的标签页再切回来，30 秒后会自动后台刷新（staleTime + refetchOnWindowFocus）。
      </p>
      <ul className="list">
        {data.map((post) => (
          <li key={post.id} className={post.pending ? 'pending' : ''}>
            <strong>{post.title}</strong>
            {post.pending && <span className="badge">保存中…</span>}
            <p>{post.body}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
