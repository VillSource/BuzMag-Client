import { enumDocumentTypes } from "@/api/generated/clients/masterData/enumDocumentTypes"
import { enumExchangeRateTypes } from "@/api/generated/clients/masterData/enumExchangeRateTypes"
import { enumHolidayTypes } from "@/api/generated/clients/masterData/enumHolidayTypes"
import { enumPaymentMethodCategories } from "@/api/generated/clients/masterData/enumPaymentMethodCategories"
import { enumRegionTypes } from "@/api/generated/clients/masterData/enumRegionTypes"
import { enumRoundingModes } from "@/api/generated/clients/masterData/enumRoundingModes"
import { enumSequenceOverflowPolicies } from "@/api/generated/clients/masterData/enumSequenceOverflowPolicies"
import { enumSequenceResetPolicies } from "@/api/generated/clients/masterData/enumSequenceResetPolicies"
import { enumSequenceTemplateTokens } from "@/api/generated/clients/masterData/enumSequenceTemplateTokens"
import { enumTaxTypes } from "@/api/generated/clients/masterData/enumTaxTypes"
import { enumUomDimensions } from "@/api/generated/clients/masterData/enumUomDimensions"
import { lookupCountries } from "@/api/generated/clients/masterData/lookupCountries"
import { lookupCurrencies } from "@/api/generated/clients/masterData/lookupCurrencies"
import { lookupHolidayCalendars } from "@/api/generated/clients/masterData/lookupHolidayCalendars"
import { lookupLanguages } from "@/api/generated/clients/masterData/lookupLanguages"
import { lookupMasterDataDocumentTypes } from "@/api/generated/clients/masterData/lookupMasterDataDocumentTypes"
import { lookupNumberSequences } from "@/api/generated/clients/masterData/lookupNumberSequences"
import { lookupPaymentMethods } from "@/api/generated/clients/masterData/lookupPaymentMethods"
import { lookupPaymentTerms } from "@/api/generated/clients/masterData/lookupPaymentTerms"
import { lookupRegions } from "@/api/generated/clients/masterData/lookupRegions"
import { lookupTaxCodes } from "@/api/generated/clients/masterData/lookupTaxCodes"
import { lookupTimeZones } from "@/api/generated/clients/masterData/lookupTimeZones"
import { lookupUnitsOfMeasure } from "@/api/generated/clients/masterData/lookupUnitsOfMeasure"
import type { PagedResponseOfUnifiedOptionItemDto } from "@/api/generated/types/PagedResponseOfUnifiedOptionItemDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"

export const MASTER_DATA_ENUM_STALE_TIME = 30 * 60 * 1000
export const MASTER_DATA_LOOKUP_STALE_TIME = 15 * 60 * 1000
export const MASTER_DATA_OPTION_GC_TIME = 60 * 60 * 1000
export const MASTER_DATA_LOOKUP_PAGE_SIZE = 30

export type MasterDataEnumKey =
  | "documentTypes"
  | "exchangeRateTypes"
  | "holidayTypes"
  | "paymentMethodCategories"
  | "regionTypes"
  | "roundingModes"
  | "sequenceOverflowPolicies"
  | "sequenceResetPolicies"
  | "sequenceTemplateTokens"
  | "taxTypes"
  | "uomDimensions"

export type MasterDataLookupKey =
  | "countries"
  | "currencies"
  | "holidayCalendars"
  | "languages"
  | "documentTypes"
  | "numberSequences"
  | "paymentMethods"
  | "paymentTerms"
  | "regions"
  | "taxCodes"
  | "timeZones"
  | "unitsOfMeasure"

