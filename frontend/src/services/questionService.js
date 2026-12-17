import api from "./api";
import { db } from "./firebase";

import { collection, getDocs, query, orderBy } from "firebase/firestore";

// GET ALL QUESTIONS
export const getQuestions = async () => {
  const questionsQuery = query(collection(db, "questions"), orderBy("createdAt", "desc"));

  const snapshot = await getDocs(questionsQuery);

  return snapshot.docs.map((document) => ({
    ...document.data(),
    id: document.id,
  }));
};

// CREATE QUESTION
export const createQuestion = async (data) => {
  const response = await api.post("/admin/questions", data);

  return response.data;
};

// DECODE FIRESTORE REST VALUES
const decodeValue = (value) => {
  if ("nullValue" in value) {
    return null;
  }

  if ("stringValue" in value) {
    return value.stringValue;
  }

  if ("booleanValue" in value) {
    return value.booleanValue;
  }

  if ("integerValue" in value) {
    return Number(value.integerValue);
  }

  if ("doubleValue" in value) {
    return value.doubleValue;
  }

  if ("timestampValue" in value) {
    return new Date(value.timestampValue);
  }

  if ("arrayValue" in value) {
    return (value.arrayValue.values || []).map(decodeValue);
  }

  if ("mapValue" in value) {
    return decodeFields(value.mapValue.fields || {});
  }

  throw new Error("Unsupported Firestore value");
};

const decodeFields = (fields = {}) =>
  Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decodeValue(value)]));

// GET QUESTION WITH ANSWER KEY
export const getQuestionById = async (id) => {
  const response = await api.get(`/admin/questions/${encodeURIComponent(id)}`);

  const data = response.data;

  return {
    id: data.questionId,
    question: decodeFields(data.question.fields),
    answer: decodeFields(data.answer.fields),
  };
};
export const updateQuestion = async (id, data) => {
  const response = await api.put(`/admin/questions/${encodeURIComponent(id)}`, data);

  return response.data;
};

export const updateQuestionStatus = async (id, active) => {
  const response = await api.patch(`/admin/questions/${encodeURIComponent(id)}/status`, { active });

  return response.data;
};
export const importQuestions = async (questions) => {
  const response = await api.post("/admin/questions/bulk/import", { questions });

  return response.data;
};
