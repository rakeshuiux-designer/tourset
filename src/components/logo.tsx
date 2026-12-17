import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  const outer = [
    [57, 32, 3.7],
    [53.7, 44.5, 2.4],
    [44.5, 53.7, 3.7],
    [32, 57, 2.4],
    [19.5, 53.7, 3.7],
    [10.3, 44.5, 2.4],
    [7, 32, 3.7],
    [10.3, 19.5, 2.4],
    [19.5, 10.3, 3.7],
    [32, 7, 2.4],
    [44.5, 10.3, 3.7],
    [53.7, 19.5, 2.4],
  ];
  const inner = [
    [46, 32, 2.6],
    [41.9, 41.9, 1.7],
    [32, 46, 2.6],
    [22.1, 41.9, 1.7],
    [18, 32, 2.6],
    [22.1, 22.1, 1.7],
    [32, 18, 2.6],
    [41.9, 22.1, 1.7],
  ];

  return (
    <svg
      viewBox="0 0 64 64"
      role="img"
      aria-label="TourSet logo"
      className={cn("h-9 w-9", className)}
    >
      <g fill="#e2231a">
        {outer.map(([cx, cy, r], index) => (
          <circle key={`o-${index}`} cx={cx} cy={cy} r={r} />
        ))}
        {inner.map(([cx, cy, r], index) => (
          <circle key={`i-${index}`} cx={cx} cy={cy} r={r} />
        ))}
        <circle cx={32} cy={32} r={2.6} />
        <circle cx={36.5} cy={29} r={1.5} />
        <circle cx={29} cy={36.5} r={1.5} />
      </g>
    </svg>
  );
}

export function Logo({
  className,
  markClassName,
  wordmarkClassName,
}: {
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark className={markClassName} />
      <span className={cn("text-xl font-extrabold tracking-tight text-slate-900", wordmarkClassName)}>
        TourSet<span className="align-super text-[9px] font-semibold">™</span>
      </span>
    </span>
  );
}
