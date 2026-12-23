import api from "./api";

export async function getStudentAssessments({ signal } = {}) {
  const response = await api.get("/student/assessments", { signal });

  return response.data;
}

export async function getStudentAssessmentById(id, { signal } = {}) {
  const response = await api.get(`/student/assessments/${encodeURIComponent(id)}`, { signal });

  return response.data;
}

export async function startAssessmentAttempt(assessmentId) {
  const response = await api.post("/student/attempts/start", {
    assessmentId,
  });

  return response.data;
}

export async function getAssessmentAttempt(attemptId, { signal } = {}) {
  const response = await api.get(`/student/attempts/${encodeURIComponent(attemptId)}`, { signal });

  return response.data;
}

export async function saveAssessmentResponse(attemptId, questionId, response, revision = 0) {
  const result = await api.put(`/student/attempts/${encodeURIComponent(attemptId)}/response`, {
    questionId,
    response,
    revision,
  });

  return result.data;
}

export async function submitAssessmentAttempt(attemptId, version) {
  const response = await api.post(`/student/attempts/${encodeURIComponent(attemptId)}/submit`, {
    version,
  });

  return response.data;
}
