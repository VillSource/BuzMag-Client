import { cn } from '@/core/utils/cn';

interface ShellLogoProps {
  className?: string;
  wordmark?: boolean;
  compact?: boolean;
}

/** BuzMag mark: a gradient B tile shared by the splash screen, rail and mobile bar. */
export function ShellLogo({ className, wordmark = false, compact = false }: ShellLogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'relative grid shrink-0 place-items-center overflow-hidden rounded-[0.85rem] text-white',
          'bg-[linear-gradient(145deg,var(--primary),color-mix(in_oklab,var(--primary)_55%,#0ea5e9))]',
          'shadow-[0_10px_24px_-12px_color-mix(in_oklab,var(--primary)_80%,transparent)]',
          compact ? 'size-7 text-sm' : 'size-9 text-lg',
        )}
        aria-hidden="true"
      >
        <span className="absolute inset-0 bg-[radial-gradient(120%_80%_at_20%_0%,rgba(255,255,255,0.35),transparent_60%)]" />
        <span className={cn('relative font-extrabold tracking-[-0.05em]', compact ? 'text-[13px]' : 'text-base')}>B</span>
      </span>
      {wordmark ? (
        <span className="text-sm font-semibold tracking-tight text-foreground">
          Buz<span className="text-primary">Mag</span>
        </span>
      ) : null}
    </span>
  );
}
