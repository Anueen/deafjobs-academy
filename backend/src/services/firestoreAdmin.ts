import { getGoogleAccessToken } from "./googleAuth";
import type { Env } from "../types/env";

type Bindings = Env["Bindings"];

// SUPPORTED FIRESTORE VALUES
export type FieldValue =
  | string
  | number
  | boolean
  | Date
  | null
  | FieldValue[]
  | { [key: string]: FieldValue };

export type FirestoreFields = Record<string, FieldValue>;

type EncodedValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { timestampValue: string }
  | { nullValue: null }
  | { arrayValue: { values: EncodedValue[] } }
  | { mapValue: { fields: Record<string, EncodedValue> } };

// FIRESTORE BASE URL
const getBaseUrl = (env: Bindings) =>
  `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;

// ENCODE INDIVIDUAL VALUE
const encodeValue = (value: FieldValue): EncodedValue => {
  // NULL
  if (value === null) {
    return { nullValue: null };
  }

  // DATE
  if (value instanceof Date) {
    return {
      timestampValue: value.toISOString(),
    };
  }

  // STRING
  if (typeof value === "string") {
    return {
      stringValue: value,
    };
  }

  // BOOLEAN
  if (typeof value === "boolean") {
    return {
      booleanValue: value,
    };
  }

  // NUMBER
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error("Invalid numeric value");
    }

    if (Number.isSafeInteger(value)) {
      return {
        integerValue: String(value),
      };
    }

    return {
      doubleValue: value,
    };
  }

  // ARRAY
  if (Array.isArray(value)) {
    if (value.some(Array.isArray)) {
      throw new Error("Firestore does not support directly nested arrays");
    }

    return {
      arrayValue: {
        values: value.map(encodeValue),
      },
    };
  }

  // NESTED OBJECT
  if (typeof value === "object") {
    return {
      mapValue: {
        fields: encodeFields(value),
      },
    };
  }

  throw new Error("Unsupported Firestore value");
};

// ENCODE ALL DOCUMENT FIELDS
const encodeFields = (data: FirestoreFields): Record<string, EncodedValue> =>
  Object.fromEntries(Object.entries(data).map(([key, value]) => [key, encodeValue(value)]));

// CUSTOM FIRESTORE ERROR
export class FirestoreError extends Error {
  constructor(public status: number) {
    super(`Firestore operation failed: ${status}`);

    this.name = "FirestoreError";
  }
}

// COMMON FIRESTORE REQUEST
const firestoreRequest = async <T = unknown>(
  env: Bindings,
  path: string,
  options: RequestInit = {},
): Promise<T> => {
  const token = await getGoogleAccessToken(env);

  const response = await fetch(`${getBaseUrl(env)}/${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new FirestoreError(response.status);
  }

  return (await response.json()) as T;
};

// GET DOCUMENT
export const getDocument = async <T = unknown>(
  env: Bindings,
  collection: string,
  id: string,
): Promise<T> =>
  firestoreRequest<T>(env, `${encodeURIComponent(collection)}/${encodeURIComponent(id)}`);

// CREATE DOCUMENT
export const createDocument = async (
  env: Bindings,
  collection: string,
  data: FirestoreFields,
  id?: string,
) => {
  const path = encodeURIComponent(collection);

  return firestoreRequest(env, id ? `${path}?documentId=${encodeURIComponent(id)}` : path, {
    method: "POST",
    body: JSON.stringify({
      fields: encodeFields(data),
    }),
  });
};

// UPDATE DOCUMENT
export const updateDocument = async (
  env: Bindings,
  collection: string,
  id: string,
  data: FirestoreFields,
) => {
  const params = new URLSearchParams();

  Object.keys(data).forEach((key) => {
    params.append("updateMask.fieldPaths", key);
  });

  params.set("currentDocument.exists", "true");

  return firestoreRequest(
    env,
    `${encodeURIComponent(collection)}/${encodeURIComponent(id)}?${params}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        fields: encodeFields(data),
      }),
    },
  );
};

// DELETE DOCUMENT
export const deleteDocument = async (env: Bindings, collection: string, id: string) =>
  firestoreRequest(env, `${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
type CreateOperation = {
  collection: string;
  id: string;
  data: FirestoreFields;
};

// ATOMIC DOCUMENT CREATION
export const createDocumentsAtomic = async (env: Bindings, operations: CreateOperation[]) => {
  const token = await getGoogleAccessToken(env);

  const databasePath = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)`;

  const writes = operations.map((operation) => ({
    update: {
      name: `${databasePath}/documents/` + `${operation.collection}/${operation.id}`,

      fields: encodeFields(operation.data),
    },

    currentDocument: {
      exists: false,
    },
  }));

  const response = await fetch(
    `https://firestore.googleapis.com/v1/${databasePath}/documents:commit`,
    {
      method: "POST",

      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        writes,
      }),
    },
  );

  if (!response.ok) {
    throw new FirestoreError(response.status);
  }

  return response.json();
};
export const updateDocumentsAtomic = async (
  env: Env["Bindings"],
  operations: {
    collection: string;
    id: string;
    data: FirestoreFields;
    updateTime?: string;
  }[],
) => {
  const token = await getGoogleAccessToken(env);

  const databasePath = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)`;

  const response = await fetch(
    `https://firestore.googleapis.com/v1/${databasePath}/documents:commit`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        writes: operations.map((operation) => ({
          update: {
            name: `${databasePath}/documents/${operation.collection}/${operation.id}`,
            fields: encodeFields(operation.data),
          },
          currentDocument: operation.updateTime
            ? {
                updateTime: operation.updateTime,
              }
            : {
                exists: true,
              },
        })),
      }),
    },
  );

  if (!response.ok) {
    throw new FirestoreError(response.status);
  }

  return response.json();
};

