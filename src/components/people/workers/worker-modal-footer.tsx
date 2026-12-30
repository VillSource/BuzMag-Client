import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

export function WorkerModalFooter({
  form,
  pending,
  disabled,
  onClose,
  submitKey,
  destructive = false,
}: Readonly<{
  form: string
  pending: boolean
  disabled: boolean
  onClose: () => void
  submitKey: string
  destructive?: boolean
}>) {
  const { t } = useTranslation()
  return (
    <>
      <Button type="button" variant="outline" disabled={pending} onClick={onClose}>
        {t("people.text_77dfd2135f")}
      </Button>
      <Button
        type="submit"
        form={form}
        variant={destructive ? "destructive" : "default"}
        disabled={disabled || pending}
      >
        {pending && <Spinner className="size-3.5" />}
        {t(submitKey)}
      </Button>
    </>
  )
}
