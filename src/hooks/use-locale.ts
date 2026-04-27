import { useTranslation } from "react-i18next";

const SUPPORTED_LANGUAGES = ["zh-CN", "en"] as const;
type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export function useLocale() {
  const { i18n, t } = useTranslation();

  const setLanguage = (language: SupportedLanguage) => {
    i18n.changeLanguage(language);
  };

  return {
    language: i18n.language as SupportedLanguage,
    setLanguage,
    t,
    supportedLanguages: SUPPORTED_LANGUAGES,
  };
}
