export const WORKSPACE_ROLES = ["viewer", "member", "admin", "owner"] as const;

export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export type WorkspaceCapability =
  | "view_content"
  | "create_content"
  | "send_content"
  | "manage_workspace"
  | "manage_members"
  | "manage_billing"
  | "delete_workspace";

export const WORKSPACE_ROLE_DEFINITIONS: Record<
  WorkspaceRole,
  {
    label: string;
    summary: string;
    capabilities: readonly WorkspaceCapability[];
  }
> = {
  viewer: {
    label: "Viewer",
    summary: "Can read workspace records but cannot create, edit, send, or administer.",
    capabilities: ["view_content"],
  },
  member: {
    label: "Member",
    summary: "Can create and manage operational content within the workspace.",
    capabilities: ["view_content", "create_content", "send_content"],
  },
  admin: {
    label: "Administrator",
    summary: "Can manage operational content, members, integrations, and workspace settings.",
    capabilities: [
      "view_content",
      "create_content",
      "send_content",
      "manage_workspace",
      "manage_members",
    ],
  },
  owner: {
    label: "Owner",
    summary: "Has full workspace authority, including billing and destructive administration.",
    capabilities: [
      "view_content",
      "create_content",
      "send_content",
      "manage_workspace",
      "manage_members",
      "manage_billing",
      "delete_workspace",
    ],
  },
};

const ROLE_RANK: Record<WorkspaceRole, number> = {
  viewer: 0,
  member: 1,
  admin: 2,
  owner: 3,
};

export function isWorkspaceRole(value: unknown): value is WorkspaceRole {
  return typeof value === "string" && WORKSPACE_ROLES.includes(value as WorkspaceRole);
}

export function hasMinimumWorkspaceRole(
  role: WorkspaceRole | null | undefined,
  minimumRole: WorkspaceRole,
) {
  return role ? ROLE_RANK[role] >= ROLE_RANK[minimumRole] : false;
}

export function canWorkspaceRole(
  role: WorkspaceRole | null | undefined,
  capability: WorkspaceCapability,
) {
  return role ? WORKSPACE_ROLE_DEFINITIONS[role].capabilities.includes(capability) : false;
}
