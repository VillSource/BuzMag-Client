import type { ReactNode } from 'react';
import { Button } from '@/core/components/ui/button';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/core/components/ui/sheet';
import { Skeleton } from '@/core/components/ui/skeleton';
import { cn } from '@/core/utils/cn';
import {
  OrgChartText,
  SAFE_BREAK_CLASS,
} from '@/modules/organization/components/org-chart/org-chart-text';
import { OrgCopyLinkButton } from '@/modules/organization/components/org-form-helpers';

export interface OrgInspectSheetProps {
  open: boolean;
  onClose: () => void;
  /** Leading icon rendered beside the sheet title. */
  icon: ReactNode;
  title: string;
  subtitle: string;
  isLoading: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  /** Controls whether the footer is shown (typically Boolean(detail)). */
  hasData: boolean;
  onCopyDeepLink: () => void;
  /** Optional extra footer buttons rendered between the Copy Link button and Close button. */
  footerActions?: ReactNode;
  children: ReactNode;
}

/** Shared presentational right-hand inspect drawer shell for Organization records. */
export function OrgInspectSheet({
  open,
  onClose,
  icon,
  title,
  subtitle,
  isLoading,
  isError = false,
  errorMessage,
  onRetry,
  hasData,
  onCopyDeepLink,
  footerActions,
  children,
}: OrgInspectSheetProps) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="border-b border-border/70 px-6 py-4">
          <SheetTitle className="flex min-w-0 items-start gap-2">
            {icon}
            <OrgChartText text={title} lines={2} tooltipThreshold={40} className="flex-1" />
          </SheetTitle>
          <SheetDescription className={cn('line-clamp-2', SAFE_BREAK_CLASS)}>
            {subtitle}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 px-6 py-4">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-44 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
            </div>
          ) : isError ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs">
              <span className="text-muted-foreground">
                {errorMessage ?? 'Unable to load record details.'}
              </span>
              {onRetry ? (
                <Button type="button" variant="outline" size="sm" onClick={onRetry}>
                  Retry
                </Button>
              ) : null}
            </div>
          ) : hasData ? (
            children
          ) : null}
        </ScrollArea>

        {hasData ? (
          <SheetFooter className="border-t border-border/70 px-6 py-3">
            <div className="flex w-full flex-wrap items-center gap-2">
              <OrgCopyLinkButton variant="ghost" label="Link" onClick={onCopyDeepLink} />
              {footerActions}
              <Button size="sm" variant="ghost" className="ml-auto" onClick={onClose}>
                Close
              </Button>
            </div>
          </SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
