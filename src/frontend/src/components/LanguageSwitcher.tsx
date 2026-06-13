/**
 * Language Switcher component.
 * Allows users to switch between supported languages.
 */

"use client";

import { Globe, ChevronDown } from "lucide-react";
import { useState } from "react";

import type { Locale } from "../lib/i18n";
import { LANGUAGES } from "../lib/i18n";
import { useLanguage } from "../contexts/LanguageContext";

export function LanguageSwitcher() {
  const { locale, setLocale } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const currentLanguage = LANGUAGES.find((lang) => lang.code === locale);

  return (
    <div className="relative">
      <button
        className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium shadow-sm transition-colors hover:border-gray-300 hover:bg-gray-50"
        onClick={() => setIsOpen(!isOpen)}
        type="button"
      >
        <Globe className="h-4 w-4 text-gray-500" />
        <span className="text-gray-700">
          {currentLanguage?.flag} {currentLanguage?.nativeLabel}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-gray-500 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-lg border border-gray-200 bg-white p-1.5 shadow-lg">
          {LANGUAGES.map((language) => (
            <button
              key={language.code}
              className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${
                language.code === locale
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
              onClick={() => {
                setLocale(language.code);
                setIsOpen(false);
              }}
              type="button"
            >
              <span className="text-lg">{language.flag}</span>
              <div className="flex-1">
                <p className="font-medium">{language.nativeLabel}</p>
                <p className="text-xs text-gray-500">{language.label}</p>
              </div>
              {language.code === locale && (
                <span className="h-2 w-2 rounded-full bg-blue-600" />
              )}
            </button>
          ))}
        </div>
      )}

      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
