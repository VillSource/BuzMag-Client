import i18n from "@/lib/i18n"

export function localizePeopleMessage(message: string): string {
  const messages = i18n.getResource(
    i18n.resolvedLanguage ?? "en",
    "translation",
    "people.messages"
  ) as Record<string, string> | undefined
  return messages?.[message] ?? message
}
