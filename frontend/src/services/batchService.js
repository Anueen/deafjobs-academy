import api from "./api";
import { db } from "./firebase";

import { collection, getDocs, query, orderBy } from "firebase/firestore";

export const getBatches = async () => {
  const batchesQuery = query(collection(db, "batches"), orderBy("createdAt", "desc"));

  const snapshot = await getDocs(batchesQuery);

  return snapshot.docs.map((doc) => ({
    ...doc.data(),
    id: doc.id,
  }));
};

export const createBatch = async (data) => {
  const response = await api.post("/admin/batches", data);

  return response.data;
};

export const updateBatchStatus = async (id, status) => {
  const response = await api.patch(`/admin/batches/${id}/status`, { status });

  return response.data;
};
export const updateBatch = async (id, data) => {
  const response = await api.patch(
    `/admin/batches/${id}`,
    data
  );

  return response.data;
};
