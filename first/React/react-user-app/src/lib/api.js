const configuredApiUrl = import.meta.env.VITE_API_URL;
export const API_BASE_URL = configuredApiUrl.replace(/\/users\/?$/, "");
export function getToken() {
  return localStorage.getItem("token");
}

export function saveAuth(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

export async function apiFetch(path, options = {}) {
    const token = getToken()
    const headers = {...options.headers}
    if(token){
        headers.Authorization = `Bearer ${token}`
    }
    if(!headers["Content-Type"] && options.body){
        headers["Content-Type"] = "application/json"
    }
    return fetch(`${API_BASE_URL}${path}`,{
        ...options,
        headers,
    })
    
}