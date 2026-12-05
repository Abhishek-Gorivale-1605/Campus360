import axios from "axios";

const TOKEN_KEY = "campus360_token";
const USER_KEY = "campus360_user";

// Single Axios instance used across the app so base URL and headers stay in one place
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token from localStorage to every outgoing request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Clear stored session when an authenticated request gets 401 Unauthorized
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error?.config?.url || "";
    if (error?.response?.status === 401 && !requestUrl.includes("/auth/login")) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      window.dispatchEvent(new Event("campus360:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export { TOKEN_KEY, USER_KEY };
export default api;
