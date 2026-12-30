export const languages = [
  { code: "en", label: "English" },
  { code: "th", label: "ไทย" },
] as const

export function isSupportedLanguage(
  value: string | null
): value is (typeof languages)[number]["code"] {
  return languages.some((language) => language.code === value)
}
