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
