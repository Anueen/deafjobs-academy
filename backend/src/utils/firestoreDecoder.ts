export type FirestoreValue = {
  nullValue?: null | string;

  stringValue?: string;

  booleanValue?: boolean;

  integerValue?: string | number;

  doubleValue?: number;

  timestampValue?: string;

  arrayValue?: {
    values?: FirestoreValue[];
  };

  mapValue?: {
    fields?: Record<string, FirestoreValue>;
  };
};

export type FirestoreDocument = {
  name: string;

  fields: Record<string, FirestoreValue>;

  createTime?: string;

  updateTime?: string;
};

export function decodeFirestoreValue(value: FirestoreValue): unknown {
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
    return value.timestampValue;
  }

  if ("arrayValue" in value) {
    return (value.arrayValue?.values ?? []).map(decodeFirestoreValue);
  }

  if ("mapValue" in value) {
    return decodeFirestoreFields(value.mapValue?.fields ?? {});
  }

  throw new Error("Unsupported Firestore field value.");
}

export function decodeFirestoreFields(
  fields: Record<string, FirestoreValue>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, decodeFirestoreValue(value)]),
  );
}

export function decodeFirestoreDocument(
  document: FirestoreDocument,
): Record<string, unknown> & { id: string } {
  return {
    ...decodeFirestoreFields(document.fields),

    id: document.name.split("/").pop() ?? "",
  };
}
