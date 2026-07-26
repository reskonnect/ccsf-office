import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordRequirements } from "@/components/security/password-requirements";
import { supabase } from "@/integrations/supabase/client";
import { getPasswordPolicyErrors } from "@/lib/password-policy";
import { toastError } from "@/lib/errors";

export const Route = createFileRoute("/auth/reset-password")({
  component: ResetPassword,
});

function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const updatePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const policyErrors = getPasswordPolicyErrors(password);
    if (policyErrors.length > 0) {
      toastError(new Error(policyErrors[0]), "Choose a stronger password");
      return;
    }
    if (password !== confirmation) {
      toastError(new Error("Passwords do not match"));
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setIsComplete(true);
    } catch (error) {
      toastError(error, "Could not update your password");
    } finally {
      setIsLoading(false);
    }
  };

  if (isComplete) {
    return (
      <div className="space-y-5 text-center">
        <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-600" />
        <div>
          <h2 className="text-2xl font-bold">Password updated</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Your new password is active. Continue to your workspace.
          </p>
        </div>
        <Button asChild className="w-full">
          <Link to="/dashboard">Continue</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h2 className="text-2xl font-bold">Choose a new password</h2>
        <p className="text-sm text-muted-foreground">
          Use a unique passphrase that meets every requirement below.
        </p>
      </div>
      <form onSubmit={updatePassword} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <PasswordRequirements password={password} />
        <div className="space-y-2">
          <Label htmlFor="confirm-password">Confirm new password</Label>
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />
        </div>
        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Update password
        </Button>
      </form>
    </div>
  );
}
