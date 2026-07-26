import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { isWorkspaceRole, type WorkspaceRole } from "@/lib/workspace-permissions";

type WorkspaceMembership = {
  workspaceId: string;
  workspaceName: string;
  role: WorkspaceRole;
};

export function useWorkspaceMembership() {
  const { user } = useAuth();

  return useQuery<WorkspaceMembership>({
    queryKey: ["active-workspace-membership", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      if (!user) throw new Error("Not authenticated");

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("default_workspace_id")
        .eq("id", user.id)
        .single();

      if (profileError || !profile?.default_workspace_id) {
        throw profileError ?? new Error("No active workspace found");
      }

      const [membershipResult, workspaceResult] = await Promise.all([
        supabase
          .from("workspace_members")
          .select("role")
          .eq("workspace_id", profile.default_workspace_id)
          .eq("user_id", user.id)
          .single(),
        supabase
          .from("workspaces")
          .select("name, company_name")
          .eq("id", profile.default_workspace_id)
          .single(),
      ]);

      if (membershipResult.error) throw membershipResult.error;
      if (workspaceResult.error) throw workspaceResult.error;
      if (!isWorkspaceRole(membershipResult.data.role)) {
        throw new Error("The workspace returned an unsupported role");
      }

      return {
        workspaceId: profile.default_workspace_id,
        workspaceName:
          workspaceResult.data.company_name || workspaceResult.data.name || "CCSF Workspace",
        role: membershipResult.data.role,
      };
    },
  });
}
