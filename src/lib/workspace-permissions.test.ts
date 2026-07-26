import { describe, expect, test } from "bun:test";
import {
  canWorkspaceRole,
  hasMinimumWorkspaceRole,
  isWorkspaceRole,
  WORKSPACE_ROLES,
} from "./workspace-permissions";

describe("workspace role boundaries", () => {
  test("keeps the database role vocabulary stable", () => {
    expect(WORKSPACE_ROLES).toEqual(["viewer", "member", "admin", "owner"]);
    expect(isWorkspaceRole("admin")).toBe(true);
    expect(isWorkspaceRole("editor")).toBe(false);
  });

  test("orders roles from read-only to full authority", () => {
    expect(hasMinimumWorkspaceRole("viewer", "member")).toBe(false);
    expect(hasMinimumWorkspaceRole("member", "member")).toBe(true);
    expect(hasMinimumWorkspaceRole("admin", "member")).toBe(true);
    expect(hasMinimumWorkspaceRole("owner", "admin")).toBe(true);
  });

  test("prevents non-administrators from managing members", () => {
    expect(canWorkspaceRole("viewer", "manage_members")).toBe(false);
    expect(canWorkspaceRole("member", "manage_members")).toBe(false);
    expect(canWorkspaceRole("admin", "manage_members")).toBe(true);
    expect(canWorkspaceRole("owner", "manage_members")).toBe(true);
  });

  test("reserves billing and deletion for owners", () => {
    expect(canWorkspaceRole("admin", "manage_billing")).toBe(false);
    expect(canWorkspaceRole("admin", "delete_workspace")).toBe(false);
    expect(canWorkspaceRole("owner", "manage_billing")).toBe(true);
    expect(canWorkspaceRole("owner", "delete_workspace")).toBe(true);
  });
});
