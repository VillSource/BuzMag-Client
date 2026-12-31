import type { ShellBootstrapData } from "@/adapters/types"
import i18n from "@/lib/i18n"

export function localizeShellBootstrap(
  data: ShellBootstrapData,
  language: string
): ShellBootstrapData {
  const t = i18n.getFixedT(language)
  const translate = (key: string, fallback: string) => t(key, { defaultValue: fallback })
  return {
    ...data,
    modules: data.modules.map((module) => ({
      ...module,
      name: translate(`navigation.modules.${module.id}`, module.name),
      sections: module.sections.map((section) => ({
        ...section,
        label: translate(`navigation.sections.${section.id}`, section.label),
        items: section.items.map((item) => ({
          ...item,
          label: translate(
            module.id === "approvals" && item.id === "inbox"
              ? "navigation.items.approvalInbox"
              : `navigation.items.${item.id}`,
            item.label
          ),
          description: item.description
            ? translate(`navigation.itemDescriptions.${item.id}`, item.description)
            : undefined,
        })),
      })),
    })),
    quickActions: (data.quickActions ?? []).map((action) =>
      Object.assign({}, action, {
        label: translate(`navigation.actions.${action.id}`, action.label),
      })
    ),
  }
}
