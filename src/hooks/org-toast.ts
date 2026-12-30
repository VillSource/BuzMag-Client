import i18n from "@/lib/i18n"

export function orgToast(key: string) {
  return i18n.t(`orgToast.${key}`)
}
