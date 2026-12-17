import type { UserProfile } from "../types/env";

export const getUserProfile = async (
  projectId: string,
  uid: string,
  idToken: string,
): Promise<UserProfile | null> => {
  const url =
    `https://firestore.googleapis.com/v1/projects/${projectId}` +
    `/databases/(default)/documents/users/${encodeURIComponent(uid)}`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Firestore request failed: ${response.status}`);
  }

  const data = (await response.json()) as {
    fields?: Record<
      string,
      {
        stringValue?: string;
        booleanValue?: boolean;
        integerValue?: string;
      }
    >;
  };

  const fields = data.fields ?? {};
  const role = fields.role?.stringValue;

  if (role !== "teacher" && role !== "student") {
    return null;
  }

  return {
    id: uid,
    name: fields.name?.stringValue ?? "",
    email: fields.email?.stringValue ?? "",
    role,
    active: fields.active?.booleanValue === true,
    sessionRevokedAt: Number(fields.sessionRevokedAt?.integerValue ?? 0),
  };
};
