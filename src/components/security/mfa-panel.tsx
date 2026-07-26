import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, KeyRound, Loader2, ShieldCheck, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toastError } from "@/lib/errors";

type Enrollment = {
  factorId: string;
  qrCode: string;
  secret: string;
};

export function MfaPanel() {
  const queryClient = useQueryClient();
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [verificationCode, setVerificationCode] = useState("");
  const [isWorking, setIsWorking] = useState(false);

  const mfaQuery = useQuery({
    queryKey: ["mfa-status"],
    queryFn: async () => {
      const [factorResult, assuranceResult] = await Promise.all([
        supabase.auth.mfa.listFactors(),
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
      ]);

      if (factorResult.error) throw factorResult.error;
      if (assuranceResult.error) throw assuranceResult.error;

      return {
        factors: factorResult.data.totp.filter((factor) => factor.status === "verified"),
        currentLevel: assuranceResult.data.currentLevel,
        nextLevel: assuranceResult.data.nextLevel,
      };
    },
  });

  const refreshStatus = async () => {
    await queryClient.invalidateQueries({ queryKey: ["mfa-status"] });
  };

  const startEnrollment = async () => {
    setIsWorking(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "CCSF Office authenticator",
      });
      if (error) throw error;

      setEnrollment({
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
    } catch (error) {
      toastError(error, "Could not start authenticator setup");
    } finally {
      setIsWorking(false);
    }
  };

  const cancelEnrollment = async () => {
    if (!enrollment) return;
    setIsWorking(true);
    try {
      const { error } = await supabase.auth.mfa.unenroll({ factorId: enrollment.factorId });
      if (error) throw error;
      setEnrollment(null);
      setVerificationCode("");
    } catch (error) {
      toastError(error, "Could not cancel authenticator setup");
    } finally {
      setIsWorking(false);
    }
  };

  const verifyEnrollment = async () => {
    if (!enrollment || verificationCode.trim().length !== 6) return;
    setIsWorking(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: enrollment.factorId,
        code: verificationCode.trim(),
      });
      if (error) throw error;

      toast.success("Authenticator app enabled");
      setEnrollment(null);
      setVerificationCode("");
      await refreshStatus();
    } catch (error) {
      toastError(error, "The verification code was not accepted");
    } finally {
      setIsWorking(false);
    }
  };

  const removeFactor = async (factorId: string) => {
    const confirmed = window.confirm(
      "Disable this authenticator? Your account will return to password-only sign-in.",
    );
    if (!confirmed) return;

    setIsWorking(true);
    try {
      const { error } = await supabase.auth.mfa.unenroll({ factorId });
      if (error) throw error;
      toast.success("Authenticator app disabled");
      await refreshStatus();
    } catch (error) {
      toastError(error, "Could not disable the authenticator");
    } finally {
      setIsWorking(false);
    }
  };

  const copySecret = async () => {
    if (!enrollment) return;
    await navigator.clipboard.writeText(enrollment.secret);
    toast.success("Setup key copied");
  };

  if (mfaQuery.isLoading) {
    return (
      <Card>
        <CardContent className="flex min-h-32 items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  const verifiedFactor = mfaQuery.data?.factors[0];
  const isVerifiedSession = mfaQuery.data?.currentLevel === "aal2";

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle>Authenticator app</CardTitle>
            <CardDescription>
              Add a free TOTP second factor using Microsoft Authenticator, Google Authenticator, or
              another compatible app.
            </CardDescription>
          </div>
          <div
            className={`rounded-full p-2 ${
              verifiedFactor ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"
            }`}
          >
            {verifiedFactor ? (
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            ) : (
              <ShieldOff className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
        </div>
      </CardHeader>

      {enrollment ? (
        <>
          <CardContent className="space-y-5">
            <div className="rounded-xl border bg-white p-4">
              <img
                src={enrollment.qrCode}
                alt="QR code for adding CCSF Office to an authenticator app"
                className="mx-auto h-48 w-48"
              />
            </div>
            <div className="space-y-2">
              <Label>Manual setup key</Label>
              <div className="flex gap-2">
                <code className="min-w-0 flex-1 overflow-x-auto rounded-md border bg-muted px-3 py-2 text-xs">
                  {enrollment.secret}
                </code>
                <Button type="button" variant="outline" size="icon" onClick={copySecret}>
                  <Copy className="h-4 w-4" />
                  <span className="sr-only">Copy setup key</span>
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mfa-enrollment-code">Six-digit verification code</Label>
              <Input
                id="mfa-enrollment-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={verificationCode}
                onChange={(event) =>
                  setVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="000000"
              />
            </div>
          </CardContent>
          <CardFooter className="flex justify-end gap-2 border-t bg-muted/30 px-6 py-4">
            <Button type="button" variant="outline" onClick={cancelEnrollment} disabled={isWorking}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={verifyEnrollment}
              disabled={isWorking || verificationCode.length !== 6}
            >
              {isWorking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Verify and enable
            </Button>
          </CardFooter>
        </>
      ) : (
        <>
          <CardContent>
            {verifiedFactor ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">
                <p className="font-medium">Multi-factor authentication is enabled.</p>
                <p className="mt-1 text-emerald-800 dark:text-emerald-200">
                  This session is{" "}
                  {isVerifiedSession ? "verified at AAL2" : "waiting for an AAL2 challenge"}.
                </p>
              </div>
            ) : (
              <div className="rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">
                No authenticator is enrolled. Enabling one will add a six-digit code after your
                normal sign-in.
              </div>
            )}
          </CardContent>
          <CardFooter className="justify-end border-t bg-muted/30 px-6 py-4">
            {verifiedFactor ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => removeFactor(verifiedFactor.id)}
                disabled={isWorking}
              >
                {isWorking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Disable authenticator
              </Button>
            ) : (
              <Button type="button" onClick={startEnrollment} disabled={isWorking}>
                {isWorking ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="mr-2 h-4 w-4" />
                )}
                Set up authenticator
              </Button>
            )}
          </CardFooter>
        </>
      )}
    </Card>
  );
}
