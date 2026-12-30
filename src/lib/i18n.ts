import i18n from "i18next"
import LanguageDetector from "i18next-browser-languagedetector"
import { initReactI18next } from "react-i18next"
import { isSupportedLanguage, languages } from "@/lib/languages"
import adminExtraEn from "@/locales/admin-extra-en.json"
import adminExtraTh from "@/locales/admin-extra-th.json"
import adminOrgEn from "@/locales/admin-org-en.json"
import adminOrgTh from "@/locales/admin-org-th.json"
import chatExtraEn from "@/locales/chat-extra-en.json"
import chatExtraTh from "@/locales/chat-extra-th.json"
import chatFilesEn from "@/locales/chat-files-en.json"
import chatFilesTh from "@/locales/chat-files-th.json"
import coreExtraEn from "@/locales/core-extra-en.json"
import coreExtraTh from "@/locales/core-extra-th.json"
import en from "@/locales/en.json"
import filesExtraEn from "@/locales/files-extra-en.json"
import filesExtraTh from "@/locales/files-extra-th.json"
import masterToastEn from "@/locales/master-toast-en.json"
import masterToastTh from "@/locales/master-toast-th.json"
import orgExtraEn from "@/locales/org-extra-en.json"
import orgExtraTh from "@/locales/org-extra-th.json"
import orgToastEn from "@/locales/org-toast-en.json"
import orgToastTh from "@/locales/org-toast-th.json"
import peopleEn from "@/locales/people-en.json"
import peopleExtraEn from "@/locales/people-extra-en.json"
import peopleExtraTh from "@/locales/people-extra-th.json"
import peopleTh from "@/locales/people-th.json"
import profileEn from "@/locales/profile-en.json"
import profileTh from "@/locales/profile-th.json"
import th from "@/locales/th.json"
import workflowsApprovalsEn from "@/locales/workflows-approvals-en.json"
import workflowsApprovalsTh from "@/locales/workflows-approvals-th.json"
import workflowsExtraEn from "@/locales/workflows-extra-en.json"
import workflowsExtraTh from "@/locales/workflows-extra-th.json"

const storageKey = "buzmag-language"

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: {
        translation: {
          ...en,
          ...chatFilesEn,
          ...adminOrgEn,
          ...peopleEn,
          ...workflowsApprovalsEn,
          ...profileEn,
          ...chatExtraEn,
          ...filesExtraEn,
          ...masterToastEn,
          ...orgToastEn,
          ...coreExtraEn,
          ...adminExtraEn,
          ...orgExtraEn,
          ...peopleExtraEn,
          ...workflowsExtraEn,
        },
      },
      th: {
        translation: {
          ...th,
          ...chatFilesTh,
          ...adminOrgTh,
          ...peopleTh,
          ...workflowsApprovalsTh,
          ...profileTh,
          ...chatExtraTh,
          ...filesExtraTh,
          ...masterToastTh,
          ...orgToastTh,
          ...coreExtraTh,
          ...adminExtraTh,
          ...orgExtraTh,
          ...peopleExtraTh,
          ...workflowsExtraTh,
        },
      },
    },
    fallbackLng: "en",
    supportedLngs: languages.map(({ code }) => code),
    detection: {
      order: ["localStorage"],
      caches: ["localStorage"],
      lookupLocalStorage: storageKey,
    },
    interpolation: { escapeValue: false },
  })

function updateDocumentLanguage(language: string) {
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.lang = language
  }
}

updateDocumentLanguage(i18n.resolvedLanguage ?? "en")
i18n.on("languageChanged", updateDocumentLanguage)
if (typeof window !== "undefined" && typeof window.addEventListener === "function")
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey || event.key === null) {
      void i18n.changeLanguage(isSupportedLanguage(event.newValue) ? event.newValue : "en")
    }
  })

export default i18n
