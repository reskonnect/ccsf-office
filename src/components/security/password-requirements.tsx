import { CheckCircle2, Circle } from "lucide-react";
import { getPasswordRequirementResults } from "@/lib/password-policy";
import { cn } from "@/lib/utils";

export function PasswordRequirements({ password }: { password: string }) {
  return (
    <ul className="grid gap-1.5 text-xs sm:grid-cols-2">
      {getPasswordRequirementResults(password).map((requirement) => (
        <li
          key={requirement.id}
          className={cn(
            "flex items-center gap-1.5",
            requirement.met ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground",
          )}
        >
          {requirement.met ? (
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Circle className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {requirement.label}
        </li>
      ))}
    </ul>
  );
}
