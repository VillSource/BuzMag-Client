import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/core/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { Input } from '@/core/components/ui/input';
import { Label } from '@/core/components/ui/label';
import { Switch } from '@/core/components/ui/switch';
import { Textarea } from '@/core/components/ui/textarea';

interface CreateChannelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
  onSubmit: (values: { name: string; description: string | null; isPrivate: boolean }) => void;
}

export function CreateChannelDialog({
  open,
  onOpenChange,
  isSubmitting,
  onSubmit,
}: CreateChannelDialogProps) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setDescription('');
      setIsPrivate(false);
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('chat.createChannel')}</DialogTitle>
          <DialogDescription>{t('chat.createChannelDesc')}</DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            onSubmit({
              name: name.trim(),
              description: description.trim() || null,
              isPrivate,
            });
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="create-channel-name">{t('chat.channelName')}</Label>
            <Input
              id="create-channel-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. q4-forecast"
              required
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="create-channel-desc">{t('chat.channelDescription')}</Label>
            <Textarea
              id="create-channel-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2.5">
            <div className="space-y-0.5">
              <Label htmlFor="create-channel-private" className="text-xs font-semibold">
                {t('chat.privateToggleLabel')}
              </Label>
              <p className="text-[11px] text-muted-foreground">
                {t('chat.privateToggleHint')}
              </p>
            </div>
            <Switch
              id="create-channel-private"
              checked={isPrivate}
              onCheckedChange={setIsPrivate}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={!name.trim() || isSubmitting}>
              {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
              <span>{t('chat.create')}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
