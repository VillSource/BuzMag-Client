import * as React from "react"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"

export const ORG_LE_STORAGE_KEY = "buzmag.org.activeLegalEntityRefId"

export interface OrganizationContextValue {
  activeLegalEntityRefId: string
  setActiveLegalEntityRefId: (value: string) => void
}

export const OrganizationContext =
  React.createContext<OrganizationContextValue | null>(null)

export function readInitialLegalEntity(): string {
  try {
    return window.sessionStorage.getItem(ORG_LE_STORAGE_KEY) || "all"
  } catch {
    return "all"
  }
}

export function useOrganizationContext(): OrganizationContextValue {
  const ctx = React.useContext(OrganizationContext)
  if (!ctx) {
    throw new Error(
      "useOrganizationContext must be used inside OrganizationContextProvider"
    )
  }
  return ctx
}

export function resolveRequiredLegalEntityRefId(
  selectedRefId: string,
  options: UnifiedOptionItemDto[]
): string {
  if (
    selectedRefId &&
    selectedRefId !== "all" &&
    options.some((opt) => opt.value === selectedRefId)
  ) {
    return selectedRefId
  }
  return options[0]?.value ?? ""
}
