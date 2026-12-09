import { beforeEach, describe, expect, it, vi } from "vitest";

const state = { me: "me", admins: 2, target: { id: "other", isAdmin: false, isSuperAdmin: false } };
const updates: unknown[] = [];
const created: unknown[] = [];

vi.mock("../back-end/db", () => ({
  default: {
    authStore: { get record() { return { id: state.me }; } },
    collection: () => ({
      getList: vi.fn(async () => ({ totalItems: state.admins })),
      getOne: vi.fn(async () => state.target),
      create: vi.fn(async (body: unknown) => { created.push(body); return {}; }),
      update: vi.fn(async (_id: string, body: unknown) => { updates.push(body); return {}; }),
      delete: vi.fn(async () => undefined),
    }),
  },
}));

import { createUser, deleteUser, setUserSuperAdmin } from "./userAdmin";

beforeEach(() => {
  state.admins = 2;
  state.target = { id: "other", isAdmin: false, isSuperAdmin: false };
  updates.length = 0;
});

describe("createUser", () => {
  it("creates a user who can sign in but is not an Admin", async () => {
    await createUser({ email: " new@nddu.edu.ph ", password: "temporary1" });
    expect(created[0]).toMatchObject({ email: "new@nddu.edu.ph", isAdmin: true });
    expect(created[0]).not.toHaveProperty("isSuperAdmin");
  });
});

describe("setUserSuperAdmin", () => {
  it("blocks changing your own access", async () => {
    await expect(setUserSuperAdmin("me", false)).rejects.toThrow(/your own/);
    expect(updates).toHaveLength(0);
  });

  it("blocks removing the last admin", async () => {
    state.admins = 1;
    await expect(setUserSuperAdmin("other", false)).rejects.toThrow(/only admin/);
  });

  it("grants and removes admin access otherwise", async () => {
    await setUserSuperAdmin("other", true);
    await setUserSuperAdmin("other", false);
    expect(updates).toEqual([{ isSuperAdmin: true }, { isSuperAdmin: false }]);
  });
});

describe("deleteUser", () => {
  it("blocks deleting yourself", async () => {
    await expect(deleteUser("me")).rejects.toThrow(/your own account/);
  });

  it("blocks deleting the last admin", async () => {
    state.admins = 1;
    state.target = { id: "other", isAdmin: true, isSuperAdmin: true };
    await expect(deleteUser("other")).rejects.toThrow(/only admin/);
  });

  it("deletes an ordinary user", async () => {
    await expect(deleteUser("other")).resolves.toBeUndefined();
  });
});

describe("canManageUsers", () => {
  it("is true only for an Admin", async () => {
    const { canManageUsers } = await import("./userAdmin");
    expect(canManageUsers({ isSuperAdmin: true })).toBe(true);
    expect(canManageUsers({ isSuperAdmin: false })).toBe(false);
    expect(canManageUsers({})).toBe(false);
    expect(canManageUsers(null)).toBe(false);
  });
});
