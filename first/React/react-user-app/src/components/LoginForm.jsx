// 注册、登录双模式
import { useState } from "react";
import { apiFetch, saveAuth } from "../lib/api";

export default function LoginForm({ onLogin }) {
  const [mode, setMode] = useState("login"); // login or register
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setSuccess("");
    setPassword("");
    setConfirmPassword("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      if (mode === "register") {
        if (password !== confirmPassword) {
          throw new Error("两次输入的密码不一致");
        }
        const response = await apiFetch("/auth/register", {
          method: "POST",
          body: JSON.stringify({ name, email, password }),
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "注册失败");
        }
        switchMode("login");
        setEmail(data.email ?? email);
        setSuccess("注册成功，请登录");
        return;
      }

      const response = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "登录失败");
      }
      saveAuth(data.token, data.user);
      onLogin(data.user);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">碳排放智能助手</div>
        <h1>{mode === "login" ? "欢迎回来" : "创建账号"}</h1>
        <p className="auth-subtitle">
          {mode === "login"
            ? "登录后即可管理用户并使用 AI 助手"
            : "注册一个新账号，开始使用全部功能"}
        </p>

        <div className="auth-tabs" role="tablist" aria-label="登录或注册">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={`auth-tab${mode === "login" ? " active" : ""}`}
            onClick={() => switchMode("login")}
            disabled={loading}
          >
            登录
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={`auth-tab${mode === "register" ? " active" : ""}`}
            onClick={() => switchMode("register")}
            disabled={loading}
          >
            注册
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="auth-form-fields">
            {mode === "register" && (
              <label className="field">
                <span>姓名</span>
                <input
                  type="text"
                  value={name}
                  placeholder="请输入姓名"
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  required
                />
              </label>
            )}
            <label className="field">
              <span>邮箱</span>
              <input
                type="email"
                value={email}
                placeholder="you@example.com"
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                required
              />
            </label>
            <label className="field">
              <span>密码</span>
              <input
                type="password"
                value={password}
                placeholder="请输入密码"
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                required
              />
            </label>
            {mode === "register" && (
              <label className="field">
                <span>确认密码</span>
                <input
                  type="password"
                  value={confirmPassword}
                  placeholder="请再次输入密码"
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                />
              </label>
            )}
          </div>

          <button type="submit" className="btn-primary auth-submit" disabled={loading}>
            {loading
              ? `正在${mode === "login" ? "登录" : "注册"}中...`
              : mode === "login"
                ? "登录"
                : "注册"}
          </button>

          {error && (
            <p className="auth-alert error" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="auth-alert success" role="alert">
              {success}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
