import api from "./api";

// Get all submissions
export async function getSubmissions({ signal } = {}) {
  const response = await api.get("/admin/submissions", { signal });

  return response.data.submissions;
}

// Get submission details
export async function getSubmissionById(id, { signal } = {}) {
  const response = await api.get(`/admin/submissions/${id}`, { signal });

  return response.data.submission;
}

// Automatic grading
export async function gradeSubmission(id) {
  const response = await api.post(
    `/admin/submissions/${id}/grade`,
    {},
    {
      timeout: 60000,
    },
  );

  return response.data;
}

// Manual grading
export async function saveManualGrades(id, payload) {
  const response = await api.post(`/admin/submissions/${id}/manual-grade`, payload, {
    timeout: 60000,
  });

  return response.data;
}
