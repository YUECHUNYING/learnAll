![alt text](image.png) 前后端联调 端口不同 跨域
# 前后端服务端口不同【源就不同】 浏览器会阻止前端js读取跨源响应，除非后端明确返回CORS响应头
# 1、后端安装CORS中间件 npm install cors
# 2、配置Express

Invoke-RestMethod -Method Post `
  -Uri "http://localhost:3000/api/users" `
  -ContentType "application/json" `
  -Body '{"name":"张三","email":"zhangsan@example.com"}'

在powershell中测试接口 【】
用环境变量配置端口和CORS
Node.js不会自动读取.env文件，需要dotenv
新建.env文件
.env.example是配置模板，可以提交到Git; 
.env保存本机实际配置，不应提交

所有以VITE_开头的变量都会进入浏览器构建产物，用户可以看到
所以下面内容绝不能放进前端环境变量：数据库密码、大模型API Key 支付密钥 JWT签名密钥 【密钥只保存在后端环境变量中】


git status
如果 .env 已经被 Git 跟踪，仅添加 .gitignore 不够，还需要先从 Git 索引移除 : git rm --cached .env
npm run lint
npm run build


PATCH局部更新接口，Patch和put的区别是patch只更新提交的字段，对于没提交的字段保持不变

现在的数据users=[] 是保存在node.js的进程内存中，重启后端数据会消失；无法方便的进行复杂查询、多个后端实例不能共享同一份数据；并发修改时容易出现冲突
用PostgreSQL:数据会保存到磁盘上

prisma 命令行、模型生成等开发工具
@prisma/client Node.js中操作数据库的客户端
npm install prisma@6 @prisma/client@6

初始化Prisma
npx prisma init --datasource-provider postgresql

在后端.env文件中添加：
DATABASE_URL="postgresql://postgres:你的密码@localhost:5432/user_system"
读取现有数据表：
npx prisma db pull
 生成 Prisma Client:
npx prisma generate
检查是否成功
npx prisma validate


【版本号升级及推送远端】 【后续尝试自动发版】
npm version patch -m "chore: bump version to %s"

把 package.json（及锁文件）的版本改为 1.0.1
自动 git commit，提交信息就是 chore: bump version to 1.0.1
自动打 tag v1.0.1（v 前缀是 npm 默认的 tag 命名）

git push origin XXX && git push origin --tags。


同步表结构的命令
cd F:\Work2026\Main\learnAll\user-api
npx prisma db push
npx prisma generate


