import {
  getAllOrganizationUnitQueryKey,
  getAllOrganizationUnitQueryOptions,
} from "@/api/hooks/organizations/useGetAllOrganizationUnit";
import {
  getCurrentPositionAllocationsQueryKey,
  getCurrentPositionAllocationsQueryOptions,
} from "@/api/hooks/organizations/useGetCurrentPositionAllocations";
import { allocatePositionMutationOptions } from "@/api/hooks/organizations/useAllocatePosition";
import { changePositionAllocationMutationOptions } from "@/api/hooks/organizations/useChangePositionAllocation";
import { endPositionAllocationMutationOptions } from "@/api/hooks/organizations/useEndPositionAllocation";
import { getAllPositionsQueryOptions } from "@/api/hooks/organizations/useGetAllPositions";
import type { OrganizationUnitDto } from "@/api/types/OrganizationUnitDto";
import type { PositionAllocationDto } from "@/api/types/PositionAllocationDto";
import type { PositionDto } from "@/api/types/PositionDto";
import type { CreateOrganizationUnitCommand } from "@/api/types/CreateOrganizationUnitCommand";
import { updateOrganizationUnitMutationOptions } from "@/api/hooks/organizations/useUpdateOrganizationUnit";
import { deleteOrganizationUnitMutationOptions } from "@/api/hooks/organizations/useDeleteOrganizationUnit";
import { createOrganizationUnitMutationOptions } from "@/api/hooks/organizations/useCreateOrganizationUnit";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, Fragment, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { useSessionStorage } from 'usehooks-ts'
import { useScrollRestoration } from "@/hooks/use-scrollRestoration";
import {
  ChevronRight,
  ChevronDown,
  Folder,
  File,
  Building2,
  RefreshCcw,
  Trash2,
  Pen,
  Plus,
  Check,
  ChevronsUpDown,
  MoreVertical,
  Briefcase,
  X,
  Loader2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppShell } from "@/app-shell/AppShell";
