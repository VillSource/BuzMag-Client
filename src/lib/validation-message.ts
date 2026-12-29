export function firstValidationMessage(value: unknown): string | null {
  if (!Array.isArray(value)) return null
  for (const item of value) {
    if (typeof item === "string" && item.trim()) return item.trim()
  }
  return null
}

export function firstFieldValidationMessage(errors: unknown): string | null {
  if (!errors || typeof errors !== "object" || Array.isArray(errors)) return null
  for (const messages of Object.values(errors)) {
    const message = firstValidationMessage(messages)
    if (message) return message
  }
  return null
}
