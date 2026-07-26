import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { KeyRound, Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toastError } from "@/lib/errors";

export const Route = createFileRoute("/auth/mfa")({
  component: MfaChallenge,
});

function MfaChallenge() {
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    const loadFactor = async () => {
      try {
        const { data, error } = await supabase.auth.mfa.listFactors();
        if (error) throw error;
        const factor = data.totp.find((candidate) => candidate.status === "verified");
        if (!factor) throw new Error("No verified authenticator was found for this account");
        setFactorId(factor.id);
      } catch (error) {
        toastError(error, "Could not load your authenticator");
      } finally {
        setIsLoading(false);
      }
    };

    void loadFactor();
  }, []);

  const verify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!factorId || code.length !== 6) return;

    setIsVerifying(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code,
      });
      if (error) throw error;

      window.location.assign("/dashboard");
    } catch (error) {
      toastError(error, "The verification code was not accepted");
    } finally {
      setIsVerifying(false);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-primary/10 text-primary">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="text-2xl font-bold">Authenticator verification</h2>
        <p className="text-sm text-muted-foreground">
          Enter the six-digit code from the authenticator linked to your account.
        </p>
      </div>

      {isLoading ? (
        <div className="flex min-h-28 items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <form onSubmit={verify} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="mfa-code">Verification code</Label>
            <Input
              id="mfa-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              className="text-center text-lg tracking-[0.35em]"
              placeholder="000000"
              autoFocus
            />
          </div>
          <Button
            type="submit"
            className="w-full"
            disabled={!factorId || code.length !== 6 || isVerifying}
          >
            {isVerifying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Verify and continue
          </Button>
        </form>
      )}

      <Button type="button" variant="ghost" className="w-full" onClick={signOut}>
        <LogOut className="mr-2 h-4 w-4" />
        Sign in with another account
      </Button>
    </div>
  );
}
