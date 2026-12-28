// The URL parser removes ASCII control characters and treats backslashes
// as slashes in HTTP(S) paths.
const CONTROL_CHARACTERS = /\p{Cc}/u

export function isSafeRootRelativeUrl(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\") &&
    !CONTROL_CHARACTERS.test(value)
  )
}