import {
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { apiClient } from "@/client";
import AppbarSlotContext from "@/app-shell/use-appbarSlot";
import { Kbd } from "@/components/ui/kbd";
import { useHotkeys } from "react-hotkeys-hook";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export type FormValues = {
  name: string;
  code: string;
  description: string;
};

/* =========================================================================
   SMART COMPONENTS (Containers)
   ========================================================================= */

export function OrganizationUnitPage() {
  const { data, isLoading, isError, refetch } = useQuery(
    getAllOrganizationUnitQueryOptions({ client: apiClient }),
  );

  useScrollRestoration("org-unit-scroll", !isLoading && data !== undefined);

  const { setPanelContent, setPanelOpen, setSheetContent, setSheetOpen } =
    useAppShell();
  const isMobile = useIsMobile();

  useEffect(() => {
    return () => {
      setPanelContent(undefined);
      setPanelOpen(false);
    };
  }, [setPanelContent, setPanelOpen]);

  const openOverlay = (content: React.ReactNode, title: string = "") => {
    if (isMobile) {
      setSheetContent({
        content,
        description: "",
        snapPoints: ["auto", "auto"],
        title,
      });
      setSheetOpen(true);
    } else {
      setPanelContent(content);
      setPanelOpen(true);
    }
  };

  const handleRowManagePositions = (item: OrganizationUnitDto) => {
    openOverlay(
      <OrgUnitPositionsContainer
        orgUnit={item}
        key={`positions-${item.referenceId}`}
      />,
      `Positions - ${item.name || ""}`
    );
  };

  const handleRowEdit = (item: OrganizationUnitDto) => {
    openOverlay(
      <OrganizationDetailContainer
        data={item}
        isEditable={true}
        onManagePositions={() => handleRowManagePositions(item)}
        key={`edit-${item.referenceId}`}
      />,
    );
  };

  const handleRowDelete = (item: OrganizationUnitDto) => {
    openOverlay(
      <OrganizationDeleteContainer
        data={item}
        key={`delete-${item.referenceId}`}
      />,
    );
  };

  const handleAddTopLevel = () => {
    openOverlay(
      <OrganizationCreateContainer
        allUnits={data || []}
        key={`create-top-level-${Date.now()}`}
      />,
    );
  };

  const handleRowAddChild = (item: OrganizationUnitDto) => {
    openOverlay(
      <OrganizationCreateContainer
        allUnits={data || []}
        initialParentId={item.referenceId}
        lockParent={true}
        key={`create-child-${item.referenceId}`}
      />,
    );
  };

  if (isError) {
    return <div className="p-8 text-red-500">Error loading data.</div>;
  }

  return (
    <div className="py-4">
      <div className="flex items-center justify-between mb-6 px-4">
        <h2 className="text-2xl font-bold tracking-tight">
          Organization Units
        </h2>
        <div className="flex gap-2">
          <AppbarSlotContext>
            <Button onClick={handleAddTopLevel} className="group/addbtn">
              <Plus className="h-4 w-4 " />
              Add
            </Button>
          </AppbarSlotContext>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="sm:hidden px-2">
        <OrganizationList
          data={data || []}
          isLoading={isLoading}
          onRowEdit={handleRowEdit}
          onRowDelete={handleRowDelete}
          onRowAddChild={handleRowAddChild}
          onRowManagePositions={handleRowManagePositions}
        />
      </div>
      <div className="hidden sm:block">
        <OrganizationTable
          data={data || []}
          isLoading={isLoading}
          onRowEdit={handleRowEdit}
          onRowDelete={handleRowDelete}
          onRowAddChild={handleRowAddChild}
          onRowManagePositions={handleRowManagePositions}
        />
      </div>
    </div>
  );
}

function OrganizationCreateContainer({
  allUnits,
  initialParentId = null,
  lockParent = false,
}: {
  allUnits: OrganizationUnitDto[];
  initialParentId?: string | null;
  lockParent?: boolean;
}) {
  const { setPanelOpen, setSheetOpen } = useAppShell();
  const queryClient = useQueryClient();
  const mutation = useMutation(
    createOrganizationUnitMutationOptions({ client: apiClient }),
  );

  const handleSave = (formData: CreateOrganizationUnitCommand) => {
    mutation.mutate(
      {
        body: formData,
      },
      {
        onSuccess: () => {
          setPanelOpen(false);
          setSheetOpen(false);
          queryClient.invalidateQueries({
            queryKey: getAllOrganizationUnitQueryKey(),
          });
        },
      },
    );
  };

  const handleCancel = () => {
    setPanelOpen(false);
    setSheetOpen(false);
  };

  return (
    <CreatePanel
      allUnits={allUnits}
      initialParentId={initialParentId}
      lockParent={lockParent}
      isSaving={mutation.isPending}
      onSave={handleSave}
      onCancel={handleCancel}
    />
  );
}

function OrganizationDetailContainer({
  data,
  isEditable,
  onManagePositions,
}: {
  data: OrganizationUnitDto;
  isEditable: boolean;
  onManagePositions?: () => void;
}) {
  const { setPanelOpen, setSheetOpen } = useAppShell();
  const queryClient = useQueryClient();
  const mutation = useMutation(
    updateOrganizationUnitMutationOptions({ client: apiClient }),
  );

  const handleSave = (formData: FormValues) => {
    mutation.mutate(
      { body: formData, path: { organizationUnitId: data.referenceId! } },
      {
        onSuccess: () => {
          setPanelOpen(false);
          setSheetOpen(false);
          queryClient.invalidateQueries({
            queryKey: getAllOrganizationUnitQueryKey(),
          });
        },
      },
    );
  };

  const handleCancel = () => {
    setPanelOpen(false);
    setSheetOpen(false);
  };

  return (
    <DetailPanel
      data={data}
      isEditable={isEditable}
      isSaving={mutation.isPending}
      onSave={handleSave}
      onCancel={handleCancel}
      onManagePositions={onManagePositions}
    />
  );
}

function OrganizationDeleteContainer({ data }: { data: OrganizationUnitDto }) {
  const { setPanelOpen, setSheetOpen } = useAppShell();
  const queryClient = useQueryClient();
  const mutation = useMutation(
    deleteOrganizationUnitMutationOptions({ client: apiClient }),
  );

  const handleConfirm = () => {
    mutation.mutate(
      { path: { organizationUnitId: data.referenceId! } },
      {
        onSuccess: () => {
          setPanelOpen(false);
          setSheetOpen(false);
          queryClient.invalidateQueries({
            queryKey: getAllOrganizationUnitQueryKey(),
          });
        },
      },
    );
  };

  const handleCancel = () => {
    setPanelOpen(false);
    setSheetOpen(false);
  };

  return (
    <DeleteConfirmationPanel
      data={data}
      isDeleting={mutation.isPending}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    />
  );
}

function OrgUnitPositionsContainer({
  orgUnit,
}: {
  orgUnit: OrganizationUnitDto;
}) {
  const { setPanelOpen, setSheetOpen } = useAppShell();
  const queryClient = useQueryClient();

  const { data: allocations, isLoading: isLoadingAllocations } = useQuery(
    getCurrentPositionAllocationsQueryOptions(
      { path: { organizationUnitId: orgUnit.referenceId! } },
      { client: apiClient },
    ),
  );

  const { data: allPositions, isLoading: isLoadingPositions } = useQuery(
    getAllPositionsQueryOptions({ client: apiClient }),
  );

  const allocateMutation = useMutation(
    allocatePositionMutationOptions({ client: apiClient }),
  );

  const changeMutation = useMutation(
    changePositionAllocationMutationOptions({ client: apiClient }),
  );

  const endMutation = useMutation(
    endPositionAllocationMutationOptions({ client: apiClient }),
  );

  const handleAllocate = (positionId: string, headCount: number) => {
    allocateMutation.mutate(
      {
        path: { organizationUnitId: orgUnit.referenceId! },
        body: { positionId, headCount } as any,
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getCurrentPositionAllocationsQueryKey({
              path: { organizationUnitId: orgUnit.referenceId! },
            }),
          });
          queryClient.invalidateQueries({
            queryKey: getAllOrganizationUnitQueryKey(),
          });
        },
      },
    );
  };

  const handleChangeHeadCount = (allocationId: string, headCount: number) => {
    changeMutation.mutate(
      {
        path: { allocationId },
        body: { headCount } as any,
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getCurrentPositionAllocationsQueryKey({
              path: { organizationUnitId: orgUnit.referenceId! },
            }),
          });
        },
      },
    );
  };

  const handleEndAllocation = (allocationId: string) => {
    endMutation.mutate(
      {
        path: { allocationId },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getCurrentPositionAllocationsQueryKey({
              path: { organizationUnitId: orgUnit.referenceId! },
            }),
          });
          queryClient.invalidateQueries({
            queryKey: getAllOrganizationUnitQueryKey(),
          });
        },
      },
    );
  };

  const handleClose = () => {
    setPanelOpen(false);
    setSheetOpen(false);
  };

  return (
    <OrgUnitPositionsPanel
      orgUnit={orgUnit}
      allocations={allocations || []}
      allPositions={allPositions || []}
      isLoading={isLoadingAllocations || isLoadingPositions}
      isAllocating={allocateMutation.isPending}
      isChanging={changeMutation.isPending}
      isEnding={endMutation.isPending}
      onAllocate={handleAllocate}
      onChangeHeadCount={handleChangeHeadCount}
      onEndAllocation={handleEndAllocation}
      onClose={handleClose}
    />
  );
}

