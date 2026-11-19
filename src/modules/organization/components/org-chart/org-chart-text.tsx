import type { ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/core/components/ui/tooltip';
import { cn } from '@/core/utils/cn';

export const SAFE_BREAK_CLASS = 'min-w-0 break-words [overflow-wrap:anywhere]';

interface OrgChartTextProps {
  text: string;
  tooltipLabel?: ReactNode;
  lines?: 1 | 2;
  className?: string;
  /** Minimum character threshold before wrapping in a Radix Tooltip. */
  tooltipThreshold?: number;
}

/**
 * Renders 1-line truncated or 2-line clamped text with safe word-breaking and an
 * automatic Radix Tooltip when the string exceeds the threshold or a custom tooltip is provided.
 */
export function OrgChartText({
  text,
  tooltipLabel,
  lines = 1,
  className,
  tooltipThreshold,
}: OrgChartTextProps) {
  const threshold = tooltipThreshold ?? (lines === 1 ? 18 : 28);
  const showTooltip = Boolean(tooltipLabel) || text.length >= threshold;

  const content = (
    <span
      className={cn(
        'block',
        SAFE_BREAK_CLASS,
        lines === 1 ? 'truncate' : 'line-clamp-2',
        className,
      )}
    >
      {text}
    </span>
  );

  if (!showTooltip) {
    return content;
  }

  return (
    <Tooltip delayDuration={300}>
      <TooltipTrigger asChild>{content}</TooltipTrigger>
      <TooltipContent className="max-w-xs break-words [overflow-wrap:anywhere]">
        {tooltipLabel ?? text}
      </TooltipContent>
    </Tooltip>
  );
}
