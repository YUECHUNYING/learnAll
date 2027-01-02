import { useEffect, useState } from "react";
import {apiFetch} from "../lib/api";

// const API_URL = "https://jsonplaceholder.typicode.com/users";
// const API_URL = "http://localhost:3000/api/users"; // 使用本地 API 服务器
// const API_URL = import.meta.env.VITE_API_URL

export default function useUser(userId) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const id = Number(userId);
  const isValid =
    userId !== undefined &&
    Number.isInteger(id) &&
    id >= 1;

  useEffect(() => {
    if (!isValid) return;

    const controller = new AbortController();

    async function loadUser() {
      setLoading(true);
      setError("");
      setUser(null);

      try {
        const response = await apiFetch(`/users/${id}`, {
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error(`请求失败，状态码：${response.status}`);
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setUser(data);
        }
      } catch (err) {
        if (err.name === "AbortError") return;

        if (!controller.signal.aborted) {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    // 这里启动的是外部 API 请求，不是直接更新 DOM。
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadUser();

    return () => {
      controller.abort();
    };
  }, [id, isValid]);

  return {
    user,
    loading,
    error,
    isValid
  };
}
