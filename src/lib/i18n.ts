import i18n from "i18next"
import LanguageDetector from "i18next-browser-languagedetector"
import { initReactI18next } from "react-i18next"
import { isSupportedLanguage, languages } from "@/lib/languages"
import chatExtraEn from "@/locales/chat-extra-en.json"
import chatExtraTh from "@/locales/chat-extra-th.json"
import filesExtraEn from "@/locales/files-extra-en.json"
import filesExtraTh from "@/locales/files-extra-th.json"
import profileEn from "@/locales/profile-en.json"
import profileTh from "@/locales/profile-th.json"
import en from "@/locales/en.json"
import adminOrgEn from "@/locales/admin-org-en.json"
import adminOrgTh from "@/locales/admin-org-th.json"
import peopleEn from "@/locales/people-en.json"
import peopleTh from "@/locales/people-th.json"
import workflowsApprovalsEn from "@/locales/workflows-approvals-en.json"
import workflowsApprovalsTh from "@/locales/workflows-approvals-th.json"
import chatFilesEn from "@/locales/chat-files-en.json"
import chatFilesTh from "@/locales/chat-files-th.json"
import th from "@/locales/th.json"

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
  if (typeof document !== "undefined") document.documentElement.lang = language
}

updateDocumentLanguage(i18n.resolvedLanguage ?? "en")
i18n.on("languageChanged", updateDocumentLanguage)
if (typeof window !== "undefined")
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey || event.key === null) {
      void i18n.changeLanguage(isSupportedLanguage(event.newValue) ? event.newValue : "en")
    }
  })

export default i18n
