"use client";

import { useSyncExternalStore } from "react";
import {
  THEME_CHOICES,
  THEME_STORAGE_KEY,
  applyTheme,
  isThemeChoice,
  type ThemeChoice,
} from "@/lib/theme";

const CHANGE_EVENT = "lab-theme-change";
const LABELS: Record<ThemeChoice, string> = { system: "System", light: "Light", dark: "Dark" };

function readChoice(): ThemeChoice {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeChoice(saved) ? saved : "system";
  } catch {
    return "system";
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function choose(choice: ThemeChoice) {
  try {
    if (choice === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, choice);
  } catch {
    // Storage unavailable: the choice still applies for this page view.
  }
  applyTheme(choice);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function ThemeToggle() {
  const current = useSyncExternalStore(subscribe, readChoice, () => "system" as const);
  return (
    <div role="group" aria-label="Colour theme" className="flex rounded-full bg-on-head/10 p-0.5">
      {THEME_CHOICES.map((choice) => (
        <button
          key={choice}
          type="button"
          aria-pressed={current === choice}
          onClick={() => choose(choice)}
          className={`min-h-11 min-w-11 rounded-full px-2.5 text-[13px] split:px-3 split:text-sm focus-visible:outline-on-head ${
            current === choice ? "bg-on-head text-head font-semibold" : "text-on-head"
          }`}
        >
          {LABELS[choice]}
        </button>
      ))}
    </div>
  );
}
