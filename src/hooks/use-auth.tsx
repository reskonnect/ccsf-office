import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [isMfaLoading, setIsMfaLoading] = useState(true);
  const [mfaRequired, setMfaRequired] = useState(false);

  const refreshMfaStatus = useCallback(async () => {
    setIsMfaLoading(true);
    try {
      const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (error) throw error;
      setMfaRequired(data.nextLevel === "aal2" && data.currentLevel !== "aal2");
    } catch (error) {
      console.error("[auth] Could not read MFA assurance level", error);
      setMfaRequired(false);
    } finally {
      setIsMfaLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const initialize = async () => {
      const {
        data: { session: initialSession },
      } = await supabase.auth.getSession();
      if (!isMounted) return;

      setSession(initialSession);
      setUser(initialSession?.user ?? null);
      setIsSessionLoading(false);

      if (initialSession) {
        await refreshMfaStatus();
      } else {
        setMfaRequired(false);
        setIsMfaLoading(false);
      }
    };

    void initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setIsSessionLoading(false);

      if (nextSession) {
        window.setTimeout(() => void refreshMfaStatus(), 0);
      } else {
        setMfaRequired(false);
        setIsMfaLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [refreshMfaStatus]);

  return {
    session,
    user,
    isLoading: isSessionLoading || isMfaLoading,
    mfaRequired,
    refreshMfaStatus,
  };
}
