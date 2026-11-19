import type { ReactNode } from 'react';
import { ORGANIZATION_ACTIVITY_CONFIGS } from '@/modules/organization/workflows/organization-activity-configs';

export interface WorkflowActivityLiteralControlProps {
  value: string;
  disabled?: boolean;
  placeholder?: string;
  onChange: (nextValue: string) => void;
}

export interface WorkflowActivityFieldConfig {
  /** Optional display label override for the input field */
  label?: string;
  /** Concise usage hint or format guidance shown below the field */
  hint?: string;
  /** Example values to help the user configure the input */
  examples?: string[];
  /** Highlights that this input is normally required for execution */
  required?: boolean;
  /** Custom literal-mode control (e.g. domain entity picker) */
  renderLiteralControl?: (props: WorkflowActivityLiteralControlProps) => ReactNode;
}

export interface WorkflowActivityOutputConfig {
  /** Key properties exposed on complex DTO outputs (e.g. ChainOfCommandPositionDto) */
  fieldsSummary?: string[];
  /** Practical guidance for binding or reading this output */
  usageNote?: string;
}

export interface WorkflowActivityExample {
  title: string;
  description: string;
  sampleInputs?: Record<string, string>;
  sampleOutput?: string;
}

export interface WorkflowActivityConfig {
  /** Full Elsa activity typeName */
  typeName: string;
  /** Optional sub-group label within the category (e.g. "Chain of Command") */
  subGroup?: string;
  /** Concise architectural summary of when and how to use this activity */
  summary?: string;
  /** Important behavioral notes or fallback rules */
  notes?: string[];
  /** Concrete example scenario to inform the workflow author */
  example?: WorkflowActivityExample;
  /** Per-input configuration keyed by InputDescriptor.name */
  inputs?: Record<string, WorkflowActivityFieldConfig>;
  /** Per-output configuration keyed by OutputDescriptor.name */
  outputs?: Record<string, WorkflowActivityOutputConfig>;
  /** Per-port descriptions keyed by Port.name */
  ports?: Record<string, string>;
  /** Input names to prioritize in compact canvas node previews */
  previewInputKeys?: string[];
}

const ACTIVITY_CONFIG_REGISTRY = new Map<string, WorkflowActivityConfig>();

export function registerWorkflowActivityConfigs(configs: readonly WorkflowActivityConfig[]): void {
  for (const config of configs) {
    ACTIVITY_CONFIG_REGISTRY.set(config.typeName, config);
  }
}

export function getWorkflowActivityConfig(
  typeName?: string | null,
): WorkflowActivityConfig | undefined {
  if (!typeName) return undefined;
  return ACTIVITY_CONFIG_REGISTRY.get(typeName);
}

export function getAllWorkflowActivityConfigs(): WorkflowActivityConfig[] {
  return [...ACTIVITY_CONFIG_REGISTRY.values()];
}

// Register module-contributed activity configurations.
registerWorkflowActivityConfigs(ORGANIZATION_ACTIVITY_CONFIGS);
