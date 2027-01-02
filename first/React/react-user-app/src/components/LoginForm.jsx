// 注册、登录双模式
import { useState } from "react";
import { apiFetch,saveAuth } from "../lib/api";

export default function LoginForm({onLogin}){
    const [mode,setMode] = useState("login") // login or register
    const [name,setName] = useState("")

    const [email,setEmail] = useState("")
    const [password,setPassword] = useState("")
    const [confirmPassword,setConfirmPassword] = useState("")
    const [loading,setLoading] = useState(false)
    const [error,setError] = useState("")
    const [success,setSuccess] = useState("")

    function switchMode(nextMode){
        setMode(nextMode)
        setError("")
        setSuccess("")
        setPassword("")
        setConfirmPassword("")
    }


    async function handleSubmit(event) {
        event.preventDefault();
        setLoading(true)
        setError("")
        setSuccess("")
        try{
            if(mode === "register"){
                if(password !== confirmPassword){
                    throw new Error("两次输入的密码不一致")
                }
                const response = await apiFetch("/auth/register",{
                    method:"POST",
                    body:JSON.stringify({name,email,password})
                })
                const data = await response.json()
                if(!response.ok){
                    throw new Error(data.message || "注册失败")
                }
                setSuccess("注册成功，请登录")
                setEmail(data.email)
                switchMode("login")
                return;
            }
 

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
            <h1>{mode === "login" ? "用户登录" : "用户注册"}</h1>
            {mode === "register" && (
                <label>
                    姓名：<input type="text" value={name} onChange={(event)=>setName(event.target.value)} autoComplete="name" required/>
                </label>
            )}
            <label>
                邮箱：<input type="email" value={email} onChange={(event)=>setEmail(event.target.value)} autoComplete="username" required/>
            </label>
                <label>
                密码<input type="password" value={password} onChange={(event)=>setPassword(event.target.value)} autoComplete="current-password" required/>
            </label>
            {mode === "register" && (
                <label>
                    确认密码：<input type="password" value={confirmPassword} onChange={(event)=>setConfirmPassword(event.target.value)} autoComplete="current-password" required/>
                </label>
            )}
            <button type="submit" disabled={loading}>{loading?`正在${mode === "login" ? "登录" : "注册"}中...`:mode === "login" ? "登录" : "注册"}</button>
            <button type="button" onClick={()=>switchMode(mode === "login" ? "register" : "login")} disabled={loading}>
                {mode === "login" ? "没有账号？注册" : "已有账号？登录"}
            </button>
            {error && <p role="alert">{error}</p>}
            {success && <p role="alert">{success}</p>}
        </form>
    )
    
}