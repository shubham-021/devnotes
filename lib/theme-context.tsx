"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

export type AmbienceMode =
    | "dark"
    | "light"
    | "system"
    | "rainy"
    | "sunny"
    | "thunderstorm";

export type ResolvedAmbience = Exclude<AmbienceMode, "system">;
export type Theme = "light" | "dark";

interface ThemeContextType {
    ambience: AmbienceMode;
    resolvedAmbience: ResolvedAmbience;
    theme: Theme;
    setAmbience: (mode: AmbienceMode) => void;
    toggleTheme: () => void;
    ambientEffects: boolean;
    setAmbientEffects: (enabled: boolean) => void;
    isMobile: boolean;
    isLoaded: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const AMBIENCE_STORAGE_KEY = "devnotes-ambience";
const LEGACY_THEME_STORAGE_KEY = "devnotes-theme";
const EFFECTS_STORAGE_KEY = "devnotes-ambient-effects";

const VALID_MODES = new Set<AmbienceMode>([
    "dark",
    "light",
    "system",
    "rainy",
    "sunny",
    "thunderstorm",
]);

function resolvePolarity(mode: ResolvedAmbience): Theme {
    return mode === "light" || mode === "sunny" || mode === "rainy"
        ? "light"
        : "dark";
}

function clampForMobile(mode: ResolvedAmbience): "light" | "dark" {
    return resolvePolarity(mode);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [ambience, setAmbienceState] = useState<AmbienceMode>("system");
    const [systemDark, setSystemDark] = useState(true);
    const [ambientEffects, setAmbientEffectsState] = useState(true);
    const [isMobile, setIsMobile] = useState(false);
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        const darkMedia = window.matchMedia("(prefers-color-scheme: dark)");
        const mobileMedia = window.matchMedia("(max-width: 767px)");

        setSystemDark(darkMedia.matches);
        setIsMobile(mobileMedia.matches);

        const handleDarkChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
        const handleMobileChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);

        darkMedia.addEventListener("change", handleDarkChange);
        mobileMedia.addEventListener("change", handleMobileChange);

        try {
            const savedAmbience = localStorage.getItem(
                AMBIENCE_STORAGE_KEY
            ) as AmbienceMode | null;
            if (savedAmbience && VALID_MODES.has(savedAmbience)) {
                setAmbienceState(savedAmbience);
            } else {
                const legacyTheme = localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
                if (legacyTheme === "light" || legacyTheme === "dark") {
                    setAmbienceState(legacyTheme);
                } else {
                    setAmbienceState("system");
                }
            }

            const savedEffects = localStorage.getItem(EFFECTS_STORAGE_KEY);
            if (savedEffects === "false") {
                setAmbientEffectsState(false);
            }
        } catch {
            // Ignore storage restrictions
        }

        setIsLoaded(true);
        return () => {
            darkMedia.removeEventListener("change", handleDarkChange);
            mobileMedia.removeEventListener("change", handleMobileChange);
        };
    }, []);

    const baseResolved: ResolvedAmbience =
        ambience === "system" ? (systemDark ? "dark" : "light") : ambience;
    const resolvedAmbience: ResolvedAmbience = isMobile
        ? clampForMobile(baseResolved)
        : baseResolved;
    const theme: Theme = resolvePolarity(resolvedAmbience);

    useEffect(() => {
        if (!isLoaded) return;
        const root = document.documentElement;
        root.setAttribute("data-ambience", resolvedAmbience);
        root.setAttribute("data-theme", theme);
        root.classList.remove("light", "dark");
        root.classList.add(theme);
    }, [resolvedAmbience, theme, isLoaded]);

    const setAmbience = useCallback((mode: AmbienceMode) => {
        setAmbienceState(mode);
        try {
            localStorage.setItem(AMBIENCE_STORAGE_KEY, mode);
        } catch {
            // Ignore storage restrictions
        }
    }, []);

    const setAmbientEffects = useCallback((enabled: boolean) => {
        setAmbientEffectsState(enabled);
        try {
            localStorage.setItem(EFFECTS_STORAGE_KEY, String(enabled));
        } catch {
            // Ignore storage restrictions
        }
    }, []);

    const toggleTheme = useCallback(() => {
        setAmbience(theme === "dark" ? "light" : "dark");
    }, [theme, setAmbience]);

    return (
        <ThemeContext.Provider
            value={{
                ambience,
                resolvedAmbience,
                theme,
                setAmbience,
                toggleTheme,
                ambientEffects,
                setAmbientEffects,
                isMobile,
                isLoaded,
            }}
        >
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error("useTheme must be used within a ThemeProvider");
    }
    return context;
}
