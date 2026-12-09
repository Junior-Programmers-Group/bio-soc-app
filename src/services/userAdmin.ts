import pb from "../back-end/db";
import type { RecordModel } from "pocketbase";

export interface UserRecord extends RecordModel {
  email: string;
  verified: boolean;
  /** Can sign in to the admin dashboard and manage plants and taxonomy (login screen and server rules use it). */
  isAdmin?: boolean;
  /** Shown as "Admin" in the Users tab: may also invite users, change roles and delete users. */
  isSuperAdmin?: boolean;
}

// The server's `users` rules enforce who may manage users; these checks only disable controls.
export const canManageUsers = (account: { isSuperAdmin?: unknown } | RecordModel | null | undefined): boolean =>
  account?.isSuperAdmin === true;

const countSuperAdmins = async (): Promise<number> => {
  const result = await pb.collection("users").getList(1, 1, {
    filter: "isSuperAdmin = true",
    fields: "id",
    requestKey: null,
  });
  return result.totalItems;
};

/** Every user, A to Z. Throws if the list cannot be loaded. */
export async function getUsers(): Promise<UserRecord[]> {
  return pb.collection("users").getFullList<UserRecord>({ sort: "email", requestKey: null });
}

/** Make someone an Admin (can manage users) or a User. You cannot change your own, or remove the last Admin. */
export async function setUserSuperAdmin(userId: string, makeAdmin: boolean): Promise<UserRecord> {
  if (userId === pb.authStore.record?.id) {
    throw new Error("You can't change your own role. Ask another admin to do it.");
  }
  if (!makeAdmin && (await countSuperAdmins()) <= 1) {
    throw new Error("This is the only admin. Make someone else an admin first.");
  }
  return pb.collection("users").update<UserRecord>(userId, { isSuperAdmin: makeAdmin });
}

/** Delete a user. You cannot delete yourself or the last Admin. */
export async function deleteUser(userId: string): Promise<void> {
  if (userId === pb.authStore.record?.id) {
    throw new Error("You can't delete your own account.");
  }
  const target = await pb.collection("users").getOne<UserRecord>(userId, { requestKey: null });
  if (target.isSuperAdmin && (await countSuperAdmins()) <= 1) {
    throw new Error("This is the only admin and can't be deleted.");
  }
  await pb.collection("users").delete(userId);
}

/** Create an account that can sign in and manage plants (role User). Allowed for Admins by the `users` create rule on the server. */
export async function createUser(input: { email: string; name?: string; password: string }): Promise<UserRecord> {
  return pb.collection("users").create<UserRecord>({
    email: input.email.trim(),
    name: (input.name ?? "").trim(),
    password: input.password,
    passwordConfirm: input.password,
    emailVisibility: true,
    isAdmin: true, // dashboard access; "Admin" (isSuperAdmin) is given separately
  });
}
