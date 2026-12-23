import api from "./api";

export async function publishResult(id) {
  const response = await api.post(
    `/admin/submissions/${id}/publish-result`,
    {}
  );

  return response.data;
}

export async function getStudentResults(
  { signal } = {}
) {
  const response = await api.get(
    "/student/results",
    { signal }
  );

  return response.data.results;
}

export async function getTeacherResults(
  { signal } = {}
) {
  const response = await api.get(
    "/admin/results",
    { signal }
  );

  return response.data.results;
}
