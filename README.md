# TanStack Query 练习项目

Vite + React + TypeScript + TanStack Query v5，接 [JSONPlaceholder](https://jsonplaceholder.typicode.com) 假 API。

## 运行

```bash
npm install
npm run dev      # 打开 http://localhost:5173
```

## 测试与检查（和 CI 跑的是同一套命令）

```bash
npm run lint        # oxlint 代码检查
npm run typecheck   # TypeScript 类型检查
npm test            # 跑一遍所有单元测试（Vitest）
npm run test:watch  # 监听模式：改代码自动重跑
npm run coverage    # 生成覆盖率报告（coverage/ 目录）
npm run build       # 生产构建
```

测试文件和被测代码放在一起，命名为 `*.test.ts(x)`：

| 文件 | 测什么 | 用到的技巧 |
| --- | --- | --- |
| `src/api/posts.test.ts` | 请求函数 | `vi.stubGlobal` 假 fetch |
| `src/hooks/usePosts.test.tsx` | Query Hook、乐观更新、回滚 | `vi.mock` 整个模块、`renderHook`、`waitFor` |
| `src/components/PostList.test.tsx` | 列表的加载/成功/失败 | `findBy` / `getByRole` |
| `src/components/AddPostForm.test.tsx` | 表单 + 列表联动 | `user-event` 模拟打字、点击 |

CI 配置在 `.github/workflows/ci.yml`：push 到 main 或对 main 开 PR 时自动执行 lint → typecheck → test → build。

## 推荐阅读顺序

1. `src/api/posts.ts` —— 请求层（纯 fetch，不涉及 Query）
2. `src/main.tsx` —— 创建 QueryClient、挂 Provider 和 Devtools
3. `src/hooks/usePosts.ts` —— **核心**：queryKey、useQuery、useMutation、乐观更新
4. `src/components/PostList.tsx` —— useQuery 的各种状态
5. `src/components/AddPostForm.tsx` —— 调用 mutation

## 可以动手试的实验

- 打开右下角 Devtools，看 `["posts","list"]` 从 fetching → fresh → stale 的变化。
- 新增一条：列表立刻出现（半透明 + 「保存中…」），请求成功后变正常。这就是乐观更新。
- 勾选「模拟失败」再新增：先出现，然后被回滚掉，并显示错误。
- 切到别的标签页，30 秒后切回来，观察「刷新中…」（staleTime + refetchOnWindowFocus）。
- 把 `usePosts.ts` 里的 `onSettled` 注释打开，再新增一条：会发现新帖子在重取后「消失」，因为 JSONPlaceholder 并不真正保存数据。真实后端用这种写法就对了。

## 和 v4 的命名差异（看老教程时注意）

| v5（本项目） | v4 |
| --- | --- |
| `isPending` | `isLoading` |
| `gcTime` | `cacheTime` |
| 只支持对象参数 `useQuery({ queryKey, queryFn })` | 也支持 `useQuery(key, fn)` |
