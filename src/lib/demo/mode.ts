import { getDemoModeEnv } from "@/lib/env";

export type DemoScenarioId =
  | "happy_path"
  | "clarification_case"
  | "permission_blocked"
  | "partial_success_case";

export function isDemoModeEnabled() {
  return getDemoModeEnv().enabled;
}

export function isWorkflowDebugEnabled() {
  return getDemoModeEnv().debugWorkflow;
}

export function getProviderTimeoutMs() {
  return getDemoModeEnv().providerTimeoutMs;
}
