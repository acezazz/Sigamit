"use client";

import { useEffect, useSyncExternalStore } from "react";
import { WorkspaceIcon, type WorkspaceIconName } from "./workspace-icon";

export type ThemeMode = "system" | "dark" | "light";

const OPTIONS: readonly { value: ThemeMode; label: string; icon: WorkspaceIconName }[] = [
  { value: "system", label: "System", icon: "monitor" },
  { value: "dark", label: "Dark", icon: "moon" },
  { value: "light", label: "Light", icon: "sun" },
];

function subscribeTheme(onStoreChange: () => void) {
  const handleEvent = () => onStoreChange();
  window.addEventListener("storage", handleEvent);
  window.addEventListener("sigamit-theme-change", handleEvent);
  return () => {
    window.removeEventListener("storage", handleEvent);
    window.removeEventListener("sigamit-theme-change", handleEvent);
  };
}

function getThemeSnapshot(): ThemeMode {
  try {
    const saved = localStorage.getItem("sigamit-theme");
    if (saved === "light" || saved === "dark" || saved === "system") {
      return saved;
    }
  } catch {
    // Ignore storage access errors.
  }
  return "dark";
}

function getServerThemeSnapshot(): ThemeMode {
  return "dark";
}

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  function applyTheme(next: ThemeMode) {
    try {
      localStorage.setItem("sigamit-theme", next);
    } catch {
      // Ignore storage write errors.
    }
    window.dispatchEvent(new Event("sigamit-theme-change"));
  }

  return (
    <div className="segmented" role="group" aria-label="Color theme">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className="segmented-btn"
          aria-pressed={theme === option.value}
          onClick={() => applyTheme(option.value)}
        >
          <WorkspaceIcon name={option.icon} size={14} />
          {!compact || theme === option.value ? (
            <span>{option.label}</span>
          ) : (
            <span className="sr-only">{option.label}</span>
          )}
        </button>
      ))}
    </div>
  );
}
