# 用户管理与碳排放 AI 助手（全栈项目）

一个从零搭建的完整全栈 Web 应用：React 前端 + Express 后端 + PostgreSQL/Prisma 数据库 + JWT 认证 + DeepSeek AI 问答，含对话历史持久化、自动化测试和线上部署。

- 线上地址：<http://47.116.105.245>
- 代码仓库：<https://github.com/YUECHUNYING/learnAll>

## 功能一览

| 模块 | 功能 |
|---|---|
| 用户认证 | 注册、登录、bcrypt 密码哈希、JWT（7 天有效）、Token 过期/失效自动退出 |
| 用户管理 | 用户列表、按 ID 搜索、详情、新增、局部修改（PATCH）、删除 |
| AI 助手 | 后端代理调用 DeepSeek，回答自动入库，支持按用户读取最近 50 条对话历史 |
| 数据安全 | 邮箱唯一约束、参数长度与格式校验、Prisma 错误码映射为 404/409、用户数据隔离 |
| 工程质量 | 11 项自动化接口测试、环境变量模板、CORS 白名单、PM2 常驻 + Nginx 反向代理 |

## 技术栈

- **前端**：React 19、Vite 8、React Router 7、原生 `fetch` 封装、Hooks（`useEffect` / `useCallback` / `useRef`、`AbortController`）
- **后端**：Node.js 22、Express 5、`cors`、`dotenv`、`bcryptjs`、`jsonwebtoken`、Node 内置 `node:test`
- **数据库**：PostgreSQL + Prisma 6（`prisma.users` / `prisma.chat_messages`）
- **AI**：DeepSeek OpenAI 兼容接口（密钥仅存于后端 `.env`）
- **部署**：阿里云 ECS（Alibaba Cloud Linux 3）+ PostgreSQL + PM2 + Nginx；代码同时保留 Vercel Serverless 入口（`api/index.js`、`vercel.json`）

## 目录结构

```text
learnAll/
├── first/React/react-user-app/   # React 前端
│   ├── src/
│   │   ├── App.jsx               # 路由、登录态、页面组合
│   │   ├── lib/api.js            # fetch 封装，统一附加 Token、401 自动退出
│   │   ├── hooks/                # useUsers.js / useUser.js（请求与竞态防护）
│   │   └── components/           # 登录注册、用户增删改查、AI 问答面板
│   ├── .env.example              # 前端环境变量模板
│   └── .env.local                # 本地开发配置（不提交）
├── user-api/                     # Express 后端
│   ├── server.js                 # 全部路由与认证中间件
│   ├── db.js                     # PrismaClient 单例
│   ├── prisma/schema.prisma      # users 与 chat_messages 数据模型
│   ├── tests/api.test.js         # 11 项自动化接口测试
│   ├── api/index.js              # Vercel Serverless 入口
│   ├── vercel.json               # Vercel 重写规则
│   └── .env.example              # 后端环境变量模板
├── TipREADME.md                  # 学习过程随手笔记
└── README.md                     # 本文件
```

## 数据模型

```prisma
model users {
  id            Int      @id @default(autoincrement())
  name          String   @db.VarChar(50)
  email         String   @unique @db.VarChar(120)
  password_hash String?  @db.VarChar(255)
  phone         String   @default("") @db.VarChar(30)
  website       String   @default("") @db.VarChar(120)
  company_name  String   @default("未填写公司") @db.VarChar(100)
  created_at    DateTime @default(now()) @db.Timestamp(6)
  chat_messages chat_messages[]
}

model chat_messages {
  id         Int      @id @default(autoincrement())
  user_id    Int
  question   String   @db.Text
  answer     String   @db.Text
  created_at DateTime @default(now()) @db.Timestamp(6)
  user       users    @relation(fields: [user_id], references: [id], onDelete: Cascade)
}
```

`chat_messages.user_id` 关联用户，实现对话按账号隔离；`onDelete: Cascade` 保证删除用户时同时清理其对话记录。

## API 接口

基础路径：`http://localhost:3000/api`（线上为 `http://47.116.105.245/api`）

除注册和登录外，所有接口都需要请求头 `Authorization: Bearer <token>`。

| 方法 | 路径 | 说明 | 成功状态码 |
|---|---|---|---|
| POST | `/auth/register` | 注册账号，密码 bcrypt 哈希后入库 | 201 |
| POST | `/auth/login` | 校验密码，返回 `token` 和 `user` | 200 |
| GET | `/users` | 用户列表 | 200 |
| GET | `/users/:id` | 用户详情 | 200 |
| POST | `/users` | 新增用户 | 201 |
| PATCH | `/users/:id` | 局部修改用户字段 | 200 |
| DELETE | `/users/:id` | 删除用户 | 204 |
| POST | `/ai/chat` | 提问并保存问答到数据库，返回 `reply` | 200 |
| GET | `/ai/history` | 当前用户最近 50 条对话（时间正序数组） | 200 |

