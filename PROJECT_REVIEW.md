# 项目复盘：从零基础到全栈上线

> 记录时间：2027-01-02｜项目：用户管理与碳排放 AI 助手（<https://github.com/YUECHUNYING/learnAll>）｜线上：<http://47.116.105.245>

## 一、整体进度

10 周全栈路线全部走完，约 100%：

| 阶段 | 内容 | 交付物 |
|---|---|---|
| 第 1～2 周 | HTML / CSS / JavaScript、DOM、localStorage、原生 `fetch` | 个人网页（曾部署 Vercel Drop）、待办清单、原生 JS API 页面 |
| 第 3～4 周 | React + Vite、组件/props、受控表单、Hooks、React Router、`lazy/Suspense` | `react-user-app` 前端主体 |
| 第 5 周 | Node.js + Express、REST CRUD、CORS、JSON 解析、参数校验、错误处理 | `user-api` 后端主体 |
| 第 6 周 | PostgreSQL 18 + Prisma 6、数据持久化、迁移与错误码 | GET/POST/PATCH/DELETE 全部入库，删除内存数组 |
| 第 7 周 | bcrypt 哈希、JWT、认证中间件、前端登录态与自动退出 | 注册/登录双模式页面、受保护路由 |
| 第 8 周 | AI 应用、后端代理大模型、密钥隔离 | `/api/ai/chat` + 碳排放 AI 问答面板 |
| 第 9 周 | 自动化测试、部署配置、线上发布 | 11 项测试、阿里云 ECS + PostgreSQL + Nginx + PM2 |
| 第 10 周 | 项目打磨、AI 对话持久化、README 与复盘 | `chat_messages` 表、历史接口与前端加载、项目文档 |

## 二、项目是怎么一步步长出来的

```text
纯静态个人网页
  → 待办清单（DOM + localStorage）
  → 原生 fetch 调公开 API（加载/成功/失败状态、竞态防护）
  → React 版用户管理（组件拆分、Hooks、路由、详情页）
  → Express 内存版 CRUD（GET/POST/PATCH/DELETE）
  → PostgreSQL + Prisma 持久化（数据重启不丢）
  → JWT 认证（注册/登录、路由保护、前端 Token）
  → DeepSeek AI 代理（密钥只在后端）
  → 对话历史入库（chat_messages + 用户隔离）
  → 自动化测试 + 阿里云上线
```

每一步都在前一步基础上加一层，没有推倒重来。这也是这个项目最适合写进作品集的地方：能清楚讲出「为什么需要下一层」。

## 三、技术能力对照表

| 能力 | 项目里的具体落点 |
|---|---|
| React 组件化与状态管理 | `App.jsx` 组合 `useUsers` / `LoginForm` / `AiChatPanel` 等组件；受控表单、条件渲染 |
| Hooks 与副作用清理 | `useUsers.js` 用 `lastRequestIdRef` 防旧请求覆盖；`useUser.js`、`AiChatPanel.jsx` 用 `AbortController` 取消过期请求 |
| 请求统一封装 | `src/lib/api.js` 自动附加 `Authorization` 和 `Content-Type`，401 时派发 `auth:logout` |
| Express 中间件思维 | `express.json()`、JSON 语法错误处理、CORS、`authenticateToken` 按请求链顺序执行 |
| 参数校验与错误处理 | `cleanText` 截断长度、`isValidEmail`、Prisma `P2025→404`、`P2002→409` |
| 关系型数据库建模 | `users` 与 `chat_messages` 一对多、`onDelete: Cascade`、`@db.Text` 存长回答 |
| 密码与鉴权安全 | `bcrypt.hash(password, 10)`、`bcrypt.compare`、JWT 7 天、响应不返回 `password_hash` |
| 密钥与配置管理 | `.env` 不入库、`.env.example` 模板、`VITE_` 变量只放非机密、构建时注入 |
| 自动化测试 | `node:test` + `assert/strict`，覆盖 401/201/409/400/200/404/204 |
| 部署运维 | Nginx 静态托管 + `/api` 反代、PM2 常驻、`prisma db push`、服务器构建前端 |

## 四、踩坑复盘（最有价值的部分）

