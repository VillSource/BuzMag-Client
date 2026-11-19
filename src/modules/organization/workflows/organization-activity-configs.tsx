import type { ReactNode } from 'react';
import type {
  WorkflowActivityConfig,
  WorkflowActivityFieldConfig,
  WorkflowActivityLiteralControlProps,
  WorkflowActivityOutputConfig,
} from '@/core/registries/workflow-activity-registry';
import {
  DocumentTypeCodePicker,
  OrgUnitRefPicker,
  PositionRefPicker,
  UtcTimestampInput,
} from '@/modules/organization/workflows/organization-activity-pickers';

const NS = 'Villsource.FSH.Modules.Organization.Workflows.Activities.ChainOfCommand';

const renderPositionPicker = (props: WorkflowActivityLiteralControlProps): ReactNode => (
  <PositionRefPicker {...props} />
);

const renderOrgUnitPicker = (props: WorkflowActivityLiteralControlProps): ReactNode => (
  <OrgUnitRefPicker {...props} />
);

const renderDocumentTypePicker = (props: WorkflowActivityLiteralControlProps): ReactNode => (
  <DocumentTypeCodePicker {...props} />
);

const renderUtcInput = (props: WorkflowActivityLiteralControlProps): ReactNode => (
  <UtcTimestampInput {...props} />
);

const CHAIN_POSITION_FIELDS = [
  'refId',
  'code',
  'title',
  'orgUnitRefId',
  'orgUnitCode',
  'orgUnitName',
  'jobCode',
  'jobGradeCode',
  'jobGradeRankOrder',
  'jobLevelCategory',
  'approvalLimitAmount',
  'approvalLimitCurrency',
  'isPrimaryLeadership',
  'isActive',
];

const RESOLVED_DELEGATION_FIELDS = [
  'delegationRefId',
  'delegationTypeKey',
  'delegatorPosition',
  'delegatePosition',
  'documentTypeCodes',
  'effectiveFromUtc',
  'effectiveToUtc',
];

const EFFECTIVE_MANAGER_OUTPUTS: Record<string, WorkflowActivityOutputConfig> = {
  EffectiveApproverPosition: {
    fieldsSummary: CHAIN_POSITION_FIELDS,
    usageNote: 'Bind to a variable and pass to ChainOfCommandPositionFieldSelector to extract RefId, Code, or Title.',
  },
  NominalManagerPosition: {
    fieldsSummary: CHAIN_POSITION_FIELDS,
    usageNote: 'Original manager before delegation substitution; compare with EffectiveApproverPosition when auditing.',
  },
  ActiveDelegation: {
    fieldsSummary: RESOLVED_DELEGATION_FIELDS,
    usageNote: 'Populated only when IsDelegated is true; otherwise null.',
  },
  Result: {
    fieldsSummary: [
      'effectiveApproverPosition',
      'nominalManagerPosition',
      'isDelegated',
      'resolutionSource',
      'activeDelegation',
      'resolvedFromOrgUnitRefId',
    ],
  },
};

const OU_MANAGER_OUTPUTS: Record<string, WorkflowActivityOutputConfig> = {
  ManagerPosition: {
    fieldsSummary: CHAIN_POSITION_FIELDS,
    usageNote: 'Pass to ChainOfCommandPositionFieldSelector to read RefId, Title, or ApprovalLimitAmount.',
  },
  Result: {
    fieldsSummary: [
      'managerPosition',
      'resolvedOrgUnitRefId',
      'resolvedOrgUnitCode',
      'resolvedOrgUnitName',
      'resolvedOrgUnitDepth',
      'stepsCrawledUp',
    ],
  },
};

const POSITION_LIST_OUTPUTS: Record<string, WorkflowActivityOutputConfig> = {
  FirstPosition: {
    fieldsSummary: CHAIN_POSITION_FIELDS,
    usageNote: 'Convenient shortcut for the first item; null when Count is 0.',
  },
  Result: {
    fieldsSummary: CHAIN_POSITION_FIELDS,
    usageNote: 'Bind to a collection variable and iterate with ForEach or ParallelForEach.',
  },
};

