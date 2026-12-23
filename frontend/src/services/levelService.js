import { collection, getDocs, query, orderBy } from "firebase/firestore";
import api from "./api";
import { db } from "./firebase";

export const getLevels = async () => {
  const q = query(collection(db, "levels"), orderBy("order", "asc"));

  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    ...doc.data(),
    id: doc.id,
  }));
};

export const getTopics = async () => {
  const q = query(collection(db, "topics"), orderBy("order", "asc"));

  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    ...doc.data(),
    id: doc.id,
  }));
};
export const createTopic = async (data) => {
  const response = await api.post("/admin/topics", data);

  return response.data;
};

export const updateTopic = async (id, data) => {
  const response = await api.patch(`/admin/topics/${id}`, data);

  return response.data;
};

export const disableTopic = async (id) => {
  const response = await api.delete(`/admin/topics/${id}`);

  return response.data;
};
export const importLevelOneTopics = async () => {
  const response = await api.post("/admin/topics/seed/level-1");

  return response.data;
};

/* PREVIEW TOPICS IMPORT */

export const previewTopicsImport = async (topics) => {
  const response = await api.post("/admin/topics/import/preview", {
    topics,
  });

  return response.data;
};

/* EXECUTE TOPICS IMPORT */

export const importTopics = async (topics) => {
  const response = await api.post(
    "/admin/topics/import",
    {
      topics,
    },
    {
      timeout: 60000,
    },
  );

  return response.data;
};
