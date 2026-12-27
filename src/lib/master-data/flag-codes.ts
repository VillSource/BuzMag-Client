import { hasFlag } from "country-flag-icons"

export type MasterDataFlagKind = "country" | "language" | "currency"

const LANGUAGE_TO_COUNTRY: Record<string, string> = {
  af: "ZA",
  am: "ET",
  ar: "SA",
  as: "IN",
  az: "AZ",
  be: "BY",
  bg: "BG",
  bn: "BD",
  bs: "BA",
  ca: "ES",
  cs: "CZ",
  cy: "GB",
  da: "DK",
  de: "DE",
  el: "GR",
  en: "GB",
  es: "ES",
  et: "EE",
  eu: "ES",
  fa: "IR",
  fi: "FI",
  fil: "PH",
  fr: "FR",
  ga: "IE",
  gl: "ES",
  gu: "IN",
  ha: "NG",
  he: "IL",
  hi: "IN",
  hr: "HR",
  hu: "HU",
  hy: "AM",
  id: "ID",
  is: "IS",
  it: "IT",
  ja: "JP",
  jv: "ID",
  ka: "GE",
  kk: "KZ",
  km: "KH",
  kn: "IN",
  ko: "KR",
  ky: "KG",
  lo: "LA",
  lt: "LT",
  lv: "LV",
  mk: "MK",
  ml: "IN",
  mn: "MN",
  mr: "IN",
  ms: "MY",
  mt: "MT",
  my: "MM",
  nb: "NO",
  ne: "NP",
  nl: "NL",
  nn: "NO",
  no: "NO",
  or: "IN",
  pa: "IN",
  pl: "PL",
  ps: "AF",
  pt: "PT",
  ro: "RO",
  ru: "RU",
  si: "LK",
  sk: "SK",
  sl: "SI",
  so: "SO",
  sq: "AL",
  sr: "RS",
  sv: "SE",
  sw: "KE",
  ta: "IN",
  te: "IN",
  th: "TH",
  tl: "PH",
  tr: "TR",
  uk: "UA",
  ur: "PK",
  uz: "UZ",
  vi: "VN",
  xh: "ZA",
  yo: "NG",
  zh: "CN",
  zu: "ZA",
}

const CURRENCY_OVERRIDES: Record<string, string | null> = {
  EUR: "EU",
  ANG: "CW",
  XAF: "CM",
  XCD: "AG",
  XOF: "SN",
  XPF: "PF",
  XAU: null,
  XAG: null,
  XPT: null,
  XPD: null,
  XDR: null,
  XTS: null,
  XXX: null,
}

function validateFlag(code: string | null | undefined): string | null {
  if (!code) {
    return null
  }
  const upper = code.trim().toUpperCase()
  return hasFlag(upper) ? upper : null
}

export function resolveCountryFlagCode(code: string | null | undefined): string | null {
  if (!code) {
    return null
  }
  const trimmed = code.trim()
  const direct = validateFlag(trimmed)
  if (direct) {
    return direct
  }
  const prefix = trimmed.split("-")[0]
  return prefix.length === 2 ? validateFlag(prefix) : null
}

export function resolveLanguageFlagCode(code: string | null | undefined): string | null {
  if (!code) {
    return null
  }
  const parts = code.trim().split(/[-_]/)
  if (parts.length > 1) {
    const lastPart = parts.at(-1)
    const region = lastPart ? validateFlag(lastPart) : null
    if (region) {
      return region
    }
  }
  const base = parts[0].toLowerCase()
  const mapped = LANGUAGE_TO_COUNTRY[base]
  if (mapped) {
    return validateFlag(mapped)
  }
  return base.length === 2 ? validateFlag(base) : null
}

export function resolveCurrencyFlagCode(code: string | null | undefined): string | null {
  if (!code) {
    return null
  }
  const upper = code.trim().toUpperCase()
  if (upper in CURRENCY_OVERRIDES) {
    return validateFlag(CURRENCY_OVERRIDES[upper])
  }
  return upper.length >= 2 ? validateFlag(upper.slice(0, 2)) : null
}

export function resolveMasterDataFlagCode(
  kind: MasterDataFlagKind,
  code: string | null | undefined
): string | null {
  if (kind === "country") {
    return resolveCountryFlagCode(code)
  }
  if (kind === "language") {
    return resolveLanguageFlagCode(code)
  }
  return resolveCurrencyFlagCode(code)
}
