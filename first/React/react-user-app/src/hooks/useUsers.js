import { useState, useEffect, useCallback, useRef } from "react";
// const API_URL = "https://jsonplaceholder.typicode.com/users";
// const API_URL = "http://localhost:3000/api/users"; // 使用本地 API 服务器
// const API_URL = import.meta.env.VITE_API_URL;
import { apiFetch, getToken } from "../lib/api";


export default function useUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ message: "", type: "" });
  const [deleteId, setDeleteId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const lastRequestIdRef = useRef(0); // 用于追踪最后一次请求的 ID

  const [creating, setCreating] = useState(false);

  const requestData = useCallback(async (url, loadingMessage) => {
    const requestId = ++lastRequestIdRef.current; // 生成新的请求 ID
    setLoading(true);
    setStatus({ message: loadingMessage, type: "" });
    setUsers([]);

    try {
      const response = await apiFetch(url);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `请求失败，状态码：${response.status}`);
      }

      if (requestId !== lastRequestIdRef.current) {
        return null;
      }

      setUsers(Array.isArray(data) ? data : [data]);
      setStatus({ message: "请求成功", type: "success" });
      return data;
    } catch (error) {
      if (requestId !== lastRequestIdRef.current) {
        return null;
      }

      setStatus({ message: error.message, type: "error" });
      return null;
    } finally {
      if (requestId === lastRequestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const loadUsers = useCallback(async () => {
    const data = await requestData("/users", "正在加载用户列表...");
    if (data) {
      setStatus({
        message: `用户列表加载成功, 共 ${data.length} 条记录`,
        type: "success",
      });
    }
  }, [requestData]);

  const SearchUser = useCallback(
    async (userIdVal) => {
      const rawValue = String(userIdVal).trim();
      const userId = Number(userIdVal);
      if (!rawValue || userId < 1 || !Number.isInteger(userId)) {
        lastRequestIdRef.current += 1; // 增加请求 ID，取消未完成的请求
        setLoading(false);
        setUsers([]);
        setStatus({ message: "请输入有效的用户ID", type: "error" });
        return;
      }
      const user = await requestData(`/users/${userId}`, "正在搜索用户...");
      if (user) {
        setStatus({ message: "用户搜索成功", type: "success" });
      }
    },
    [requestData],
  );

  // 新增用户
  const addUser = useCallback(async (userData) => {
    const requestId = ++lastRequestIdRef.current;

    setCreating(true);
    setStatus({ message: "正在新增用户...", type: "" });

    try {
      const response = await apiFetch("/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(userData),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "新增用户失败");
      }
      if (requestId !== lastRequestIdRef.current) {
        return null;
      }
      setUsers((currentUsers) => [...currentUsers, data]);
      setStatus({
        message: "用户新增成功",
        type: "success",
      });
      return data;
    } catch (error) {
      if (requestId === lastRequestIdRef.current) {
        setStatus({
          message: error.message,
          type: "error",
        });
      }
      return null;
    } finally {
      if (requestId === lastRequestIdRef.current) {
        setCreating(false);
      }
    }
  }, []);

  // 删除用户
  const deleteUser = useCallback(async (id) => {
    if (!Number.isInteger(id) || id < 1) return false;
    const requestId = ++lastRequestIdRef.current;
    setDeleteId(id);
    setStatus({ message: "正在删除用户", type: "" });
    try {
      const response = await apiFetch(`/users/${id}`, {
        method: "DELETE",
      });
      if (response.status == 204) {
        if (requestId !== lastRequestIdRef.current) {
          return false;
        }
        setUsers((currentUsers) =>
          currentUsers.filter((user) => user.id !== id),
        );
        setStatus({
          message: "用户删除成功",
          type: "success",
        });
        return true;
      }
      const data = await response.json();
      throw new Error(data.message || "删除失败");
    } catch (error) {
      if (requestId === lastRequestIdRef.current) {
        setStatus({
          message: error.message,
          type: "error",
        });
      }

      return false;
    } finally {
      if (requestId === lastRequestIdRef.current) {
        setDeleteId(null);
      }
    }
  }, []);

  //编辑用户
  const updateUser = useCallback(async (id, updates) => {
    if (!Number.isInteger(id) || id < 1) return false;

    const requestId = ++lastRequestIdRef.current;
    setUpdatingId(id);
    setStatus({ message: "正在修改用户资料", type: "" });
    try {
      const response = await apiFetch(`/users/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updates),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "更新失败");
      }
      if (requestId !== lastRequestIdRef.current) return false;
      setUsers((currentUsers) =>
        currentUsers.map((user) => (user.id == id ? data : user)),
      );

      setStatus({
        message: "用户资料更新成",
        type: "success",
      });
      return true;
    } catch (error) {
      if (requestId === lastRequestIdRef.current) {
        setStatus({
          message: error.message,
          type: "error",
        });
      }

      return false;
    } finally {
      if (requestId === lastRequestIdRef.current) {
        setUpdatingId(null);
      }
    }
  }, []);

  useEffect(() => {
    if(!getToken()) return; // 如果没有 token，则不加载用户列表
    // 加载函数会请求外部 API；这里允许其启动异步加载流程。
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadUsers();
    return () => {
      lastRequestIdRef.current += 1; // 组件卸载时增加请求 ID，取消未完成的请求
    };
  }, [loadUsers]);

  return {
    users,
    loading,
    creating,
    status,
    deleteId,
    updatingId,
    loadUsers,
    SearchUser,
    addUser,
    deleteUser,
    updateUser
  };
}
