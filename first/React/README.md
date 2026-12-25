# React项目
# node --version
# npm create vite@latest react-user-app -- --template react

# JSX 中使用 className <div className="user-card"> 
# <button onClick={loadUsers}>
# Effect在渲染后执行 组件挂载显示初始界面、执行Effect，请求用户列表，更新state，显示用户数据
# 页面打开后自动请求用户数据列表，这需要用到Effect

# useEffect(fn) 每次渲染后都执行
# useEffect(fn,[]) 挂载时执行
# useEffect(fn,[loadUsers]) 挂载时执行，loadUsers变化再执行
# 开发模式下请求两次。 这是 React Strict Mode 的正常行为。​ React 故意额外执行一次 Effect，用来检查副作用是否正确。生产构建不会这样重复。
# 不要为了消除开发环境的两词请求而删除StrictMode，不要用变量强行禁止第二次执行，学习如何取消或者忽略过期请求，避免快速操作时旧结果覆盖新结果

# 解决救请求覆盖新请求的问题，每次请求有一个编号，只有最新编号允许更新页面
# 1、导入useRef 【适合保存会变化但是不需要显示在页面上的数据，修改它也不会触发重新渲染】

# 创建hooks，关注数据怎么获取

# 路由，页面的跳转 1、安装react router  npm install react-router
# 当前react router的声明式路由
# BrowserRouter Routes Route Link useParams
# BrowserRouter 负责React应用支持URL路由，切换页面时不会整页刷新
# <Link to={"/user/2"}>
# 普通a标签href跳转会导致整页刷新，Link只更新需要变化的react组件

# 路由懒加载 1、lazy 不要写在App函数内，否则组件重新渲染可能会反复创建懒加载组件 2、用Suspense包裹路由 Suspense处理的事组件代码加载
# lazy加载 打包后 除了主文件外 会生成一个相关的独立js文件 【动态导入会生成一个独立的代码文件，只有执行到的时候才下载】
# 静态加载 import 会立即加载组件代码 lazy实现按需加载 Suspense实现代码加载期间显示的备用界面 【懒加载组件必须默认导出 】


使用vite环境变量
新建.env.local
vite只把以VITE_开头的变量直接暴露给前端代码
新建.env.example

注意：箭头函数后面没有{}，表达式的结果会自动成为返回值
完全等价于：
()=>{return arr.filter(a=>a.id==id)}
()=>arr.filter(a=>a.id==id)


