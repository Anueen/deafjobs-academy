import api from "./api";
import { db } from "./firebase";

import { collection, getDocs, query, where } from "firebase/firestore";

export const createStudent = async (data) => {
  const response = await api.post("/admin/students", data);

  return response.data;
};

export const getStudents = async () => {
  const studentsQuery = query(collection(db, "users"), where("role", "==", "student"));

  const snapshot = await getDocs(studentsQuery);

  return snapshot.docs.map((doc) => ({
    ...doc.data(),
    id: doc.id,
  }));
};
export const updateStudent = async (id, data) => {
  const response = await api.patch(
    `/admin/students/${id}`,
    data
  );

  return response.data;
};

export const updateStudentStatus = async (id, active) => {
  const response = await api.patch(
    `/admin/students/${id}/status`,
    { active }
  );

  return response.data;
};
export const changeStudentPassword = async (id, password) => {
  const response = await api.patch(
    `/admin/students/${id}/password`,
    { password }
  );

  return response.data;
};
