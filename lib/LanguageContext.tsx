"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { dict, type Language, type TranslationDict } from "./i18n";

const KEY = "ky-farms-language";

type LanguageContextType = {
  language: Language;
  setLanguage: (l: Language) => void;
  t: TranslationDict;
};

const LanguageContext = createContext<LanguageContextType>({
  language: "en",
  setLanguage: () => {},
  t: dict.en,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window === "undefined") return "en";
    return (localStorage.getItem(KEY) as Language) ?? "en";
  });

  useEffect(() => {
    // Keep html[lang] in sync for accessibility + CSS :lang() selectors
    document.documentElement.lang = language;
    document.documentElement.classList.toggle("am", language === "am");
  }, [language]);

  function setLanguage(l: Language) {
    localStorage.setItem(KEY, l);
    setLanguageState(l);
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: dict[language] as unknown as TranslationDict }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
