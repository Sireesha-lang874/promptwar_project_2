"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { DICTIONARIES, type LocaleDictionary } from "@/lib/i18n/dictionaries";
import type { AccessibilityPreferences, SupportedLocale } from "@/types/database";

interface AppPreferencesContextValue {
  locale: SupportedLocale;
  setLocale: (locale: SupportedLocale) => void;
  t: LocaleDictionary;
  accessibility: AccessibilityPreferences;
  setHighContrast: (enabled: boolean) => void;
  setTextScale: (scale: 1 | 1.125 | 1.25) => void;
  setReducedMotion: (enabled: boolean) => void;
  demoSimulationEnabled: boolean;
  setDemoSimulationEnabled: (enabled: boolean) => void;
}

const DEFAULT_PREFS: AccessibilityPreferences = {
  highContrast: false,
  textScale: 1,
  reducedMotion: false,
};

const AppPreferencesContext = createContext<AppPreferencesContextValue | null>(
  null
);

export function AppPreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = useState<SupportedLocale>("en");
  const [accessibility, setAccessibility] =
    useState<AccessibilityPreferences>(DEFAULT_PREFS);
  const [demoSimulationEnabled, setDemoSimulationState] = useState(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      try {
        const savedLocale = localStorage.getItem(
          "resqflow_locale"
        ) as SupportedLocale | null;
        if (
          savedLocale &&
          (savedLocale === "en" || savedLocale === "te" || savedLocale === "hi")
        ) {
          setLocaleState(savedLocale);
        }
        const savedA11y = localStorage.getItem("resqflow_a11y");
        if (savedA11y) {
          setAccessibility({ ...DEFAULT_PREFS, ...JSON.parse(savedA11y) });
        }
        const savedDemo = localStorage.getItem("resqflow_demo_mode");
        if (savedDemo === "true") {
          setDemoSimulationState(true);
        }
      } catch {
        // Ignore storage restrictions
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.style.setProperty("--font-scale", String(accessibility.textScale));
    if (accessibility.highContrast) {
      root.setAttribute("data-contrast", "high");
    } else {
      root.removeAttribute("data-contrast");
    }
    if (accessibility.reducedMotion) {
      root.setAttribute("data-reduced-motion", "true");
    } else {
      root.removeAttribute("data-reduced-motion");
    }
    try {
      localStorage.setItem("resqflow_locale", locale);
      localStorage.setItem("resqflow_a11y", JSON.stringify(accessibility));
    } catch {
      // Ignore
    }
  }, [locale, accessibility]);

  const setLocale = (next: SupportedLocale) => setLocaleState(next);

  const setHighContrast = (highContrast: boolean) =>
    setAccessibility((prev) => ({ ...prev, highContrast }));

  const setTextScale = (textScale: 1 | 1.125 | 1.25) =>
    setAccessibility((prev) => ({ ...prev, textScale }));

  const setReducedMotion = (reducedMotion: boolean) =>
    setAccessibility((prev) => ({ ...prev, reducedMotion }));

  const setDemoSimulationEnabled = (enabled: boolean) => {
    setDemoSimulationState(enabled);
    try {
      localStorage.setItem("resqflow_demo_mode", String(enabled));
    } catch {
      // Ignore
    }
  };

  return (
    <AppPreferencesContext.Provider
      value={{
        locale,
        setLocale,
        t: DICTIONARIES[locale],
        accessibility,
        setHighContrast,
        setTextScale,
        setReducedMotion,
        demoSimulationEnabled,
        setDemoSimulationEnabled,
      }}
    >
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences() {
  const ctx = useContext(AppPreferencesContext);
  if (!ctx) {
    throw new Error(
      "useAppPreferences must be used within AppPreferencesProvider"
    );
  }
  return ctx;
}
