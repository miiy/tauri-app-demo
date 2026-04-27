import "react-i18next";
import type enCommon from "@/locales/en/common.json";
import type enSidebar from "@/locales/en/sidebar.json";
import type enFileAnalysis from "@/locales/en/fileAnalysis.json";
import type enSettings from "@/locales/en/settings.json";

declare module "react-i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    resources: {
      common: typeof enCommon;
      sidebar: typeof enSidebar;
      fileAnalysis: typeof enFileAnalysis;
      settings: typeof enSettings;
    };
  }
}
