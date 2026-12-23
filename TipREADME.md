![alt text](image.png) 前后端联调 端口不同 跨域
# 前后端服务端口不同【源就不同】 浏览器会阻止前端js读取跨源响应，除非后端明确返回CORS响应头
# 1、后端安装CORS中间件 npm install cors
# 2、配置Express

Invoke-RestMethod -Method Post `
  -Uri "http://localhost:3000/api/users" `
  -ContentType "application/json" `
  -Body '{"name":"张三","email":"zhangsan@example.com"}'

在powershell中测试接口 【】
