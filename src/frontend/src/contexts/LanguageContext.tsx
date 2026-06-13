/**
 * Language context for multi-language support.
 * Provides language state and translation access throughout the app.
 */

"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { Locale, Translations } from "../lib/i18n";
import { getDefaultLocale, getTranslations } from "../lib/i18n";

/** Language context type. */
type LanguageContextType = {
  readonly locale: Locale;
  readonly setLocale: (locale: Locale) => void;
  readonly t: Translations;
};

/** Language context with default values. */
const LanguageContext = createContext<LanguageContextType>({
  locale: "en",
  setLocale: () => {},
  t: getTranslations("en"),
});

/** Storage key for persisting language preference. */
const LOCALE_STORAGE_KEY = "runway-agent-locale-v2";

/** Props for LanguageProvider. */
type LanguageProviderProps = {
  readonly children: React.ReactNode;
};

export function LanguageProvider({ children }: LanguageProviderProps) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize locale from storage or the English default.
  useEffect(() => {
    const storedLocale = localStorage.getItem(
      LOCALE_STORAGE_KEY
    ) as Locale | null;
    const defaultLocale = storedLocale ?? getDefaultLocale();
    setLocaleState(defaultLocale);
    setIsInitialized(true);
  }, []);

  // Persist locale to storage when changed.
  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    localStorage.setItem(LOCALE_STORAGE_KEY, newLocale);
  }, []);

  // Memoize translations to avoid unnecessary re-renders.
  const t = useMemo(() => getTranslations(locale), [locale]);

  // Don't render until initialized to avoid hydration mismatch.
  if (!isInitialized) {
    return null;
  }

  return (
    <LanguageContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

/** Hook to access language context. */
export function useLanguage(): LanguageContextType {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}

/** Hook to access translations. */
export function useTranslations(): Translations {
  const { t } = useLanguage();
  return t;
}
