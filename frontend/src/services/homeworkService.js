import api from "./api";

export async function submitPhotoHomework(
  assessmentId,
  photos
) {
  const formData = new FormData();

  photos.forEach((photo) => {
    formData.append("photos", photo);
  });

  const response = await api.post(
    `/student/homework/${assessmentId}/submit`,
    formData,
    {
      headers: {
        "Content-Type": undefined,
      },
      timeout: 60000,
    }
  );

  return response.data;
}

export async function getHomeworkSubmissions(
  assessmentId,
  { signal } = {}
) {
  const response = await api.get(
    `/student/homework/${assessmentId}/submissions`,
    { signal }
  );

  return response.data;
}

export async function getHomeworkPhoto(
  submissionId,
  index,
  { signal } = {}
) {
  const response = await api.get(
    `/homework/photos/${submissionId}/${index}`,
    {
      responseType: "blob",
      signal,
    }
  );

  return response.data;
}
