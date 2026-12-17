import axios from "axios";
import { auth } from "./firebase";
import { signOut } from "firebase/auth";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(async (config) => {
  const user = auth.currentUser;

  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    if (
      error.response?.status === 401 &&
      error.response?.data?.code === "SESSION_REVOKED"
    ) {
      await signOut(auth);
    }

    return Promise.reject(error);
  }
);
export default api;
