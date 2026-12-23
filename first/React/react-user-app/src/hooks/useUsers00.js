import { useState, useEffect } from "react";
const API_URL = "https://jsonplaceholder.typicode.com/users";
export default function useUsers(userId) {
  const [user, setUser] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const id = Number(userId);
  const isValidId =
    userId !== undefined && Number.isInteger(id) && id >= 1 && id <= 10;
  useEffect(() => {
    if (!isValidId) return;
    const controller = new AbortController();
    const signal = controller.signal;
    async function loadUser() {
      setLoading(true);
      setError("");
      setUser(null);

      try {
        const response = await fetch(`${API_URL}/${id}`, { signal });
        if (!response.ok) {
          throw new Error(`请求失败，状态码：${response.status}`);
        }
        const data = await response.json();
        if (!controller.signal.aborted) {
          setUser(data);
        }
      } catch (error) {
        if (error.name === "AbortError") {
          console.log("请求被取消");
          return;
        }
        if (!controller.signal.aborted) {
          setError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadUser();
    return () => {
      controller.abort();
    };
  }, [id, isValidId]);
  return { user, loading, error, isValidId };
}
