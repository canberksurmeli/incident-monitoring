import { createContext, type ReactNode, useCallback, useEffect, useMemo, useState } from "react";

type Theme = "dark" | "light";
const STORAGE_KEY = "incident.theme";

interface ThemeContextValue {
  readonly theme: Theme;
  toggle(): void;
}

export const ThemeContext = createContext<ThemeContextValue>({ theme: "dark", toggle: () => {} });

function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle("light", theme === "light");
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem(STORAGE_KEY) as Theme | null) ?? "dark",
  );

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const toggle = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), []);

  const value = useMemo(() => ({ theme, toggle }), [theme, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
