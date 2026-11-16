"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6">
      <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
        Error
      </p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight">
        This page could not load
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
        {error.message || "The database request failed."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-8 inline-flex h-11 items-center rounded-full border border-border px-5 text-sm"
      >
        Try again
      </button>
    </div>
  );
}
