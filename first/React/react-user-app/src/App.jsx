import { useState, lazy, Suspense,useEffect } from "react";
import "./App.css";
import { Routes, Route, Link } from "react-router";

import UserCard from "./components/UserCard";
import SearchForm from "./components/SearchForm";
import useUsers from "./hooks/useUsers";
// import UserDetail from "./components/UserDetail";

import AddUserForm from "./components/AddUserForm";
import StatusMessage from "./components/StatusMessage";
import EditUserForm from "./components/EditUserForm";

import AiChatPanel from "./components/AiChatPanel";

import LoginForm from "./components/LoginForm";
import {clearAuth, getToken } from "./lib/api";




//详情页面进行路由懒加载 只有当进入详情路由时才下载
const UserDetail = lazy(() => import("./components/UserDetail"));

// const API_URL = "https://jsonplaceholder.typicode.com/users";

export default function App() {
  // const [users, setUsers] = useState([]);
  // const [userId, setUserId] = useState("");
  // const [loading, setLoading] = useState(false);
  // const [status, setStatus] = useState({ message: "", type: "" });
  // const lastRequestIdRef = useRef(0); // 用于追踪最后一次请求的 ID

  const [userId, setUserId] = useState("");
  const [currentUser, setCurrentUser] = useState(()=>{
    if(!getToken()) return null;
    try{
      return JSON.parse(localStorage.getItem("user") || "null")
    }catch{
      return null;
    }
  });

  function handleLogin(user){
    setCurrentUser(user)
    loadUsers()
  }
  function handleLogout(){
    clearAuth()
    setCurrentUser(null)
  }
  useEffect(()=>{
    function handleLogoutEvent(){
      setCurrentUser(null)
    }
    window.addEventListener("auth:logout",handleLogoutEvent)
    return ()=>{
      window.removeEventListener("auth:logout",handleLogoutEvent)
    }
  },[])


  const {
    users,
    loading,
    creating,
    status,
    deleteId,
    updatingId,
    updateUser,
    deleteUser,
    loadUsers,
    SearchUser,
    addUser,
  } = useUsers();
  const [editingUser,setEditingUser] = useState(null)
    if(!currentUser){
    return <LoginForm onLogin={handleLogin} />
  }

  // async function requestData(url, loadingMessage) {
  //   setLoading(true);
  //   setStatus({ message: loadingMessage, type: "" });
  //   setUsers([]);

  //   try {
  //     const response = await fetch(url);
  //     if (!response.ok) {
  //       throw new Error(`请求失败，状态码：${response.status}`);
  //     }
  //     const data = await response.json();
  //     setUsers(Array.isArray(data) ? data : [data]);
  //     setStatus({ message: "请求成功", type: "success" });
  //     return data;
  //   } catch (error) {
  //     setStatus({ message: "请求失败", type: "error" });
  //     return null;
  //   } finally {
  //     setLoading(false);
  //   }
  // }

  // async function loadUsers() {
  //   const data = await requestData(API_URL, "正在加载用户列表...");
  //   if (data) {
  //     setStatus({
  //       message: `用户列表加载成功, 共 ${data.length} 条记录`,
  //       type: "success",
  //     });
  //   }
  // }

  // const requestData = useCallback(async (url, loadingMessage) => {
  //   const requestId = ++lastRequestIdRef.current; // 生成新的请求 ID
  //   setLoading(true);
  //   setStatus({ message: loadingMessage, type: "" });
  //   setUsers([]);

  //   try {
  //     const response = await fetch(url);
  //     if (!response.ok) {
  //       throw new Error(`请求失败，状态码：${response.status}`);
  //     }
  //     const data = await response.json();

  //     if (requestId !== lastRequestIdRef.current) {
  //       return null;
  //     }

  //     setUsers(Array.isArray(data) ? data : [data]);
  //     setStatus({ message: "请求成功", type: "success" });
  //     return data;
  //   } catch (error) {
  //     if (requestId !== lastRequestIdRef.current) {
  //       return null;
  //     }

  //     setStatus({ message: "请求失败", type: "error" });
  //     return null;
  //   } finally {
  //     if (requestId === lastRequestIdRef.current) {
  //       setLoading(false);
  //     }
  //   }
  // }, []);

  // const loadUsers = useCallback(async () => {
  //   const data = await requestData(API_URL, "正在加载用户列表...");
  //   if (data) {
  //     setStatus({
  //       message: `用户列表加载成功, 共 ${data.length} 条记录`,
  //       type: "success",
  //     });
  //   }
  // }, [requestData]);

  // async function loadUsers() {
  //   const data = await requestData(API_URL, "正在加载用户列表...");
  //   if (data) {
  //     setStatus({
  //       message: `用户列表加载成功, 共 ${data.length} 条记录`,
  //       type: "success",
  //     });
  //   }
  // }

  // async function searchUser() {
  //   if (
  //     !userId.trim() ||
  //     isNaN(userId) ||
  //     Number(userId) < 1 ||
  //     Number(userId) > 10 ||
  //     !Number.isInteger(Number(userId))
  //   ) {
  //     setStatus({ message: "请输入有效的用户ID（1-10）", type: "error" });
  //     return;
  //   }

  //   const user = await requestData(`${API_URL}/${userId}`, "正在搜索用户...");
  //   if (user) {
  //     setStatus({ message: `用户搜索成功:${user.name}`, type: "success" });
  //   }
  // }

  // useEffect(() => {
  //   loadUsers();
  //   return () =>{
  //     lastRequestIdRef.current+=1; // 组件卸载时增加请求 ID，取消未完成的请求
  //   };
  // }, [loadUsers]);

  //   return (
  //     <main>
  //       <h1>用户信息查询</h1>
  //       <button onClick={loadUsers} disabled={loading}>
  //         {loading ? "正在加载..." : "加载用户列表"}
  //       </button>
  //       <SearchForm
  //         userId={userId}
  //         onUserIdChange={setUserId}
  //         onSearch={() => SearchUser(userId)}
  //         loading={loading}
  //       />
  //       {/* <section>
  //       <h2>查询个人用户</h2>
  //       <input
  //         type="number"
  //         placeholder="请输入用户ID（1-10）"
  //         value={userId}
  //         onChange={(e) => setUserId(e.target.value)}
  //         min={1}
  //         max={10}
  //         onKeyDown={(e) => {
  //           if (e.key === "Enter") {
  //             searchUser();
  //           }
  //         }}
  //       />
  //           <button onClick={searchUser} disabled={loading}>
  //       {loading ? "正在搜索..." : "搜索用户"}
  //     </button>
  //     </section> */}
  //       <p className={status.type} aria-live="polite">
  //         {status.message}
  //       </p>

  //       <div className="user-list">
  //         {users.length === 0 ? (
  //           <p>暂无用户数据</p>
  //         ) : (
  //           users.map((user) => (
  //             // <div key={user.id} className="user-card">
  //             //   <h3>{user.name}</h3>
  //             //   <p><strong>用户名:</strong> {user.name}</p>
  //             //   <p><strong>Email:</strong> {user.email}</p>
  //             //   <p><strong>电话:</strong> {user.phone}</p>
  //             //   <p><strong>网站:</strong> {user.website}</p>
  //             // </div>

  //             // 父组件传递数据给子组件
  //             // 通过 props 传递数据给子组件
  //             // key 属性用于帮助 React 识别哪些元素改变了、添加了或删除了。它应该是唯一的，通常使用数据的唯一标识符（如 id）。
  //             <UserCard key={user.id} user={user} />
  //           ))
  //         )}
  //       </div>
  //     </main>
  //   );
  // }

  return (
    <main className="app">
      <nav className="topbar">
        <Link to="/" className="brand">
          用户管理台
        </Link>
        <div className="nav-user">
          <span className="user-chip">
            <span className="avatar" aria-hidden="true">
              {currentUser?.name?.charAt(0) || "?"}
            </span>
            {currentUser?.name}
          </span>
          <button type="button" className="btn-ghost" onClick={handleLogout}>
            退出登录
          </button>
        </div>
      </nav>

      <Suspense fallback={<p className="loading-text">正在加载...</p>}>
        <Routes>
          <Route
            path="/"
            element={
              <div className="page">
                <header className="page-header">
                  <h1>用户信息查询</h1>
                  <p className="page-subtitle">管理用户列表，或向碳排放 AI 助手提问</p>
                </header>

                <section className="panel manage-panel">
                  <div className="panel-head">
                    <h2>用户管理</h2>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={loadUsers}
                      disabled={loading}
                    >
                      {loading ? "正在加载..." : "加载用户列表"}
                    </button>
                  </div>
                  <div className="manage-grid">
                    <SearchForm
                      userId={userId}
                      onUserIdChange={setUserId}
                      onSearch={() => SearchUser(userId)}
                      loading={loading}
                    />
                    <AddUserForm creating={creating} onAddUser={addUser} />
                  </div>
                </section>

                <StatusMessage status={status} />

                <AiChatPanel />

                {editingUser && (
                  <EditUserForm
                    key={editingUser.id}
                    user={editingUser}
                    saving={updatingId === editingUser.id}
                    onSave={updateUser}
                    onCancle={() => setEditingUser(null)}
                  ></EditUserForm>
                )}

                <div className="section-title-row">
                  <h2>用户列表</h2>
                  {users.length > 0 && (
                    <span className="section-count">共 {users.length} 位用户</span>
                  )}
                </div>

                <div className="user-list">
                  {users.length === 0 ? (
                    <p className="empty-state">暂无用户数据，点击“加载用户列表”获取数据</p>
                  ) : (
                    users.map((user) => (
                      <UserCard
                        key={user.id}
                        user={user}
                        deleting={deleteId === user.id}
                        onDelete={deleteUser}
                        onEdit={() => setEditingUser(user)}
                      />
                    ))
                  )}
                </div>
              </div>
            }
          />
          {/* <Route path="/users/:userId" element={<UserDetail users={users} loading={loading} />} /> */}
          <Route path="/users/:userId" element={<UserDetail />} />
        </Routes>
      </Suspense>
    </main>
  );
}
