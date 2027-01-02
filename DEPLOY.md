# 前后端部署手册（阿里云 ECS 实战版）

> 本手册记录「用户管理与碳排放 AI 助手」在阿里云服务器上从零上线的完整步骤，所有命令均已在 Alibaba Cloud Linux 3 + Node 22 + PostgreSQL + Nginx + PM2 环境实测通过。
>
> 线上地址：<http://47.116.105.245>｜代码仓库：<https://github.com/YUECHUNYING/learnAll>

## 一、部署架构

```text
浏览器
  │  http://47.116.105.245
  ▼
阿里云 ECS（:80，Nginx）
  ├─ /         → /var/www/react-user-app（React 打包后的静态文件）
  └─ /api/*    → 127.0.0.1:3000（Express，PM2 常驻）
                       │
                       ▼
                本机 PostgreSQL（user_system 库）
                       │
                       ▼
                DeepSeek API（密钥只在服务器 .env）
```

**为什么前后端同源**：Nginx 把 `/api` 反代到后端，浏览器看到的域名端口一致，不存在跨域问题；前端用相对路径 `/api` 后，换域名或上 HTTPS 都不用重新打包。

**端口规划**：

| 端口 | 用途 | 是否对外 |
|---|---|---|
| 22 | SSH / 阿里云远程连接 | 是（已放行） |
| 80 | Nginx（前端 + API 入口） | 是（需放行） |
| 3000 | Express（仅 Nginx 内部转发） | 否 |
| 5432 | PostgreSQL（仅本机连接） | 否 |
| 10143 / 8080 | 镜像自带的 OpenClaw 服务 | 保持原样，不要动 |

## 二、准备工作

### 1. 服务器要求

- 阿里云 ECS：2 核 2 GiB 起，系统 Alibaba Cloud Linux 3（或 Ubuntu / CentOS）
- 已安装 Node.js 22 与 npm（本实例自带 `v22.22`）
- 阿里云控制台 → 实例详情 → **防火墙**，放行 `80`，授权对象 `0.0.0.0/0`

### 2. 准备两份密钥（不要发到聊天里）

