import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/tourset-mark.svg"
      alt=""
      aria-hidden
      className={cn("h-7 w-auto", className)}
    />
  );
}

export function Logo({
  className,
  variant = "dark",
}: {
  className?: string;
  variant?: "dark" | "light";
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={variant === "light" ? "/brand/tourset-logo-white.svg" : "/brand/tourset-logo.svg"}
      alt="TourSet"
      className={cn("h-9 w-auto", className)}
    />
  );
}