/* =========================================================================
   DUMB COMPONENTS (Presentational)
   ========================================================================= */

function OrganizationTable({
  data,
  isLoading,
  onRowEdit,
  onRowDelete,
  onRowAddChild,
  onRowManagePositions,
}: {
  data: OrganizationUnitDto[];
  isLoading: boolean;
  onRowEdit: (item: OrganizationUnitDto) => void;
  onRowDelete: (item: OrganizationUnitDto) => void;
  onRowAddChild: (item: OrganizationUnitDto) => void;
  onRowManagePositions: (item: OrganizationUnitDto) => void;
}) {
  return (
    <div className="w-full md:rounded-md border bg-card md:shadow-sm">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[400px]">Name</TableHead>
            <TableHead>Code</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Reference Id</TableHead>
            <TableHead className="w-[160px] text-center">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <>
              {Array.from({ length: 10 }).map((_, row) => (
                <TableRow key={row}>
                  {Array.from({ length: 5 }).map((_, col) => (
                    <TableCell key={col}>
                      <Skeleton className="h-3 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </>
          ) : !data || data.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={5}
                className="h-24 text-center text-muted-foreground"
              >
                No organization units found.
              </TableCell>
            </TableRow>
          ) : (
            data.map((item) => (
              <OrgUnitTableRow
                key={item.referenceId || item.code || item.name}
                item={item}
                onRowEditing={onRowEdit}
                onRowDelete={onRowDelete}
                onRowAddChild={onRowAddChild}
                onRowManagePositions={onRowManagePositions}
              />
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

function OrgUnitTableRow({
  item,
  depth = 0,
  onRowEditing,
  onRowDelete,
  onRowAddChild,
  onRowManagePositions,
}: {
  item: OrganizationUnitDto;
  depth?: number;
  onRowEditing: (item: OrganizationUnitDto) => void;
  onRowDelete: (item: OrganizationUnitDto) => void;
  onRowAddChild: (item: OrganizationUnitDto) => void;
  onRowManagePositions: (item: OrganizationUnitDto) => void;
}) {
  const [isOpen, setIsOpen] = useState(true);
  const hasChildren = item.children && item.children.length > 0;

  return (
    <Fragment>
      <TableRow className={depth === 0 ? "bg-muted/20 hover:bg-muted/40" : ""}>
        <TableCell>
          <div
            className="flex items-center gap-2"
            style={{ paddingLeft: `${depth * 1.5}rem` }}
          >
            {hasChildren ? (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0 p-0 hover:bg-muted"
                onClick={() => setIsOpen(!isOpen)}
              >
                {isOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
            ) : (
              <div className="h-6 w-6 shrink-0" />
            )}
            {depth === 0 ? (
              <Building2 className="h-4 w-4 text-primary shrink-0" />
            ) : hasChildren ? (
              <Folder className="h-4 w-4 text-blue-500 shrink-0" />
            ) : (
              <File className="h-4 w-4 text-muted-foreground shrink-0" />
            )}
            <span
              onClick={() => onRowEditing(item)}
              className="font-medium whitespace-nowrap cursor-pointer hover:underline"
            >
              {item.name || "-"}
            </span>
          </div>
        </TableCell>
        <TableCell className="font-mono text-xs">{item.code || "-"}</TableCell>
        <TableCell
          className="max-w-62.5 truncate text-muted-foreground"
          title={item.description || ""}
        >
          {item.description || "-"}
        </TableCell>
        <TableCell className="whitespace-nowrap">
          {item.referenceId ? item.referenceId : "-"}
        </TableCell>

        <TableCell className="text-center">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-amber-600 hover:text-amber-900 hover:bg-amber-600/10"
            onClick={() => onRowManagePositions(item)}
            title="Manage Position Allocations"
          >
            <Briefcase className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-green-600 hover:text-green-900 hover:bg-green-600/10"
            onClick={() => onRowAddChild(item)}
            title="Add Child Unit"
          >
            <Plus className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-blue-600 hover:text-blue-900 hover:bg-blue-600/10"
            onClick={() => onRowEditing(item)}
            title="Edit Organization Unit"
          >
            <Pen className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={() => onRowDelete(item)}
            title="Delete Organization Unit"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </TableCell>
      </TableRow>
      {isOpen &&
        hasChildren &&
        item.children!.map((child) => (
          <OrgUnitTableRow
            key={child.referenceId || child.code || child.name}
            item={child}
            depth={depth + 1}
            onRowEditing={onRowEditing}
            onRowDelete={onRowDelete}
            onRowAddChild={onRowAddChild}
            onRowManagePositions={onRowManagePositions}
          />
        ))}
    </Fragment>
  );
}

function OrganizationList({
  data,
  isLoading,
  onRowEdit,
  onRowDelete,
  onRowAddChild,
  onRowManagePositions,
}: {
  data: OrganizationUnitDto[];
  isLoading: boolean;
  onRowEdit: (item: OrganizationUnitDto) => void;
  onRowDelete: (item: OrganizationUnitDto) => void;
  onRowAddChild: (item: OrganizationUnitDto) => void;
  onRowManagePositions: (item: OrganizationUnitDto) => void;
}) {
  return (
    <>
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 rounded-lg border bg-card p-4 shadow-sm">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : !data || data.length === 0 ? (
        <div className="rounded-lg border bg-card p-8 text-center text-muted-foreground shadow-sm">
          No organization units found.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {data.map((item) => (
            <OrgUnitListCardMobile
              key={item.referenceId || item.code || item.name}
              item={item}
              onRowEditing={onRowEdit}
              onRowDelete={onRowDelete}
              onRowAddChild={onRowAddChild}
              onRowManagePositions={onRowManagePositions}
            />
          ))}
        </div>
      )}
    </>
  );
}

function OrgUnitListCardMobile({
  item,
  depth = 0,
  onRowEditing,
  onRowDelete,
  onRowAddChild,
  onRowManagePositions,
}: {
  item: OrganizationUnitDto;
  depth?: number;
  onRowEditing: (item: OrganizationUnitDto) => void;
  onRowDelete: (item: OrganizationUnitDto) => void;
  onRowAddChild: (item: OrganizationUnitDto) => void;
  onRowManagePositions: (item: OrganizationUnitDto) => void;
}) {
  const [isOpen, setIsOpen] = useSessionStorage( `org-unit-list-node-explans:${item.referenceId}`, false);
  const hasChildren = item.children && item.children.length > 0;

  return (
    <Fragment>
      <div
        className={`flex items-start justify-between rounded-lg border bg-card p-3 shadow-sm relative ${
          depth === 0 ? "border-l-4 border-l-primary" : "border-l-2 border-l-border mt-1"
        }`}
        style={{ marginLeft: `${depth * 1}rem` }}
      >
        {/* Left Side: Toggle + Icon + Text Data */}
        <div className="flex items-start gap-2 overflow-hidden w-full pr-2">
          
          {/* Expand/Collapse Toggle */}
          <div className="mt-0.5 shrink-0">
            {hasChildren ? (
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5 p-0 hover:bg-muted"
                onClick={() => setIsOpen(!isOpen)}
              >
                {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </Button>
            ) : (
              <div className="h-5 w-5 shrink-0" /> // Invisible spacer to maintain alignment
            )}
          </div>

          {/* Node Icon */}
          <div className="mt-1 shrink-0">
            {depth === 0 ? (
              <Building2 className="h-4 w-4 text-primary" />
            ) : hasChildren ? (
              <Folder className="h-4 w-4 text-blue-500" />
            ) : (
              <File className="h-4 w-4 text-muted-foreground" />
            )}
          </div>

          {/* Text Information (Name, Code, Description) */}
          <div className="flex flex-col overflow-hidden">
            <span
              onClick={() => onRowEditing(item)}
              className="font-medium text-sm truncate cursor-pointer hover:underline"
            >
              {item.name || "-"} {item.code && <span className="text-muted-foreground font-normal">({item.code})</span>}
            </span>
            
            {item.description && (
              <span className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                {item.description}
              </span>
            )}
          </div>
        </div>

        {/* Right Side: Action Menu (Dropdown) */}
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 -mr-1 text-muted-foreground hover:text-foreground">
              <MoreVertical className="h-4 w-4" />
              <span className="sr-only">Open menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={() => onRowManagePositions(item)}>
              <Briefcase className="mr-2 h-4 w-4 text-amber-600 dark:text-amber-500" />
              <span>Positions</span>
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => onRowAddChild(item)}>
              <Plus className="mr-2 h-4 w-4 text-green-600 dark:text-green-500" />
              <span>Add Child</span>
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={() => onRowEditing(item)}>
              <Pen className="mr-2 h-4 w-4 text-blue-600 dark:text-blue-500" />
              <span>Edit</span>
            </DropdownMenuItem>
            
            <DropdownMenuSeparator />
            
            <DropdownMenuItem 
              onClick={() => onRowDelete(item)} 
              className="text-destructive focus:text-destructive focus:bg-destructive/10"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              <span>Delete</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Recursive Children Rendering */}
      {isOpen &&
        hasChildren &&
        item.children!.map((child) => (
          <OrgUnitListCardMobile
            key={child.referenceId || child.code || child.name}
            item={child}
            depth={depth + 1}
            onRowEditing={onRowEditing}
            onRowDelete={onRowDelete}
            onRowAddChild={onRowAddChild}
            onRowManagePositions={onRowManagePositions}
          />
        ))}
    </Fragment>
  );
}

function flattenOrgUnits(
  units: OrganizationUnitDto[]
): { value: string; label: string }[] {
  let result: { value: string; label: string }[] = [];
  units.forEach((u) => {
    const currentLabel = u.name || "Unknown";
    if (u.referenceId) {
      result.push({ value: u.referenceId, label: currentLabel });
    }
    if (u.children && u.children.length > 0) {
      result = result.concat(flattenOrgUnits(u.children));
    }
  });
  return result;
}

function CreatePanel({
  allUnits,
  initialParentId,
  lockParent,
  isSaving = false,
  onSave,
  onCancel,
}: {
  allUnits: OrganizationUnitDto[];
  initialParentId?: string | null;
  lockParent?: boolean;
  isSaving?: boolean;
  onSave: (data: CreateOrganizationUnitCommand) => void;
  onCancel: () => void;
}) {
  const [openCombobox, setOpenCombobox] = useState(false);

  const parentOptions = useMemo(() => flattenOrgUnits(allUnits), [allUnits]);

  const { register, handleSubmit, setValue, watch, setFocus } =
    useForm<CreateOrganizationUnitCommand>({
      defaultValues: {
        name: "",
        code: "",
        description: "",
        parentId: initialParentId || null,
      },
    });

  const watchParentId = watch("parentId");

  useEffect(() => {
    const timer = setTimeout(() => {
      setFocus("name");
    }, 400);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        clearTimeout(timer);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [setFocus]);

  useHotkeys(
    "ctrl+s, meta+s",
    (e) => {
      e.preventDefault();
      handleSubmit(onSave)();
    },
    { enableOnFormTags: true },
  );

  return (
    <>
      <SidebarHeader className="font-semibold text-lg border-b pb-4">
        {lockParent
          ? "Add Child Organization Unit"
          : "Create Organization Unit"}
      </SidebarHeader>

      <SidebarContent className="p-4 overflow-y-auto">
        <div className="flex flex-col gap-4">
          <div className="space-y-2">
            <Label htmlFor="name">
              Name <span className="text-destructive">*</span>
            </Label>
            <Input
              autoComplete="off"
              id="name"
              placeholder="Engineering Department"
              disabled={isSaving}
              required
              {...register("name")}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="code">
              Code <span className="text-destructive">*</span>
            </Label>
            <Input
              autoComplete="off"
              id="code"
              placeholder="OU-ENG"
              disabled={isSaving}
              required
              {...register("code")}
            />
          </div>

          <div className="space-y-2 flex flex-col">
            <Label>Parent Unit</Label>
            <Popover open={openCombobox} onOpenChange={setOpenCombobox}>
              <PopoverTrigger>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={openCombobox}
                  disabled={lockParent || isSaving}
                  className="w-full justify-between font-normal text-left truncate"
                >
                  {watchParentId
                    ? parentOptions.find((o) => o.value === watchParentId)
                        ?.label
                    : "None (Top Level)"}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-75 p-0" align="start">
                <Command>
                  <CommandInput placeholder="Search organization unit..." />
                  <CommandList>
                    <CommandEmpty>No unit found.</CommandEmpty>
                    <CommandGroup>
                      <CommandItem
                        value=""
                        onSelect={() => {
                          setValue("parentId", null);
                          setOpenCombobox(false);
                        }}
                      >
                        <Check
                          className={`mr-2 h-4 w-4 ${!watchParentId ? "opacity-100" : "opacity-0"}`}
                        />
                        None (Top Level)
                      </CommandItem>
                      {parentOptions.map((option) => (
                        <CommandItem
                          key={option.value}
                          value={option.label}
                          onSelect={() => {
                            setValue("parentId", option.value);
                            setOpenCombobox(false);
                          }}
                        >
                          <Check
                            className={`mr-2 h-4 w-4 ${watchParentId === option.value ? "opacity-100" : "opacity-0"}`}
                          />
                          {option.label}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Add details about this unit..."
              className="resize-none h-24"
              disabled={isSaving}
              {...register("description")}
            />
          </div>
        </div>
      </SidebarContent>

      <SidebarFooter className="border-t pt-4 mt-auto">
        <div className="flex w-full gap-2">
          <Button
            onClick={handleSubmit(onSave)}
            className="flex-1"
            disabled={isSaving}
          >
            {isSaving ? "Creating..." : "Create"}{" "}
            {!isSaving && (
              <Kbd className="bg-background/10 text-primary-foreground">
                ctl+s
              </Kbd>
            )}
          </Button>
          <Button
            variant="secondary"
            className="flex-1"
            onClick={onCancel}
            disabled={isSaving}
          >
            Cancel<Kbd className="bg-background/10">esc</Kbd>
          </Button>
        </div>
      </SidebarFooter>
    </>
  );
}

function DeleteConfirmationPanel({
  data,
  isDeleting,
  onConfirm,
  onCancel,
}: {
  data: OrganizationUnitDto;
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useHotkeys(
    "enter",
    (e) => {
      e.preventDefault();
      onConfirm();
    },
    { enableOnFormTags: true },
  );

  return (
    <>
      <SidebarHeader className="font-semibold text-lg border-b pb-4 text-destructive">
        Confirm Deletion
      </SidebarHeader>

      <SidebarContent className="p-4 overflow-y-auto">
        <div className="flex flex-col gap-4">
          <p className="text-sm">
            Are you sure you want to delete the following organization unit?
            This action cannot be undone.
          </p>

          <div className="bg-muted p-4 rounded-md space-y-2 mt-2 border">
            <div className="grid grid-cols-3 gap-1 text-sm">
              <span className="font-medium text-muted-foreground">Name:</span>
              <span className="col-span-2 font-medium">{data.name}</span>
            </div>
            <div className="grid grid-cols-3 gap-1 text-sm">
              <span className="font-medium text-muted-foreground">Code:</span>
              <span className="col-span-2">{data.code || "-"}</span>
            </div>
          </div>

          {data.children && data.children.length > 0 && (
            <p className="text-sm text-destructive font-medium mt-2">
              Warning: This unit contains {data.children.length} child unit(s).
              Deleting it might affect them.
            </p>
          )}
        </div>
      </SidebarContent>

      <SidebarFooter className="border-t pt-4 mt-auto">
        <div className="flex w-full gap-2">
          <Button
            variant="destructive"
            onClick={onConfirm}
            className="flex-1"
            disabled={isDeleting}
          >
            {isDeleting ? "Deleting..." : "Delete"}
            {!isDeleting && (
              <Kbd className="bg-primary/10 text-destructive-foreground">↵</Kbd>
            )}
          </Button>
          <Button
            variant="secondary"
            className="flex-1"
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancel<kbd className="bg-background/20">esc</kbd>
          </Button>
        </div>
      </SidebarFooter>
    </>
  );
}

function DetailPanel({
  data,
  isEditable,
  isSaving = false,
  onSave,
  onCancel,
  onManagePositions,
}: {
  data: OrganizationUnitDto;
  isEditable: boolean;
  isSaving?: boolean;
  onSave: (data: FormValues) => void;
  onCancel: () => void;
  onManagePositions?: () => void;
}) {
  const { register, handleSubmit } = useForm<FormValues>({
    defaultValues: {
      name: data.name || "",
      code: data.code || "",
      description: data.description || "",
    },
  });

  useHotkeys(
    "ctrl+s, meta+s",
    (e) => {
      if (!isEditable) return;
      e.preventDefault();
      handleSubmit(onSave)();
      console.log(onSave);
    },
    { enableOnFormTags: true },
  );

  return (
    <>
      <SidebarHeader className="font-semibold text-lg border-b pb-4">
        Organization Unit {isEditable ? "Edit" : "Detail"}
      </SidebarHeader>

      <SidebarContent className="p-4 overflow-y-auto">
        <div className="flex flex-col gap-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            {isEditable ? (
              <Input
                id="name"
                placeholder="Engineering Department"
                disabled={isSaving}
                autoComplete="off"
                {...register("name")}
              />
            ) : (
              <div className="text-sm py-1.5 font-medium">
                {data.name || "-"}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="code">Code</Label>
            {isEditable ? (
              <Input
                id="code"
                placeholder="OU-ENG"
                disabled={isSaving}
                autoComplete="off"
                {...register("code")}
              />
            ) : (
              <div className="text-sm py-1.5">{data.code || "-"}</div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            {isEditable ? (
              <Textarea
                id="description"
                placeholder="Add details about this unit..."
                className="resize-none h-24"
                disabled={isSaving}
                {...register("description")}
              />
            ) : (
              <div className="text-sm py-1.5 whitespace-pre-wrap text-muted-foreground">
                {data.description || "-"}
              </div>
            )}
          </div>

          <div className="mt-4 pt-4 border-t">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Positions</p>
                <p className="text-xs text-muted-foreground">
                  View and manage assigned positions & headcounts
                </p>
              </div>
              {onManagePositions && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-xs h-8"
                  onClick={onManagePositions}
                >
                  <Briefcase className="h-3.5 w-3.5 text-amber-600" />
                  Manage Positions
                </Button>
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t space-y-1 text-xs text-muted-foreground">
            <p className="font-medium text-foreground mb-2">
              System Information
            </p>
            <div className="grid grid-cols-3 gap-1">
              <span className="font-medium">Path:</span>
              <span className="col-span-2 truncate" title={data.path}>
                {data.path || "-"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="font-medium">Ref ID:</span>
              <span className="col-span-2 truncate" title={data.referenceId}>
                {data.referenceId || "-"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="font-medium">Created:</span>
              <span className="col-span-2">
                {data.createdOnUtc
                  ? new Date(data.createdOnUtc).toLocaleString()
                  : "-"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="font-medium">Modified:</span>
              <span className="col-span-2">
                {data.lastModifiedOnUtc
                  ? new Date(data.lastModifiedOnUtc).toLocaleString()
                  : "-"}
              </span>
            </div>
          </div>
        </div>
      </SidebarContent>

      <SidebarFooter className="border-t pt-4 mt-auto">
        <div className="flex w-full gap-2">
          {isEditable ? (
            <>
              <Button
                onClick={handleSubmit(onSave)}
                className="flex-1"
                disabled={isSaving}
              >
                {isSaving ? "Saving..." : "Save"}{" "}
                {!isSaving && (
                  <kbd className="bg-background/10 text-primary-foreground">
                    ctl+s
                  </kbd>
                )}
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                onClick={onCancel}
                disabled={isSaving}
              >
                Cancel <Kbd>esc</Kbd>
              </Button>
            </>
          ) : (
            <Button variant="secondary" className="flex-1" onClick={onCancel}>
              Close <Kbd>esc</Kbd>
            </Button>
          )}
        </div>
      </SidebarFooter>
    </>
  );
}

function OrgUnitPositionsPanel({
  orgUnit,
  allocations,
  allPositions,
  isLoading,
  isAllocating,
  isChanging,
  isEnding,
  onAllocate,
  onChangeHeadCount,
  onEndAllocation,
  onClose,
}: {
  orgUnit: OrganizationUnitDto;
  allocations: PositionAllocationDto[];
  allPositions: PositionDto[];
  isLoading: boolean;
  isAllocating: boolean;
  isChanging: boolean;
  isEnding: boolean;
  onAllocate: (positionId: string, headCount: number) => void;
  onChangeHeadCount: (allocationId: string, headCount: number) => void;
  onEndAllocation: (allocationId: string) => void;
  onClose: () => void;
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [selectedPositionId, setSelectedPositionId] = useState<string>("");
  const [headCount, setHeadCount] = useState<number>(1);
  const [openCombobox, setOpenCombobox] = useState(false);

  // For editing head count
  const [editingAllocationId, setEditingAllocationId] = useState<string | null>(null);
  const [editHeadCountValue, setEditHeadCountValue] = useState<number>(1);

  // Available positions that aren't already allocated
  const allocatedPositionIds = useMemo(() => {
    return new Set(allocations.map((a) => a.position?.referenceId).filter(Boolean));
  }, [allocations]);

  const availablePositions = useMemo(() => {
    return allPositions.filter((p) => p.referenceId && !allocatedPositionIds.has(p.referenceId));
  }, [allPositions, allocatedPositionIds]);

  const handleStartAdd = () => {
    setSelectedPositionId("");
    setHeadCount(1);
    setIsAdding(true);
  };

  const handleCancelAdd = () => {
    setIsAdding(false);
    setSelectedPositionId("");
    setHeadCount(1);
  };

  const handleSubmitAllocate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPositionId) return;
    onAllocate(selectedPositionId, headCount > 0 ? headCount : 1);
    setIsAdding(false);
    setSelectedPositionId("");
    setHeadCount(1);
  };

  const handleStartEdit = (item: PositionAllocationDto) => {
    setEditingAllocationId(item.referenceId || null);
    setEditHeadCountValue(Number(item.headCount) || 1);
  };

  const handleSaveEdit = (allocationId: string) => {
    onChangeHeadCount(allocationId, editHeadCountValue > 0 ? editHeadCountValue : 1);
    setEditingAllocationId(null);
  };

  const handleCancelEdit = () => {
    setEditingAllocationId(null);
  };

  const selectedPositionLabel = useMemo(() => {
    const pos = allPositions.find((p) => p.referenceId === selectedPositionId);
    return pos ? `${pos.name || "Unnamed"} (${pos.code || "-"})` : "Select a position...";
  }, [allPositions, selectedPositionId]);

  return (
    <>
      <SidebarHeader className="border-b pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-amber-600" />
            <div>
              <h3 className="font-semibold text-lg leading-none">Position Allocations</h3>
              <p className="text-xs text-muted-foreground mt-1">
                {orgUnit.name || "-"} {orgUnit.code && `(${orgUnit.code})`}
              </p>
            </div>
          </div>
          {!isAdding && (
            <Button
              type="button"
              size="sm"
              className="gap-1 h-8 text-xs"
              onClick={handleStartAdd}
              disabled={availablePositions.length === 0}
            >
              <Plus className="h-3.5 w-3.5" />
              Assign Position
            </Button>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="p-4 overflow-y-auto space-y-4">
        {/* Allocate Form */}
        {isAdding && (
          <form
            onSubmit={handleSubmitAllocate}
            className="rounded-lg border bg-muted/40 p-4 space-y-3 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Assign New Position</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={handleCancelAdd}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Position</Label>
              <Popover open={openCombobox} onOpenChange={setOpenCombobox}>
                <PopoverTrigger>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={openCombobox}
                    className="w-full justify-between font-normal text-left truncate text-xs h-9"
                  >
                    <span className="truncate">{selectedPositionLabel}</span>
                    <ChevronsUpDown className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-72 p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Search positions..." className="text-xs" />
                    <CommandList>
                      <CommandEmpty>No available position found.</CommandEmpty>
                      <CommandGroup>
                        {availablePositions.map((pos) => (
                          <CommandItem
                            key={pos.referenceId}
                            value={`${pos.name} ${pos.code}`}
                            onSelect={() => {
                              setSelectedPositionId(pos.referenceId || "");
                              setOpenCombobox(false);
                            }}
                            className="text-xs"
                          >
                            <Check
                              className={`mr-2 h-3.5 w-3.5 ${
                                selectedPositionId === pos.referenceId ? "opacity-100" : "opacity-0"
                              }`}
                            />
                            {pos.name} <span className="text-muted-foreground font-mono">({pos.code})</span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="headCount" className="text-xs">Head Count</Label>
              <Input
                id="headCount"
                type="number"
                min={1}
                value={headCount}
                onChange={(e) => setHeadCount(parseInt(e.target.value, 10) || 1)}
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="flex gap-2 pt-1">
              <Button
                type="submit"
                size="sm"
                className="flex-1 h-8 text-xs"
                disabled={!selectedPositionId || isAllocating}
              >
                {isAllocating ? (
                  <>
                    <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                    Assigning...
                  </>
                ) : (
                  "Assign"
                )}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-8 text-xs"
                onClick={handleCancelAdd}
                disabled={isAllocating}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {/* Allocations list */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-lg border p-3 space-y-2">
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="h-3 w-2/5" />
              </div>
            ))}
          </div>
        ) : allocations.length === 0 ? (
          <div className="rounded-lg border border-dashed p-8 text-center space-y-3">
            <Briefcase className="h-8 w-8 mx-auto text-muted-foreground/60" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">No positions allocated</p>
              <p className="text-xs text-muted-foreground/80">
                Assign positions to this organization unit to define headcounts and roles.
              </p>
            </div>
            {!isAdding && availablePositions.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs gap-1"
                onClick={handleStartAdd}
              >
                <Plus className="h-3.5 w-3.5" />
                Assign Position
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
              <span>Allocated Positions ({allocations.length})</span>
              <span>
                Total Headcount:{" "}
                <span className="font-semibold text-foreground">
                  {allocations.reduce((sum, a) => sum + (Number(a.headCount) || 0), 0)}
                </span>
              </span>
            </div>

            {allocations.map((item) => {
              const isEditingThis = editingAllocationId === item.referenceId;
              return (
                <div
                  key={item.referenceId}
                  className="flex flex-col gap-2 rounded-lg border bg-card p-3 shadow-2xs hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 overflow-hidden">
                      <div className="mt-0.5 p-1.5 rounded-md bg-amber-500/10 text-amber-600 shrink-0">
                        <Briefcase className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col overflow-hidden">
                        <span className="font-medium text-sm truncate">
                          {item.position?.name || "Unknown Position"}
                        </span>
                        <div className="flex items-center gap-2 mt-0.5">
                          {item.position?.code && (
                            <span className="font-mono text-xs text-muted-foreground">
                              {item.position.code}
                            </span>
                          )}
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                            Headcount: {item.headCount ?? 1}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!isEditingThis ? (
                        <>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-blue-600 hover:bg-blue-600/10"
                            onClick={() => handleStartEdit(item)}
                            title="Edit Headcount"
                            disabled={isChanging || isEnding}
                          >
                            <Pen className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:bg-destructive/10"
                            onClick={() => item.referenceId && onEndAllocation(item.referenceId)}
                            title="End Allocation"
                            disabled={isChanging || isEnding}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground"
                          onClick={handleCancelEdit}
                          title="Cancel"
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Inline edit headcount */}
                  {isEditingThis && (
                    <div className="flex items-center gap-2 pt-2 border-t mt-1">
                      <Label htmlFor={`edit-hc-${item.referenceId}`} className="text-xs shrink-0">
                        New Headcount:
                      </Label>
                      <Input
                        id={`edit-hc-${item.referenceId}`}
                        type="number"
                        min={1}
                        value={editHeadCountValue}
                        onChange={(e) => setEditHeadCountValue(parseInt(e.target.value, 10) || 1)}
                        className="h-7 w-20 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        className="h-7 text-xs px-2.5 ml-auto"
                        onClick={() => item.referenceId && handleSaveEdit(item.referenceId)}
                        disabled={isChanging}
                      >
                        {isChanging ? <Loader2 className="h-3 w-3 animate-spin" /> : "Save"}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="h-7 text-xs px-2"
                        onClick={handleCancelEdit}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}

                  {item.effectiveFrom && (
                    <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <span>Effective from: {new Date(item.effectiveFrom).toLocaleDateString()}</span>
                      {item.effectiveTo && (
                        <span> to {new Date(item.effectiveTo).toLocaleDateString()}</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t pt-4 mt-auto">
        <Button variant="secondary" className="w-full" onClick={onClose}>
          Close
        </Button>
      </SidebarFooter>
    </>
  );
}
