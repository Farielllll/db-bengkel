"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";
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
    const apply = () => {
      document.documentElement.setAttribute("data-theme", next);
      flushSync(() => setThemeState(next));
      try {
        localStorage.setItem("bf-theme", next);
      } catch {
        // Ignore storage errors
      }
    };

    if (typeof window === "undefined") {
      apply();
      return;
    }

    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReduced) {
      apply();
      return;
    }

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };

    if (typeof doc.startViewTransition === "function") {
      const root = document.documentElement;
      root.classList.add("theme-vt");
      try {
        const transition = doc.startViewTransition(() => {
          apply();
        });
        transition.finished.finally(() => {
          root.classList.remove("theme-vt");
        });
      } catch {
        root.classList.remove("theme-vt");
        apply();
      }
      return;
    }

    // Fallback untuk browser tanpa View Transitions API
    const root = document.documentElement;
    root.classList.add("theme-fading");
    apply();
    window.setTimeout(() => {
      root.classList.remove("theme-fading");
    }, 300);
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
