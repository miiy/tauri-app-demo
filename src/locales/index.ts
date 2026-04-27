import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import enCommon from "./en/common.json";
import enSidebar from "./en/sidebar.json";
import enFileAnalysis from "./en/fileAnalysis.json";
import enSettings from "./en/settings.json";
import zhCNCommon from "./zh-CN/common.json";
import zhCNSidebar from "./zh-CN/sidebar.json";
import zhCNFileAnalysis from "./zh-CN/fileAnalysis.json";
import zhCNSettings from "./zh-CN/settings.json";

const resources = {
  en: {
    common: enCommon,
    sidebar: enSidebar,
    fileAnalysis: enFileAnalysis,
    settings: enSettings,
  },
  "zh-CN": {
    common: zhCNCommon,
    sidebar: zhCNSidebar,
    fileAnalysis: zhCNFileAnalysis,
    settings: zhCNSettings,
  },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "zh-CN",
    ns: ["common", "sidebar", "fileAnalysis", "settings"],
    defaultNS: "common",
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
      lookupLocalStorage: "i18nextLng",
    },
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
