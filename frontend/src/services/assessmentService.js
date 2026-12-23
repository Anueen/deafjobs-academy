import api from "./api";

import { db } from "./firebase";

import { collection, getDocs, query, orderBy } from "firebase/firestore";

// GET ALL ASSESSMENTS

export const getAssessments = async () => {
  const assessmentQuery = query(collection(db, "assessments"), orderBy("createdAt", "desc"));

  const snapshot = await getDocs(assessmentQuery);

  return snapshot.docs.map((document) => ({
    ...document.data(),
    id: document.id,
  }));
};

// CREATE ASSESSMENT

export const createAssessment = async (payload) => {
  const response = await api.post("/admin/assessments", payload);

  return response.data;
};

// GET ASSESSMENT DETAILS

export const getAssessmentById = async (id) => {
  const response = await api.get(`/admin/assessments/${id}`);

  return response.data;
};

// UPDATE ASSESSMENT

export const updateAssessment = async (id, payload, version) => {
  const response = await api.put(`/admin/assessments/${id}`, {
    version,
    assessment: payload,
  });

  return response.data;
};

// DELETE DRAFT ASSESSMENT

export const deleteAssessment = async (id) => {
  const response = await api.delete(`/admin/assessments/${id}`);

  return response.data;
};
export async function publishAssessment(id, version) {
  const response = await api.post(`/admin/assessments/${id}/publish`, { version });

  return response.data;
}

export async function closeAssessment(id, version) {
  const response = await api.post(`/admin/assessments/${id}/close`, { version });

  return response.data;
}

export async function archiveAssessment(id, version) {
  const response = await api.post(`/admin/assessments/${id}/archive`, { version });

  return response.data;
}
