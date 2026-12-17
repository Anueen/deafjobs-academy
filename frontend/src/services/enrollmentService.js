import api from "./api";
import { db } from "./firebase";

import { collection, getDocs, query, where } from "firebase/firestore";

export const getEnrollments = async () => {
  const snapshot = await getDocs(collection(db, "enrollments"));

  return snapshot.docs.map((doc) => ({
    ...doc.data(),
    id: doc.id,
  }));
};

export const getBatchEnrollments = async (batchId) => {
  const enrollmentQuery = query(collection(db, "enrollments"), where("batchId", "==", batchId));

  const snapshot = await getDocs(enrollmentQuery);

  return snapshot.docs.map((doc) => ({
    ...doc.data(),
    id: doc.id,
  }));
};

export const enrollStudent = async (data) => {
  const response = await api.post("/admin/enrollments", data);

  return response.data;
};

export const updateEnrollmentStatus = async (id, status) => {
  const response = await api.patch(`/admin/enrollments/${id}/status`, { status });

  return response.data;
};
