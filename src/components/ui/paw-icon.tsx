import { cn } from "@/lib/utils";

/** Honey-yellow paw print icon — brand accent color. */
export function PawIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 44"
      fill="currentColor"
      aria-hidden
      className={cn("inline-block", className)}
    >
      <ellipse cx="8" cy="17" rx="5" ry="7" transform="rotate(-25 8 17)" />
      <ellipse cx="19" cy="9" rx="5" ry="7" />
      <ellipse cx="31" cy="9" rx="5" ry="7" />
      <ellipse cx="41" cy="18" rx="5" ry="7" transform="rotate(25 41 18)" />
      <path d="M12 33Q12 26 24 20Q36 26 36 33Q36 43 24 39Q12 43 12 33Z" />
    </svg>
  );
}