function positionInput(hint: string, required = true): WorkflowActivityFieldConfig {
  return {
    required,
    hint,
    examples: ['POS-0001'],
    renderLiteralControl: renderPositionPicker,
  };
}

function orgUnitInput(hint: string): WorkflowActivityFieldConfig {
  return {
    required: true,
    hint,
    examples: ['OU-FIN-01'],
    renderLiteralControl: renderOrgUnitPicker,
  };
}

const DOCUMENT_TYPE_INPUT: WorkflowActivityFieldConfig = {
  hint: 'Optional document code to match SPECIFIC_DOCUMENTS delegations.',
  examples: ['PR', 'PO', 'LEAVE', 'EXPENSE'],
  renderLiteralControl: renderDocumentTypePicker,
};

const AS_OF_UTC_INPUT: WorkflowActivityFieldConfig = {
  hint: 'ISO 8601 UTC timestamp. Leave blank to evaluate against current server UTC time.',
  examples: ['2026-11-19T00:00:00Z'],
  renderLiteralControl: renderUtcInput,
};

const FALLBACK_OU_INPUT: WorkflowActivityFieldConfig = {
  hint: 'Enabled by default so workflows still find an OU head when direct reporting is vacant.',
};

export const ORGANIZATION_ACTIVITY_CONFIGS: WorkflowActivityConfig[] = [
  {
    typeName: `${NS}.ResolveEffectiveManager`,
    subGroup: 'Approval Resolution',
    summary:
      'Primary activity for resolving who should approve a request: walks the direct reporting line, optionally falls back to OU leadership, and substitutes any active delegate.',
    notes: [
      'Always check IsFound before routing to approval; if false, escalate to HR/admin.',
      'EffectiveApproverPosition already reflects active delegations (check IsDelegated for audit trails).',
    ],
    example: {
      title: 'Resolve PR approver for requester',
      description: 'Pass requester PositionRefId and DocumentTypeCode "PR" to get the effective approver.',
      sampleInputs: {
        PositionRefId: 'POS-REQ-01',
        DocumentTypeCode: 'PR',
        FallbackToOuManager: 'true',
        ClimbToFirstActive: 'true',
      },
      sampleOutput: 'IsFound = true, EffectiveApproverPosition.code = "MGR-FIN-01", IsDelegated = false',
    },
    previewInputKeys: ['PositionRefId', 'DocumentTypeCode', 'FallbackToOuManager'],
    inputs: {
      PositionRefId: positionInput('Starting requester or subordinate position ReferenceId.'),
      DocumentTypeCode: DOCUMENT_TYPE_INPUT,
      FallbackToOuManager: FALLBACK_OU_INPUT,
      ClimbToFirstActive: {
        hint: 'Skips inactive or out-of-window manager positions along the direct line.',
      },
      AsOfUtc: AS_OF_UTC_INPUT,
    },
    outputs: EFFECTIVE_MANAGER_OUTPUTS,
  },
  {
    typeName: `${NS}.ResolveManagerByApprovalLimit`,
    subGroup: 'Approval Resolution',
    summary:
      'Climbs the chain of command until it finds the first active manager whose financial approval limit covers RequiredAmount in the given Currency, with delegation support.',
    notes: [
      'RequiredAmount must be non-negative; Currency must match the 3-letter ISO code on Position approval limits.',
      'Substitutes an active delegate for the qualifying manager when DocumentTypeCode matches.',
    ],
    example: {
      title: 'Find approver for 150,000 THB purchase',
      description: 'Skips supervisors with a 50,000 THB limit and stops at the first manager with >= 150,000 THB.',
      sampleInputs: {
        PositionRefId: 'POS-BUYER-02',
        RequiredAmount: '150000',
        Currency: 'THB',
        DocumentTypeCode: 'PR',
      },
      sampleOutput: 'EffectiveApproverPosition = Director of Procurement (limit 500,000 THB)',
    },
    previewInputKeys: ['PositionRefId', 'RequiredAmount', 'Currency'],
    inputs: {
      PositionRefId: positionInput('Starting requester position ReferenceId.'),
      RequiredAmount: {
        required: true,
        hint: 'Non-negative decimal amount required on the manager position.',
        examples: ['50000', '150000.00'],
      },
      Currency: {
        required: true,
        hint: '3-letter ISO 4217 currency code matching the position approval limit.',
        examples: ['THB', 'USD', 'EUR'],
      },
      DocumentTypeCode: DOCUMENT_TYPE_INPUT,
      FallbackToOuManager: FALLBACK_OU_INPUT,
      AsOfUtc: AS_OF_UTC_INPUT,
    },
    outputs: EFFECTIVE_MANAGER_OUTPUTS,
  },
  {
    typeName: `${NS}.ResolveManagerByMinJobGrade`,
    subGroup: 'Approval Resolution',
    summary:
      'Finds the first active manager in the chain of command meeting a minimum JobGrade RankOrder and/or JobLevelCategory, with optional OU fallback and delegation substitution.',
    notes: [
      'Provide MinRankOrder, MinJobLevelCategory, or both. Higher RankOrder typically represents higher seniority.',
    ],
    example: {
      title: 'Escalate to Management level or above',
      description: 'Finds the first manager with JobLevelCategory = MANAGEMENT or higher.',
      sampleInputs: {
        PositionRefId: 'POS-STAFF-04',
        MinJobLevelCategory: 'MANAGEMENT',
        DocumentTypeCode: 'LEAVE',
      },
    },
    previewInputKeys: ['PositionRefId', 'MinJobLevelCategory', 'MinRankOrder'],
    inputs: {
      PositionRefId: positionInput('Starting position ReferenceId.'),
      MinRankOrder: {
        hint: 'Optional integer minimum JobGrade.RankOrder (e.g. 5).',
        examples: ['3', '5', '8'],
      },
      MinJobLevelCategory: {
        hint: 'Optional minimum level: OPERATIONAL < SUPERVISORY < MANAGEMENT < EXECUTIVE.',
      },
      DocumentTypeCode: DOCUMENT_TYPE_INPUT,
      FallbackToOuManager: FALLBACK_OU_INPUT,
      AsOfUtc: AS_OF_UTC_INPUT,
    },
    outputs: EFFECTIVE_MANAGER_OUTPUTS,
  },
  {
    typeName: `${NS}.ResolveApprovalChain`,
    subGroup: 'Approval Resolution',
    summary:
      'Builds the ordered multi-step upward approval chain from a starting position, evaluating active delegations at every step.',
    notes: [
      'Use ForEach on Result to execute sequential multi-tier approvals.',
      'FirstStep and FirstApproverPosition give direct access to step 1 without indexing.',
    ],
    example: {
      title: 'Multi-level approval loop',
      description: 'Resolve up to 5 approval tiers and iterate through each EffectiveManagerResolutionDto.',
      sampleInputs: {
        PositionRefId: 'POS-REQ-01',
        DocumentTypeCode: 'PR',
        MaxDepth: '5',
      },
    },
    previewInputKeys: ['PositionRefId', 'DocumentTypeCode', 'MaxDepth'],
    inputs: {
      PositionRefId: positionInput('Requester or target position ReferenceId.'),
      DocumentTypeCode: DOCUMENT_TYPE_INPUT,
      MaxDepth: {
        hint: 'Safety cap on upward steps (default 15).',
        examples: ['5', '10', '15'],
      },
      FallbackToOuManager: FALLBACK_OU_INPUT,
      AsOfUtc: AS_OF_UTC_INPUT,
    },
    outputs: {
      FirstStep: {
        fieldsSummary: [
          'effectiveApproverPosition',
          'nominalManagerPosition',
          'isDelegated',
          'resolutionSource',
          'activeDelegation',
        ],
      },
      FirstApproverPosition: {
        fieldsSummary: CHAIN_POSITION_FIELDS,
      },
      Result: {
        fieldsSummary: [
          'effectiveApproverPosition',
          'nominalManagerPosition',
          'isDelegated',
          'resolutionSource',
        ],
        usageNote: 'Ordered list from immediate approver up to the top of the chain.',
      },
    },
  },
  {
    typeName: `${NS}.ResolveDirectManager`,
    subGroup: 'Direct Reporting',
    summary:
      'Resolves only the solid-line (direct) reporting manager for a position without OU fallback or delegation substitution.',
    notes: [
      'Use ResolveEffectiveManager instead if you need delegation substitution or OU leadership fallback.',
    ],
    previewInputKeys: ['PositionRefId', 'ClimbToFirstActive'],
    inputs: {
      PositionRefId: positionInput('Subordinate position ReferenceId.'),
      ClimbToFirstActive: {
        hint: 'When true, skips inactive/expired manager positions until an active one is found.',
      },
      IncludeInactive: {
        hint: 'Returns the immediate manager even if inactive or outside its validity dates.',
      },
      AsOfUtc: AS_OF_UTC_INPUT,
    },
    outputs: {
      Result: {
        fieldsSummary: CHAIN_POSITION_FIELDS,
      },
    },
  },
  {
    typeName: `${NS}.ResolveDottedLineManager`,
    subGroup: 'Direct Reporting',
    summary:
      'Resolves the matrix / functional (dotted-line) manager position configured on a position.',
    notes: ['Returns IsFound = false if the position has no dotted-line manager assigned.'],
    previewInputKeys: ['PositionRefId', 'IncludeInactive'],
    inputs: {
      PositionRefId: positionInput('Position whose dotted-line manager should be resolved.'),
      IncludeInactive: {
        hint: 'Includes inactive or expired dotted-line manager positions.',
      },
      AsOfUtc: AS_OF_UTC_INPUT,
    },
    outputs: {
      Result: {
        fieldsSummary: CHAIN_POSITION_FIELDS,
      },
    },
  },
  {
    typeName: `${NS}.ResolveReportingChain`,
    subGroup: 'Direct Reporting',
    summary:
      'Walks upward along solid-line reporting relationships from a starting position up to the root position.',
    notes: ['Returns an ordered list of ChainOfCommandPositionDto from immediate manager to root.'],
    previewInputKeys: ['PositionRefId', 'MaxDepth'],
    inputs: {
      PositionRefId: positionInput('Starting position ReferenceId.'),
      MaxDepth: {
        hint: 'Maximum upward hops to traverse (default 15).',
        examples: ['10', '15'],
      },
      IncludeInactive: {
        hint: 'Includes inactive or expired positions in the returned chain.',
      },
      AsOfUtc: AS_OF_UTC_INPUT,
    },
    outputs: POSITION_LIST_OUTPUTS,
  },
  {
    typeName: `${NS}.GetDirectReports`,
    subGroup: 'Direct Reporting',
    summary: 'Retrieves all immediate subordinate positions reporting directly to a manager position.',
    previewInputKeys: ['ManagerPositionRefId', 'IncludeInactive'],
    inputs: {
      ManagerPositionRefId: positionInput('Manager position ReferenceId.'),
      IncludeInactive: {
        hint: 'Includes inactive direct report positions.',
      },
      AsOfUtc: AS_OF_UTC_INPUT,
    },
    outputs: POSITION_LIST_OUTPUTS,
  },
  {
    typeName: `${NS}.GetSubordinateSubtree`,
    subGroup: 'Direct Reporting',
    summary:
      'Retrieves the full downward subordinate position tree under a manager position up to MaxDepth levels.',
    notes: ['Useful for team-wide notifications, workload checks, or access scoping.'],
    previewInputKeys: ['ManagerPositionRefId', 'MaxDepth'],
    inputs: {
      ManagerPositionRefId: positionInput('Root manager position ReferenceId.'),
      MaxDepth: {
        hint: 'Maximum downward tree depth (default 10).',
        examples: ['3', '10'],
      },
      IncludeInactive: {
        hint: 'Includes inactive subordinate positions.',
      },
      AsOfUtc: AS_OF_UTC_INPUT,
    },
    outputs: POSITION_LIST_OUTPUTS,
  },
  {
    typeName: `${NS}.ResolveOuManagerFromOrgUnit`,
    subGroup: 'OU Leadership',
    summary:
      'Finds the Organization Unit manager starting from an OrgUnitRefId and climbing ancestor OUs if the starting unit has no active manager.',
    notes: [
      'Set StartFromParent = true to skip the starting OU and resolve the parent unit head instead.',
    ],
    previewInputKeys: ['OrgUnitRefId', 'StartFromParent'],
    inputs: {
      OrgUnitRefId: orgUnitInput('Starting Organization Unit ReferenceId.'),
      StartFromParent: {
        hint: 'Skips the starting OU manager and begins searching at its parent OU.',
      },
      IncludeInactiveOu: {
        hint: 'Considers manager positions on inactive OUs.',
      },
      AsOfUtc: AS_OF_UTC_INPUT,
    },
    outputs: OU_MANAGER_OUTPUTS,
  },
  {
    typeName: `${NS}.ResolveOuManagerFromPosition`,
    subGroup: 'OU Leadership',
    summary:
      'Finds the Organization Unit manager starting from a position’s own OU and climbing ancestor OUs.',
    notes: [
      'ExcludeSelf defaults to true so an OU head resolves to their parent OU head rather than themselves.',
    ],
    previewInputKeys: ['PositionRefId', 'ExcludeSelf'],
    inputs: {
      PositionRefId: positionInput('Starting position ReferenceId.'),
      ExcludeSelf: {
        hint: 'Skips any OU whose ManagerPosition matches PositionRefId.',
      },
      IncludeInactiveOu: {
        hint: 'Considers manager positions on inactive ancestor OUs.',
      },
      AsOfUtc: AS_OF_UTC_INPUT,
    },
    outputs: OU_MANAGER_OUTPUTS,
  },
  {
    typeName: `${NS}.ResolveOuLeadershipChain`,
    subGroup: 'OU Leadership',
    summary:
      'Resolves the upward Organization Unit hierarchy from a starting OU up to the root OU, including each unit’s assigned manager.',
    previewInputKeys: ['OrgUnitRefId', 'OnlyUnitsWithManager'],
    inputs: {
      OrgUnitRefId: orgUnitInput('Starting Organization Unit ReferenceId.'),
      OnlyUnitsWithManager: {
        hint: 'Filters out OUs that do not have an active manager position assigned.',
      },
      IncludeInactiveOu: {
        hint: 'Includes inactive ancestor OUs.',
      },
      AsOfUtc: AS_OF_UTC_INPUT,
    },
    outputs: {
      FirstStep: {
        fieldsSummary: ['orgUnitRefId', 'orgUnitCode', 'orgUnitName', 'depth', 'managerPosition'],
      },
      FirstManagerPosition: {
        fieldsSummary: CHAIN_POSITION_FIELDS,
      },
      Result: {
        fieldsSummary: ['orgUnitRefId', 'orgUnitCode', 'orgUnitName', 'depth', 'managerPosition'],
      },
    },
  },
  {
    typeName: `${NS}.ResolveEffectiveDelegates`,
    subGroup: 'Delegations',
    summary:
      'Lists all currently active delegate positions acting on behalf of a delegator (principal) position.',
    notes: [
      'Use DelegationTypeKey to filter by ACTING_FULL, APPROVAL_ONLY, or SPECIFIC_DOCUMENTS.',
    ],
    previewInputKeys: ['DelegatorPositionRefId', 'DocumentTypeCode', 'DelegationTypeKey'],
    inputs: {
      DelegatorPositionRefId: positionInput('Principal position that granted delegation.'),
      DocumentTypeCode: DOCUMENT_TYPE_INPUT,
      DelegationTypeKey: {
        hint: 'Optional delegation scope filter.',
      },
      AsOfUtc: AS_OF_UTC_INPUT,
    },
    outputs: {
      FirstDelegatePosition: { fieldsSummary: CHAIN_POSITION_FIELDS },
      FirstDelegation: { fieldsSummary: RESOLVED_DELEGATION_FIELDS },
      Result: { fieldsSummary: RESOLVED_DELEGATION_FIELDS },
    },
  },
  {
    typeName: `${NS}.ResolveActiveDelegators`,
    subGroup: 'Delegations',
    summary:
      'Lists all active delegator (principal) positions whose authority is currently held by a given delegate position.',
    notes: [
      'Useful when checking whether an acting user has authority to approve on someone else’s behalf.',
    ],
    previewInputKeys: ['DelegatePositionRefId', 'DocumentTypeCode', 'DelegationTypeKey'],
    inputs: {
      DelegatePositionRefId: positionInput('Acting / substitute position ReferenceId.'),
      DocumentTypeCode: DOCUMENT_TYPE_INPUT,
      DelegationTypeKey: {
        hint: 'Optional delegation scope filter.',
      },
      AsOfUtc: AS_OF_UTC_INPUT,
    },
    outputs: {
      FirstDelegatorPosition: { fieldsSummary: CHAIN_POSITION_FIELDS },
      FirstDelegation: { fieldsSummary: RESOLVED_DELEGATION_FIELDS },
      Result: { fieldsSummary: RESOLVED_DELEGATION_FIELDS },
    },
  },
  {
    typeName: `${NS}.IsInChainOfCommand`,
    subGroup: 'Authorization Check',
    summary:
      'Checks whether SupervisorPositionRefId holds supervisory authority over SubordinatePositionRefId and branches via True / False ports.',
    notes: [
      'By default checks direct reporting, ancestor OU leadership, and active delegations.',
      'Connect the True and False outbound ports in Flowchart mode, or bind Result to a Boolean variable.',
    ],
    example: {
      title: 'Gate sensitive HR action',
      description: 'Verify the actor position supervises the target employee position before proceeding.',
      sampleInputs: {
        SupervisorPositionRefId: 'POS-MGR-01',
        SubordinatePositionRefId: 'POS-EMP-09',
        IncludeDottedLine: 'false',
        IncludeOuHierarchy: 'true',
        IncludeActiveDelegations: 'true',
      },
      sampleOutput: 'Routes through True port if authorized, otherwise False port.',
    },
    previewInputKeys: ['SupervisorPositionRefId', 'SubordinatePositionRefId'],
    inputs: {
      SupervisorPositionRefId: positionInput('Candidate supervisor / manager position ReferenceId.'),
      SubordinatePositionRefId: positionInput('Target subordinate position ReferenceId.'),
      IncludeDottedLine: {
        hint: 'Also grants true if Supervisor is the immediate dotted-line manager.',
      },
      IncludeOuHierarchy: {
        hint: 'Also grants true if Supervisor manages any ancestor OU of the subordinate.',
      },
      IncludeActiveDelegations: {
        hint: 'Also grants true if Supervisor holds an active delegation for a manager in the chain.',
      },
      AsOfUtc: AS_OF_UTC_INPUT,
    },
    ports: {
      True: 'Executed when the supervisor holds authority over the subordinate.',
      False: 'Executed when no supervisory relationship or active delegation exists.',
    },
  },
  {
    typeName: `${NS}.ChainOfCommandPositionFieldSelector`,
    subGroup: 'Utilities',
    summary:
      'Unpacks a ChainOfCommandPositionDto object (or JSON string) into individual typed outputs such as RefId, Code, Title, JobGradeRankOrder, and ApprovalLimitAmount.',
    notes: [
      'Bind Position to a Variable holding EffectiveApproverPosition, ManagerPosition, or FirstPosition.',
      'Bind only the output fields your downstream workflow steps need.',
    ],
    example: {
      title: 'Extract approver RefId & Approval Limit',
      description: 'Pass EffectiveApproverPosition from ResolveEffectiveManager and bind RefId & Title.',
      sampleInputs: {
        Position: 'Variable: effectiveApprover',
      },
      sampleOutput: 'RefId = "POS-MGR-01", Code = "FIN-MGR", ApprovalLimitAmount = 250000',
    },
    previewInputKeys: ['Position'],
    inputs: {
      Position: {
        required: true,
        hint: 'Bind a Variable or Expression containing a ChainOfCommandPositionDto (or JSON).',
      },
    },
    outputs: {
      Result: {
        fieldsSummary: CHAIN_POSITION_FIELDS,
      },
    },
  },
];
