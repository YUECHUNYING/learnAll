import { useState } from "react";
import { apiFetch,saveAuth } from "../lib/api";

export default function LoginForm({onLogin}){
    const [email,setEmail] = useState("")
    const [password,setPassword] = useState("")
    const [loading,setLoading] = useState(false)
    const [error,setError] = useState("")

    async function handleSubmit(event) {
        event.preventDefault();
        setLoading(true)
        setError("")
        try{
            const response = await apiFetch("/auth/login",{
                method:"POST",
                body:JSON.stringify({email,password})
            })
            const data = await response.json()
            if(!response.ok){
                throw new Error(data.message || "登录失败")
            }
            saveAuth(data.token,data.user)
            onLogin(data.user)
        }catch(error){
            setError(error.message)
        }finally{
            setLoading(false)
        }  
    }

    return (
        <form onSubmit={handleSubmit}>
            <h1>用户登录</h1>
            <label>
                邮箱：<input type="email" value={email} onChange={(event)=>setEmail(event.target.value)} autoComplete="username" required/>
            </label>
                <label>
                密码<input type="password" value={password} onChange={(event)=>setPassword(event.target.value)} autoComplete="current-password" required/>
            </label>
            <button type="submit" disabled={loading}>{loading?"正在登录中...":"登录"}</button>
            {error && <p role="alert">{error}</p>}
        </form>
    )
    
}