"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export type BengkelTheme = "sage" | "dusk";

interface ThemeContextValue {
  theme: BengkelTheme;
  setTheme: (next: BengkelTheme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "sage",
  setTheme: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<BengkelTheme>("sage");

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "dusk" || current === "sage") {
      setThemeState(current);
      return;
    }
    try {
      const saved = localStorage.getItem("bf-theme");
      if (saved === "dusk" || saved === "sage") {
        setThemeState(saved);
        document.documentElement.setAttribute("data-theme", saved);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, []);

  function setTheme(next: BengkelTheme) {
    setThemeState(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("bf-theme", next);
    } catch {
      // Ignore storage errors
    }
  }

  function toggleTheme() {
    setTheme(theme === "sage" ? "dusk" : "sage");
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeToggle({ compact: _compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dusk";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={isDark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
      title={isDark ? "Mode Terang" : "Mode Gelap"}
      className="ui-btn-soft inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] shrink-0"
    >
      {isDark ? (
        <Sun className="w-4 h-4 shrink-0" strokeWidth={1.85} aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4 shrink-0" strokeWidth={1.85} aria-hidden="true" />
      )}
    </button>
  );
}