| 密钥 | 获取方式 |
|---|---|
| 数据库密码 `DB_PASS` | 自己设定，只用字母和数字，避免 `@ # /` 破坏连接串 |
| JWT 签名密钥 | 在服务器运行 `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| DeepSeek API Key | DeepSeek 控制台创建 |

### 3. 首次连接服务器

本实例使用阿里云控制台的 **远程连接**（网页终端）即可，不用本地 SSH。如果用本地 SSH，需先在控制台绑定密钥或重置密码。

## 三、服务器初始化

### 1. 安装 PostgreSQL 和 Nginx

```bash
sudo dnf install -y postgresql-server postgresql-contrib nginx
sudo postgresql-setup --initdb
sudo systemctl enable --now postgresql
sudo systemctl enable --now nginx
```

> Ubuntu / Debian 对应命令为 `sudo apt update && sudo apt install -y postgresql nginx`；数据目录和配置文件路径会不同。

### 2. 创建数据库和用户

```bash
cd /tmp
sudo -u postgres psql -c "CREATE USER appuser WITH PASSWORD 'DB_PASS';"
sudo -u postgres psql -c "CREATE DATABASE user_system OWNER appuser;"
sudo -u postgres psql -c "\l"
```

`\l` 中应看到 `user_system | appuser`。先 `cd /tmp` 是为了避开 `Could not change directory to "/home/admin": Permission denied` 这个无害警告。

### 3. 修正本机 TCP 认证方式（关键）

PostgreSQL 默认 `127.0.0.1` 用 `ident` 认证（要求系统用户名 = 数据库用户名），Node 用 `appuser` 连接会失败。改为密码认证：

```bash
sudo grep -vE '^\s*(#|$)' /var/lib/pgsql/data/pg_hba.conf
sudo cp /var/lib/pgsql/data/pg_hba.conf /var/lib/pgsql/data/pg_hba.conf.bak
sudo sed -i 's/\bident\b/md5/g' /var/lib/pgsql/data/pg_hba.conf
sudo systemctl reload postgresql
```

> 为什么是 `md5` 而不是 `scram-sha-256`：该实例的 PostgreSQL 把密码存成 MD5 哈希（`pg_authid.rolpassword` 以 `md5` 开头），认证规则必须和哈希算法一致，否则密码正确也会报 `password authentication failed`。如果 `rolpassword` 以 `SCRAM-SHA-256$` 开头，则改用 `scram-sha-256`。

立刻验证 TCP 连接：

```bash
cd /tmp
PGPASSWORD='DB_PASS' psql -h 127.0.0.1 -U appuser -d user_system -c "SELECT 1;"
```

返回 `1 row` / `1` 即通过。

## 四、部署后端（Express + Prisma）

### 1. 拉取代码

```bash
cd /home/admin
git clone --depth 1 https://github.com/YUECHUNYING/learnAll.git
```

> 国内 ECS 直连 GitHub 偶尔报 `Empty reply from server`，可先执行 `git config --global http.version HTTP/1.1` 再重试；仍失败就在本地打包 `learnAll.tar.gz`（排除 `node_modules`、`.git`、`.env`）通过远程连接窗口上传后解压。

### 2. 写后端 `.env`

```bash
cd /home/admin/learnAll/user-api
cat > .env << 'EOF'
PORT=3000
CLIENT_ORIGIN=http://47.116.105.245
DATABASE_URL=postgresql://appuser:DB_PASS@localhost:5432/user_system
JWT_SECRET=粘贴刚生成的随机字符串
LLM_API_URL=https://api.deepseek.com/chat/completions
LLM_API_KEY=粘贴DeepSeek密钥
LLM_MODEL=deepseek-chat
EOF
chmod 600 .env
```

环境变量说明见 `README.md`。注意 `cat > .env` 必须用普通重定向（当前用户是 `admin`，对 `user-api` 目录有写权限）；写系统目录 `/etc` 时才需要 `sudo tee`。

### 3. 安装依赖、同步表结构

```bash
cd /home/admin/learnAll/user-api
npm install
npx prisma generate
npx prisma db push
```

看到 `Your database is now in sync with your Prisma schema` 表示 `users` 和 `chat_messages` 两张表已建好。

### 4. 用 PM2 常驻启动

```bash
sudo npm install -g pm2
pm2 start server.js --name user-api
pm2 save
sleep 2
curl -i http://127.0.0.1:3000/api/users
```

预期返回：

```text
HTTP/1.1 401 Unauthorized
{"message":"请先登录"}
```

看到 401 说明后端、认证中间件、数据库连接全部正常。`sleep 2` 是等 Prisma 冷启动，刚启动就 `curl` 可能短暂 `Connection refused`。

> `server.js` 末尾用 `if (require.main === module) { app.listen(...) }` 并 `module.exports = app;`，因此本地直接运行、PM2 启动、Vercel Serverless 加载都能兼容。

## 五、部署前端（React）

在服务器上直接构建，不必本地打包上传：

```bash
cd /home/admin/learnAll/first/React/react-user-app
npm install
VITE_API_URL=/api npm run build
sudo mkdir -p /var/www/react-user-app
sudo cp -r dist/* /var/www/react-user-app/
ls /var/www/react-user-app
```

应看到 `index.html` 和 `assets/`。

**关键点**：`VITE_` 变量在**构建时**写进 JS 产物，改地址必须重新 `npm run build`，只改 `.env.local` 不重新打包不会生效。使用相对路径 `/api` 后，前端请求会跟随当前域名与协议，后续换域名、上 HTTPS 都无需重打包。

## 六、配置 Nginx（静态托管 + API 反代）

```bash
sudo cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.bak
sudo tee /etc/nginx/nginx.conf > /dev/null << 'EOF'
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log;
pid /run/nginx.pid;

events {
    worker_connections 1024;
}

http {
    sendfile on;
    keepalive_timeout 65;
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    server {
        listen 80 default_server;
        server_name _;

        root /var/www/react-user-app;
        index index.html;

        location / {
            try_files $uri $uri/ /index.html;
        }

        location /api/ {
            proxy_pass http://127.0.0.1:3000;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        }
    }
}
EOF
sudo nginx -t && sudo systemctl reload nginx
```

- `try_files ... /index.html`：React Router 详情页刷新时不报 404
- `location /api/`：把 `/api/*` 转发到本机 3000，保留 `/api` 前缀
- **必须用 `sudo tee`**：`sudo cat > /etc/nginx/nginx.conf` 的重定向由普通用户执行，会报 `Permission denied`

验证：

```bash
curl -i http://127.0.0.1/api/users
curl -I http://127.0.0.1/
```

第一条应为 `401 {"message":"请先登录"}`；第二条应为 `200 OK` 且 `Content-Type: text/html`（注意 `Content-Length: 452`、`Last-Modified: 2021` 是 Nginx 默认欢迎页，说明配置没生效，需检查 `nginx -t` 和 `conf.d`）。

## 七、放行端口与浏览器验收

阿里云控制台 → 实例详情 → **防火墙** → 添加规则：端口 `80`，授权对象 `0.0.0.0/0`。

浏览器打开 `http://47.116.105.245`，按清单验收：

1. 显示登录/注册页，不是 Nginx 欢迎页
2. 注册新账号 → 进入用户管理页
3. 用户列表、搜索、新增、编辑、删除正常
4. AI 助手提问收到回答，刷新后对话记录仍在
5. 换账号登录看不到别人的对话
6. F12 控制台无红色报错

## 八、日常更新流程（改代码后上线）

每次本地改完代码并推送后：

```bash
# 本地
cd F:\Work2026\Main\learnAll
git add .
git commit -m "说明本次改动"
git push
```

```bash
# 服务器
cd /home/admin/learnAll
git pull
git log --oneline -1
```

然后按改动范围二选一：

**只改了后端**：

```bash
cd /home/admin/learnAll/user-api
npx prisma generate       # 改了 schema.prisma 时还要 npx prisma db push
pm2 delete user-api       # 比 restart 更彻底，避免旧模块缓存
pm2 start server.js --name user-api
pm2 save
sleep 2
curl -i http://127.0.0.1:3000/api/users
```

**只改了前端（或前后端都改）**：

```bash
cd /home/admin/learnAll/first/React/react-user-app
npm install               # 依赖有变化时执行
VITE_API_URL=/api npm run build
sudo cp -r dist/* /var/www/react-user-app/
```

最后浏览器 `Ctrl + F5` 强制刷新缓存。

## 九、常见问题速查

| 现象 | 原因 | 处理 |
|---|---|---|
| `curl` 报 404 但文件里已有路由 | PM2 仍在跑旧代码 | `pm2 delete user-api` + `pm2 start server.js --name user-api` |
| 页面报 `Unexpected token '<' ... not valid JSON` | 请求返回了 404 HTML | F12 Network 查 Request URL，核对前后端路径与响应结构 |
| 前端请求全打到 `localhost:3000` | `.env.local` 或构建变量未更新 | 用 `VITE_API_URL=/api npm run build` 重新构建并复制 `dist` |
| `ident authentication failed` | `pg_hba.conf` 用 ident | 改为与 `rolpassword` 一致的 `md5` / `scram-sha-256` 并 reload |
| `password authentication failed` | 密码或哈希算法不匹配 | 用 `psql -h 127.0.0.1 -U appuser` 单独验证，核对 `pg_authid` |
| `sudo cat > /etc/...` 报 Permission denied | 重定向由普通用户执行 | 改用 `sudo tee /etc/... > /dev/null << 'EOF'` |
| Nginx 显示默认欢迎页 | 配置未生效或 reload 前旧响应 | `sudo nginx -t` 后 `sudo systemctl reload nginx`，再 `curl -I` 复核 |
| 刚启动 `Connection refused` | Prisma 冷启动需要几秒 | `sleep 2` 后重试，或 `pm2 logs user-api --lines 40 --nostream` |
| 接口 502 | 大模型地址/模型名/密钥不匹配 | 用后端 `.env` 直连 `LLM_API_URL` 看上游真实状态码 |

## 十、后续：域名与 HTTPS

中国大陆节点的 ECS 用 80/443 提供 Web 服务需要 **ICP 备案**：

1. 在阿里云注册域名并完成实名认证
2. 阿里云控制台 → ICP 备案（服务器剩余有效期需满足要求，不足先续费）
3. DNS 解析添加 A 记录：`@` 和 `www` → `47.116.105.245`
4. 修改 Nginx `server_name` 为域名；后端 `.env` 的 `CLIENT_ORIGIN` 改为新域名后 `pm2 delete` + `pm2 start`
5. 前端已使用相对路径 `/api`，**无需重新打包**
6. 阿里云申请免费 DV SSL 证书，Nginx 配置 443 并让 80 跳转 443

## 附：Vercel Serverless 备选

代码保留了一套 Vercel 入口（当前未启用，因账号手机号风控）：

- `user-api/api/index.js`：`const app = require("../server"); module.exports = app;`
- `user-api/vercel.json`：把所有路径重写到 `/api/index.js`
- 部署时 Root Directory 填 `user-api`，Build Command 填 `npx prisma generate`，`DATABASE_URL` 用 Neon pooled 串并追加 `&pgbouncer=true`

本地开发仍按 `README.md` 的 `npm run dev` 流程执行。
