const frames = [
  "M48 36h72v300H48z",
  "M36 48h150v16H36zm0 250h210v16H36z",
  "M70 40c48 0 86 54 86 140s-38 140-86 140S20 266 20 180 58 40 70 40z",
  "M40 280 180 40h28L68 280z",
];

export function DemoFrame({
  label,
  variant,
  className,
  showLabel = true,
}: {
  label: string;
  variant: number;
  className?: string;
  showLabel?: boolean;
}) {
  const frame = frames[variant % frames.length];

  return (
    <div className={className}>
      <svg aria-hidden viewBox="0 0 240 320" className="absolute inset-0 size-full">
        <rect width="240" height="320" className="fill-neutral-100" />
        <path d={frame} className="fill-neutral-300" />
      </svg>
      {showLabel ? (
        <span className="absolute top-4 left-4 text-[10px] font-medium tracking-[0.2em] text-neutral-500 uppercase">
          Demo · {label}
        </span>
      ) : null}
    </div>
  );
}
