import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { EyeIcon, Maximize2Icon, PencilIcon, Trash2Icon } from "lucide-react"
import type { LegalEntitySummaryResponse } from "@/api/generated/types/LegalEntitySummaryResponse"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useIsMobile } from "@/hooks/use-mobile"
import { toSafeNumber } from "@/lib/organization/org-api-parsers"

export interface LegalEntitiesTableProps {
  entities: LegalEntitySummaryResponse[]
  onInspect: (entity: LegalEntitySummaryResponse) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onRequestDelete: (entity: LegalEntitySummaryResponse) => void
}

function buildRowActions(
  entity: LegalEntitySummaryResponse,
  props: LegalEntitiesTableProps,
  t: (key: string) => string
) {
  return [
    {
      id: "inspect",
      label: "Quick inspect",
      icon: <EyeIcon />,
      onSelect: () => props.onInspect(entity),
    },
    {
      id: "detail",
      label: "Open full detail",
      icon: <Maximize2Icon />,
      onSelect: () => props.onOpenFullPage(entity.refId),
    },
    {
      id: "edit",
      label: t("orgUi.legalEntities.actions.edit"),
      icon: <PencilIcon />,
      onSelect: () => props.onEdit(entity.refId),
    },
    {
      id: "delete",
      label: t("orgUi.legalEntities.actions.delete"),
      icon: <Trash2Icon />,
      variant: "destructive" as const,
      separatorBefore: true,
      onSelect: () => props.onRequestDelete(entity),
    },
  ]
}

function LegalEntitiesMobileList(props: Readonly<LegalEntitiesTableProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-col divide-y">
      {props.entities.map((entity) => (
        <div
          key={entity.refId}
          className="flex items-start justify-between gap-3 px-3.5 py-3 text-left transition-colors active:bg-muted/50"
        >
          <button
            type="button"
            onClick={() => props.onInspect(entity)}
            className="flex min-w-0 flex-1 flex-col gap-1 text-left"
          >
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className="font-mono text-[11px]">
                {entity.code}
              </Badge>
              <Badge variant="secondary" className="text-[11px]">
                {entity.countryCode}
              </Badge>
            </div>
            <span className="truncate text-sm font-medium">{entity.legalName}</span>
            <span className="truncate text-xs text-muted-foreground">
              {entity.intlName} ·{" "}
              {_adminOrgT("orgUi.legalEntities.table.taxIdLabel", { taxId: entity.taxId })}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {entity.baseCurrency} ·{" "}
              {_adminOrgT("orgUi.legalEntities.table.activeBranchesCount", {
                count: toSafeNumber(entity.activeBranchCount),
              })}
            </span>
          </button>
          <OrgRowActions
            title={entity.legalName}
            subtitle={entity.code}
            items={buildRowActions(entity, props, _adminOrgT)}
          />
        </div>
      ))}
    </div>
  )
}

export function LegalEntitiesTable(props: Readonly<LegalEntitiesTableProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isMobile = useIsMobile()
  if (isMobile) {
    return <LegalEntitiesMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">
            {_adminOrgT("organization.text.k676b9f8436", { defaultValue: "Legal Entity" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.kd523ebbd10", { defaultValue: "Country" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.k9d99f5224d", { defaultValue: "Tax ID" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.ke070de2244", { defaultValue: "Currency" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.kf578227926", { defaultValue: "Branches" })}
          </TableHead>
          <TableHead className="w-14 pr-6 text-right">
            {_adminOrgT("organization.text.kc3cd636a58", { defaultValue: "Actions" })}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.entities.map((entity) => (
          <TableRow
            key={entity.refId}
            onClick={() => props.onInspect(entity)}
            className="cursor-pointer"
          >
            <TableCell className="pl-6">
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">{entity.code}</span>
                  <span className="font-medium">{entity.legalName}</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {entity.tradeName ? `${entity.tradeName} · ${entity.intlName}` : entity.intlName}
                </span>
              </div>
            </TableCell>
            <TableCell>
              <Badge variant="outline">{entity.countryCode}</Badge>
            </TableCell>
            <TableCell className="font-mono text-xs">{entity.taxId}</TableCell>
            <TableCell>{entity.baseCurrency}</TableCell>
            <TableCell className="tabular-nums">{toSafeNumber(entity.activeBranchCount)}</TableCell>
            <TableCell className="pr-6 text-right">
              <OrgRowActions
                title={entity.legalName}
                subtitle={entity.code}
                items={buildRowActions(entity, props, _adminOrgT)}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
