import api from "./api";

export const getCurrentUser = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};

export const checkBackendHealth = async () => {
  const response = await api.get("/health");
  return response.data;
};

export const checkTeacherAccess = async () => {
  const response = await api.get("/admin/check");
  return response.data;
};

export const checkDatabaseAccess = async () => {
  const response = await api.get("/admin/database-check");
  return response.data;
};