export interface MasterDataLookupFilterMap {
  countries: { IsActive?: boolean; Alpha2Code?: string; Sort?: string }
  currencies: { IsActive?: boolean; Sort?: string }
  holidayCalendars: {
    IsActive?: boolean
    CountryCode?: string
    IsSystemTemplate?: boolean
    Sort?: string
  }
  languages: { IsActive?: boolean; IsRightToLeft?: boolean; Sort?: string }
  documentTypes: {
    ModuleName?: string
    HasDefaultSequence?: boolean
    Sort?: string
  }
  numberSequences: {
    IsActive?: boolean
    DocumentTypeCode?: string
    LegalEntityRefId?: string
    ScopeCode?: string
    ResetPolicy?: string
    Sort?: string
  }
  paymentMethods: {
    IsActive?: boolean
    Category?: string
    RequiresBankAccount?: boolean
    Sort?: string
  }
  paymentTerms: {
    IsActive?: boolean
    IsCashOnDelivery?: boolean
    Sort?: string
  }
  regions: {
    IsActive?: boolean
    CountryCode?: string
    ParentRegionCode?: string
    RegionType?: string
    Sort?: string
  }
  taxCodes: {
    IsActive?: boolean
    TaxType?: string
    IsInclusive?: boolean
    EffectiveOn?: string
    Sort?: string
  }
  timeZones: {
    IsActive?: boolean
    CountryCode?: string
    SupportsDaylightSaving?: boolean
    BaseUtcOffsetMinutes?: number | string
    Sort?: string
  }
  unitsOfMeasure: {
    IsActive?: boolean
    Dimension?: string
    IsBaseUnit?: boolean
    Sort?: string
  }
}

type EnumFetcher = (options: {
  query?: { keyword?: string }
  signal?: AbortSignal
}) => Promise<UnifiedOptionItemDto[]>

export const MASTER_DATA_ENUM_FETCHERS: Record<MasterDataEnumKey, EnumFetcher> =
  {
    documentTypes: (opts) => enumDocumentTypes(opts).unwrap(),
    exchangeRateTypes: (opts) => enumExchangeRateTypes(opts).unwrap(),
    holidayTypes: (opts) => enumHolidayTypes(opts).unwrap(),
    paymentMethodCategories: (opts) =>
      enumPaymentMethodCategories(opts).unwrap(),
    regionTypes: (opts) => enumRegionTypes(opts).unwrap(),
    roundingModes: (opts) => enumRoundingModes(opts).unwrap(),
    sequenceOverflowPolicies: (opts) =>
      enumSequenceOverflowPolicies(opts).unwrap(),
    sequenceResetPolicies: (opts) => enumSequenceResetPolicies(opts).unwrap(),
    sequenceTemplateTokens: (opts) => enumSequenceTemplateTokens(opts).unwrap(),
    taxTypes: (opts) => enumTaxTypes(opts).unwrap(),
    uomDimensions: (opts) => enumUomDimensions(opts).unwrap(),
  }

type LookupFetcher<K extends MasterDataLookupKey> = (options: {
  query: {
    PageNumber: number
    PageSize: number
    Keyword?: string
  } & MasterDataLookupFilterMap[K]
  signal?: AbortSignal
}) => Promise<PagedResponseOfUnifiedOptionItemDto>

export const MASTER_DATA_LOOKUP_FETCHERS: {
  [K in MasterDataLookupKey]: LookupFetcher<K>
} = {
  countries: (opts) => lookupCountries(opts).unwrap(),
  currencies: (opts) => lookupCurrencies(opts).unwrap(),
  holidayCalendars: (opts) => lookupHolidayCalendars(opts).unwrap(),
  languages: (opts) => lookupLanguages(opts).unwrap(),
  documentTypes: (opts) => lookupMasterDataDocumentTypes(opts).unwrap(),
  numberSequences: (opts) => lookupNumberSequences(opts).unwrap(),
  paymentMethods: (opts) => lookupPaymentMethods(opts).unwrap(),
  paymentTerms: (opts) => lookupPaymentTerms(opts).unwrap(),
  regions: (opts) => lookupRegions(opts).unwrap(),
  taxCodes: (opts) => lookupTaxCodes(opts).unwrap(),
  timeZones: (opts) => lookupTimeZones(opts).unwrap(),
  unitsOfMeasure: (opts) => lookupUnitsOfMeasure(opts).unwrap(),
}

export function getMasterDataEnumQueryKey(
  enumKey: MasterDataEnumKey,
  keyword?: string
) {
  return ["master-data", "enum", enumKey, keyword ?? ""] as const
}

export function getMasterDataLookupQueryKey<K extends MasterDataLookupKey>(
  lookupKey: K,
  params?: {
    keyword?: string
    filters?: MasterDataLookupFilterMap[K]
    pageSize?: number
  }
) {
  return [
    "master-data",
    "lookup",
    lookupKey,
    params?.filters ?? {},
    params?.keyword ?? "",
    params?.pageSize ?? MASTER_DATA_LOOKUP_PAGE_SIZE,
  ] as const
}
