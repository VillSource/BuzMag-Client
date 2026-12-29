import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { DatabaseZapIcon } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useMasterDataSeed } from "@/hooks/use-master-data-seed"

export function SeedDefaultsButton({ compact = false }: Readonly<{ compact?: boolean }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [open, setOpen] = React.useState(false)
  const seed = useMasterDataSeed()

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        disabled={seed.isPending}
      >
        {seed.isPending ? <Spinner className="size-3.5" /> : <DatabaseZapIcon />}
        <span className={compact ? "hidden sm:inline" : undefined}>
          {_adminOrgT("adminConsole.text.k8bf85c4ebe", { defaultValue: "Seed Defaults" })}
        </span>
      </Button>

      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (!seed.isPending) {
            setOpen(next)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia>
              <DatabaseZapIcon className="text-primary" />
            </AlertDialogMedia>
            <AlertDialogTitle>
              {_adminOrgT("adminConsole.text.k9a6f904262", {
                defaultValue: "Seed default master data?",
              })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              This idempotently adds any missing ISO countries, regions, languages, currencies,
              units of measure, conversions, tax codes, payment terms, payment methods, and default
              number sequences. Existing records are preserved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={seed.isPending}>
              {_adminOrgT("adminConsole.text.k77dfd2135f", { defaultValue: "Cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={seed.isPending}
              onClick={() => {
                seed.mutate(undefined, {
                  onSettled: () => setOpen(false),
                })
              }}
            >
              {seed.isPending && <Spinner className="size-3.5" />}
              {_adminOrgT("adminConsole.text.k8bf85c4ebe", { defaultValue: "Seed Defaults" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