| 现象 | 根因 | 排查思路与教训 |
|---|---|---|
| 搜索按钮无效 | `onSearch={SearchUser}` 把点击事件当参数传进去 | 回调用箭头函数显式传参：`() => SearchUser(userId)` |
| `useUsers.js` 内容被覆盖 | 两个 Hook 文件混淆 | 保持一文件一职责，写前先确认当前文件 |
| `Rendered more hooks than during the previous render` | `App.jsx` 在未登录时提前 `return`，导致两次渲染 Hook 数量不同 | **铁律**：所有 Hook 必须写在任何条件 `return` 之前 |
| 新增/删除按钮无反应或报错 | `type="button"` 应为 `submit`；`methond` 拼错；`setUsers` 回调忘了 `return filter(...)` | 表单提交与 HTTP 方法名、状态更新返回值逐一核对 |
| 后端启动 `Cannot find module 'react'` | 后端误引入前端 Hook | 前后端依赖边界要分清 |
| Prisma 报 `prisma.user.create` 不存在 | 表名是复数 `users`，模型访问器就是 `prisma.users` | 以 `schema.prisma` 的 model 名为准 |
| 注册报 `P2022` 缺少 `password_hash` | 数据库表结构没同步；项目无 Prisma 迁移历史 | 用 `npx prisma db push` 同步现有库，再 `npx prisma generate` |
| 登录一直 401 | 输入密码与注册时不一致 | 用同一密码重新注册新邮箱验证，先确认后端接口 200 再查前端 |
| AI 接口 400「消息必须是文本」 | 请求字段是 `message`，后端误读 `messages`；还漏了 `LLM_MODEL` 定义 | 前后端字段名逐个对齐，不要凭记忆写 |
| AI 接口 502 | 用了 `/anthropic` 端点 + 不存在的模型名；API Key 也换过一次 | 用 `.env` 直接请求上游接口，看真实 HTTP 状态码，别猜 |
| AI 返回 200 但 `reply` 为空 | 读 `response.choices`，没 `await response.json()` | `response` 是 HTTP 对象，业务数据在解析后的 JSON 里 |
| AI 面板卡在「正在思考...」 | `handleSubmit` 没发请求、没有 `finally { setLoading(false) }` | `loading` 状态必须有 `try/catch/finally` 闭环 |
| 注册接口测试 404 | 测试文件把 `/auth/register` 写成 `/register` | `BASE_URL` 已含 `/api`，路径相对它计算 |
| `node --test tests` 报找不到模块 | Windows Node 22 把目录当文件加载 | 明确指定文件：`node --test tests/api.test.js` |
| 页面报 `Unexpected token '<'` | 前端路径写成 `/ai/chat/history`（正确 `/ai/history`），且误读 `data.messages`（后端直接返回数组） | 看到 HTML 开头就说明请求打到了 404 页，先查 F12 的 Request URL 和响应结构 |
| 浏览器 404，但 `curl` 正常 | 服务器 PM2 还跑着旧模块，`pm2 restart` 未清缓存 | 用 `pm2 delete user-api` + `pm2 start` 彻底重启 |
| PostgreSQL `ident authentication failed` / `password authentication failed` | `pg_hba.conf` 认证方式与密码哈希算法（md5/scram-sha-256）不匹配 | 查 `pg_hba.conf` 实际规则 + `pg_authid.rolpassword` 前缀，两边对齐后 reload |
| `/etc/nginx/nginx.conf` 写入 `Permission denied` | `sudo cat > file` 的重定向由普通用户执行 | 改用 `sudo tee /etc/nginx/nginx.conf > /dev/null` |
| Nginx 显示默认欢迎页 | reload 前的旧响应 / 配置未生效 | 用 `nginx -t` + `curl -i` 复核，不要只看一次结果 |

### 沉淀下来的通用排查顺序

1. **先定位是哪一层**：浏览器 F12 Network 看 Request URL / Status / Response → 服务器 `curl` → 数据库或上游 API。
2. **区分 401 / 404 / 500 / 502**：401 查 Token，404 查路径和进程版本，500 查后端日志，502 查上游服务。
3. **改了环境变量一定要彻底重启**：Vite 的 `VITE_` 变量还要重新 build。
4. **前端报错先怀疑路径和响应格式**，不要急着改后端。

## 五、部署路径的选择与取舍

| 平台 | 结论 |
|---|---|
| Vercel | Hobby 免费，但手机号风控锁 12 小时，换号无效；Vercel Drop 只支持静态页 |
| Render | 免费 Web Service 现在也强制绑卡，国内银联卡 Stripe 验证不过 |
| Neon | 免费 PostgreSQL 已建好并成功看到数据，最终改用服务器本机数据库 |
| **阿里云 ECS** | ✅ 2 核 2G、Alibaba Cloud Linux 3，SSH 直连无风控、常驻不休眠、数据自持 |

最终架构：Nginx(:80) 静态托管前端并反代 `/api` → PM2 常驻 Express(:3000) → 本机 PostgreSQL → DeepSeek。域名绑定待 ICP 备案后再做，当前用公网 IP 演示。

## 六、简历 / 作品集可用的表述

- 独立设计并上线全栈 Web 应用（React + Express + PostgreSQL + Prisma + JWT + DeepSeek），实现用户认证、CRUD、AI 问答与对话持久化。
- 通过 bcrypt 密码哈希、JWT 鉴权中间件、`CLIENT_ORIGIN` CORS 白名单与错误码映射保障接口安全。
- 编写 11 项 Node 原生自动化测试覆盖认证与 CRUD，部署于阿里云 ECS（Nginx + PM2 + PostgreSQL），完整走通 Git → 构建 → 发布流程。

## 七、下一步建议

1. **先补门面**：绑定域名 + ICP 备案 + 免费 HTTPS 证书，把 `http://IP` 换成正式域名。
2. **再补产品感**：对话清空/分页、密码修改、表单校验提示美化、响应式布局。
3. **再补工程化**：接入云效 Flow 做自动部署，或加 GitHub Actions CI 跑测试。
4. **结合行业方向**：把 SDP / SEMU 的固定源碳排放监测数据接进来，做数据查询与核算辅助，让项目同时服务于你的行业转型。
