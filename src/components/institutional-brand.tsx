import { cn } from "@/lib/utils";
import { INSTITUTION } from "@/lib/institution";

type InstitutionalBrandProps = {
  compact?: boolean;
  showInstitution?: boolean;
  inverse?: boolean;
  className?: string;
};

export function InstitutionalBrand({
  compact = false,
  showInstitution = true,
  inverse = false,
  className,
}: InstitutionalBrandProps) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <div
        aria-hidden="true"
        className={cn(
          "relative grid shrink-0 place-items-center overflow-hidden rounded-lg bg-primary font-bold text-primary-foreground shadow-sm",
          compact ? "h-9 w-9 text-[10px]" : "h-11 w-11 text-xs",
        )}
      >
        <span className="relative z-10">{INSTITUTION.shortName}</span>
        <span className="absolute inset-x-0 bottom-0 h-1 bg-institution-gold" />
        <span className="absolute bottom-0 right-0 h-1 w-1/3 bg-institution-blue" />
      </div>
      <div className="min-w-0">
        <p
          className={cn(
            "truncate font-bold tracking-tight",
            compact ? "text-sm" : "text-base",
            inverse ? "text-white" : "text-foreground",
          )}
        >
          {INSTITUTION.appName}
        </p>
        {showInstitution ? (
          <p
            className={cn(
              "truncate text-[10px] font-medium uppercase tracking-[0.12em]",
              inverse ? "text-white/70" : "text-muted-foreground",
            )}
          >
            {INSTITUTION.universityShortName} · Campus Safety
          </p>
        ) : null}
      </div>
    </div>
  );
}