常见错误码：`400` 参数非法、`401` 未登录/Token 失效、`404` 用户不存在、`409` 邮箱重复、`502/504` AI 服务不可用或超时。

### 请求示例

```bash
# 注册
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"张三","email":"zhangsan@example.com","password":"Test1234!"}'

# 登录（复制返回的 token）
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"zhangsan@example.com","password":"Test1234!"}'

# AI 问答（替换 <TOKEN>）
curl -X POST http://localhost:3000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{"message":"用一句话解释什么是 SDP 和 SEMU"}'
```

## 本地运行

环境要求：Node.js 22+、PostgreSQL。

### 1. 数据库

```bash
# 创建数据库（密码自行设置）
createdb user_system
```

### 2. 后端

```bash
cd user-api
npm install
cp .env.example .env      # 填写真实 DATABASE_URL、JWT_SECRET、LLM_API_KEY
npx prisma generate
npx prisma db push        # 把 schema.prisma 同步到数据库
npm run dev               # 默认监听 3000
```

### 3. 前端

```bash
cd first/React/react-user-app
npm install
# .env.local 中设置 VITE_API_URL=http://localhost:3000/api
npm run dev               # 默认监听 5173
```

### 4. 测试

保持后端运行，另开终端：

```bash
cd user-api
npm test
```

`tests/api.test.js` 会注册临时账号、验证登录与 CRUD、调用一次 AI 接口，最后删除测试账号。预期 `tests 11 / pass 11 / fail 0`。

## 环境变量

### 后端 `user-api/.env`

| 变量 | 说明 |
|---|---|
| `PORT` | 监听端口，默认 3000 |
| `CLIENT_ORIGIN` | CORS 允许的前端源，如 `http://localhost:5173` 或线上域名 |
| `DATABASE_URL` | PostgreSQL 连接串 |
| `JWT_SECRET` | JWT 签名密钥，用随机长字符串生成 |
| `LLM_API_URL` | 大模型 OpenAI 兼容端点，如 `https://api.deepseek.com/chat/completions` |
| `LLM_API_KEY` | 大模型 API Key |
| `LLM_MODEL` | 模型名，如 `deepseek-chat` |

### 前端 `first/React/react-user-app/.env.local`

| 变量 | 说明 |
|---|---|
| `VITE_API_URL` | 后端 API 地址。本地为 `http://localhost:3000/api`；同源部署可用相对路径 `/api` |

**安全约定**：所有 `VITE_` 开头的变量都会打进浏览器代码，绝不能放数据库密码、JWT 密钥或大模型 Key。`.env` / `.env.local` 已被 `.gitignore` 忽略，仓库中只提交 `.env.example` 模板。

## 线上部署（阿里云 ECS）

当前部署结构：

```text
浏览器 → http://47.116.105.245 (Nginx :80)
          ├─ /        → /var/www/react-user-app（前端打包产物）
          └─ /api/*   → 127.0.0.1:3000（Express，PM2 常驻）
                              ↓
                       本机 PostgreSQL (user_system)
                              ↓
                        DeepSeek API（密钥只在服务器 .env）
```

服务器关键路径与命令：

```bash
# 后端
cd /home/admin/learnAll/user-api
npx prisma generate && npx prisma db push
pm2 start server.js --name user-api && pm2 save

# 前端（VITE_ 变量在构建时写入，修改后必须重新 build）
cd /home/admin/learnAll/first/React/react-user-app
VITE_API_URL=/api npm run build
sudo cp -r dist/* /var/www/react-user-app/
```

Nginx 配置要点：`location /` 使用 `try_files $uri $uri/ /index.html;` 支持 React Router 刷新；`location /api/` 使用 `proxy_pass http://127.0.0.1:3000;` 实现同源访问，无跨域问题。

代码更新流程：本地 `git push` → 服务器 `git pull` → 必要时 `pm2 delete user-api && pm2 start server.js --name user-api`（彻底清掉旧模块缓存）→ 前端重新构建复制。

## 安全说明

- 密码使用 `bcryptjs` 哈希存储，接口响应不返回 `password_hash`。
- JWT 只携带 `userId`，有效期 7 天；受保护接口统一经过 `authenticateToken` 中间件。
- 前端统一通过 `src/lib/api.js` 附加 Token；业务接口返回 401 时清空本地登录态并回到登录页（排除 `/auth/` 以免登录失败误退出）。
- 所有用户输入都做类型校验、长度截断和邮箱格式校验；Prisma 错误码 `P2025`/`P2002` 分别映射为 404/409，避免把业务错误包装成 500。

## 后续可扩展方向

- 域名绑定、ICP 备案与 HTTPS（阿里云免费 DV 证书）
- 对话记录分页、清空对话、按时间筛选
- 修改密码、角色权限（管理员/普通用户）
- 接入云效 Flow 实现自动发布
- 结合固定源碳排放监测业务，扩展 SDP / SEMU 数据查询与核算功能
