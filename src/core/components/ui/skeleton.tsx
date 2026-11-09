import { cn } from '@/core/utils/cn';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-md bg-[linear-gradient(90deg,var(--muted)_25%,color-mix(in_oklab,var(--muted)_55%,var(--card))_37%,var(--muted)_63%)] bg-[length:200%_100%]',
        className,
      )}
    />
  );
}