export const deleteDocumentIfUnchanged = async (
  env: Env["Bindings"],
  collection: string,
  id: string,
  updateTime: string,
) => {
  const accessToken = await getGoogleAccessToken(env);

  const url = new URL(
    `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${collection}/${id}`,
  );

  url.searchParams.set("currentDocument.updateTime", updateTime);

  const response = await fetch(url.toString(), {
    method: "DELETE",

    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new FirestoreError(response.status);
  }
};

export async function queryDocuments<T>(
  env: Env["Bindings"],
  structuredQuery: Record<string, unknown>,
): Promise<T[]> {
  const accessToken = await getGoogleAccessToken(env);

  const url =
    `https://firestore.googleapis.com/v1/projects/` +
    `${env.FIREBASE_PROJECT_ID}/databases/` +
    `(default)/documents:runQuery`;

  const response = await fetch(url, {
    method: "POST",

    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      structuredQuery,
    }),
  });

  if (!response.ok) {
    throw new FirestoreError(response.status);
  }

  const rows = (await response.json()) as {
    document?: T;
  }[];

  return rows.flatMap((row) => (row.document ? [row.document] : []));
}

export async function commitAssessmentPublication(
  env: Env["Bindings"],

  assessmentId: string,

  assessmentUpdateTime: string,

  assessmentData: FirestoreFields,

  operations: {
    collection: string;
    id: string;
    data: FirestoreFields;
  }[],
) {
  const accessToken = await getGoogleAccessToken(env);

  const database = `projects/${env.FIREBASE_PROJECT_ID}` + `/databases/(default)`;

  const writes = [
    ...operations.map((operation) => ({
      update: {
        name: `${database}/documents/` + `${operation.collection}/${operation.id}`,

        fields: encodeFields(operation.data),
      },

      currentDocument: {
        exists: false,
      },
    })),

    {
      update: {
        name: `${database}/documents/assessments/` + assessmentId,

        fields: encodeFields(assessmentData),
      },

      updateMask: {
        fieldPaths: Object.keys(assessmentData),
      },

      currentDocument: {
        updateTime: assessmentUpdateTime,
      },
    },
  ];

  if (writes.length > 400) {
    throw new Error("Publication exceeds the atomic write limit.");
  }

  const body = JSON.stringify({ writes });

  if (new TextEncoder().encode(body).byteLength > 8 * 1024 * 1024) {
    throw new Error("Publication exceeds the configured request size.");
  }

  const response = await fetch(`https://firestore.googleapis.com/v1/${database}/documents:commit`, {
    method: "POST",

    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },

    body,
  });

  if (!response.ok) {
    throw new FirestoreError(response.status);
  }

  return response.json();
}
export async function batchGetDocuments<T>(
  env: Env["Bindings"],
  collection: string,
  ids: string[],
): Promise<T[]> {
  const uniqueIds = [...new Set(ids)];

  if (uniqueIds.length === 0) {
    return [];
  }

  const accessToken = await getGoogleAccessToken(env);

  const database = `projects/${env.FIREBASE_PROJECT_ID}` + `/databases/(default)`;

  const results: T[] = [];

  const batchSize = 100;

  for (let index = 0; index < uniqueIds.length; index += batchSize) {
    const group = uniqueIds.slice(index, index + batchSize);

    const response = await fetch(
      `https://firestore.googleapis.com/v1/${database}/documents:batchGet`,
      {
        method: "POST",

        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          documents: group.map((id) => `${database}/documents/${collection}/${id}`),
        }),
      },
    );

    if (!response.ok) {
      throw new FirestoreError(response.status);
    }

    const rows = (await response.json()) as {
      found?: T;
      missing?: string;
    }[];

    for (const row of rows) {
      if (row.found) {
        results.push(row.found);
      }
    }
  }

  return results;
}
export async function commitAtomicWrites(
  env: Env["Bindings"],
  operations: {
    collection: string;
    id: string;
    data: FirestoreFields;
    updateTime?: string;
    exists?: boolean;
  }[],
): Promise<void> {
  if (operations.length === 0 || operations.length > 400) {
    throw new Error("Invalid atomic write count.");
  }

  const accessToken = await getGoogleAccessToken(env);

  const database = `projects/${env.FIREBASE_PROJECT_ID}` + `/databases/(default)`;

  const writes = operations.map((operation) => ({
    update: {
      name: `${database}/documents/` + `${operation.collection}/${operation.id}`,

      fields: encodeFields(operation.data),
    },

    currentDocument: operation.updateTime
      ? {
          updateTime: operation.updateTime,
        }
      : {
          exists: operation.exists ?? false,
        },
  }));

  const body = JSON.stringify({ writes });

  if (new TextEncoder().encode(body).byteLength > 8 * 1024 * 1024) {
    throw new Error("Atomic write size exceeds limit.");
  }

  const response = await fetch(`https://firestore.googleapis.com/v1/${database}/documents:commit`, {
    method: "POST",

    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },

    body,
  });

  if (!response.ok) {
    throw new FirestoreError(response.status);
  }
}
