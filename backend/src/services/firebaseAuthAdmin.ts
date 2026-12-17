import { getGoogleAccessToken } from "./googleAuth";
import type { Env } from "../types/env";

type Bindings = Env["Bindings"];

type CreateStudentAccount = {
  email: string;
  password: string;
  displayName: string;
};

type FirebaseAccount = {
  localId: string;
  email: string;
  displayName?: string;
};

const authRequest = async <T>(env: Bindings, action: string, data: object): Promise<T> => {
  const token = await getGoogleAccessToken(env);

  const url =
    `https://identitytoolkit.googleapis.com/v1/projects/` +
    `${env.FIREBASE_PROJECT_ID}/accounts${action}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(`Firebase Auth operation failed: ${response.status}`);
  }

  return (await response.json()) as T;
};

// CREATE ACCOUNT
export const createStudentAccount = async (env: Bindings, data: CreateStudentAccount) => {
  return authRequest<FirebaseAccount>(env, "", {
    email: data.email,
    password: data.password,
    displayName: data.displayName,
    emailVerified: false,
    disabled: false,
  });
};

// UPDATE ACCOUNT STATUS
export const updateAccountStatus = async (env: Bindings, uid: string, disabled: boolean) => {
  return authRequest<FirebaseAccount>(env, ":update", {
    localId: uid,
    disableUser: disabled,
  });
};

// DELETE ACCOUNT
export const deleteAuthAccount = async (env: Bindings, uid: string) => {
  return authRequest(env, ":delete", {
    localId: uid,
  });
};
export const updateAccountPassword = async (
  env: Bindings,
  uid: string,
  password: string
) => {
  return authRequest<FirebaseAccount>(
    env,
    ":update",
    {
      localId: uid,
      password,
    }
  );
};
