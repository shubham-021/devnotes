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
    | "thunderstorm"
    | "christmas";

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
    santaEnabled: boolean;
    setSantaEnabled: (enabled: boolean) => void;
    bellsEnabled: boolean;
    setBellsEnabled: (enabled: boolean) => void;
    snowFallingEnabled: boolean;
    setSnowFallingEnabled: (enabled: boolean) => void;
    snowHeight: number;
    setSnowHeight: (height: number) => void;
    snowSpread: number;
    setSnowSpread: (spread: number) => void;
    santaPreviewNonce: number;
    triggerSantaPreview: () => void;
    isMobile: boolean;
    isLoaded: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const AMBIENCE_STORAGE_KEY = "devnotes-ambience";
const LEGACY_THEME_STORAGE_KEY = "devnotes-theme";
const EFFECTS_STORAGE_KEY = "devnotes-ambient-effects";
const SANTA_STORAGE_KEY = "devnotes-christmas-santa";
const BELLS_STORAGE_KEY = "devnotes-christmas-bells";
const SNOW_FALLING_STORAGE_KEY = "devnotes-christmas-snow-falling";
const LEGACY_SNOW_COLLECTION_KEY = "devnotes-christmas-snow-collection";
const SNOW_HEIGHT_STORAGE_KEY = "devnotes-christmas-snow-height";
const SNOW_SPREAD_STORAGE_KEY = "devnotes-christmas-snow-spread";

export const DEFAULT_SNOW_HEIGHT = 54;
export const MAX_SNOW_HEIGHT = 90;
export const DEFAULT_SNOW_SPREAD = 100;

function clampInt(val: number, min: number, max: number) {
    return Math.round(Math.max(min, Math.min(max, val)));
}

const VALID_MODES = new Set<AmbienceMode>([
    "dark",
    "light",
    "system",
    "rainy",
    "sunny",
    "thunderstorm",
    "christmas",
]);

function resolvePolarity(mode: ResolvedAmbience): Theme {
    return mode === "light" || mode === "sunny" || mode === "rainy"
        ? "light"
        : "dark";
}

function clampForMobile(mode: ResolvedAmbience): "light" | "dark" {
    return resolvePolarity(mode);
}

function persistStorage(key: string, value: string) {
    try {
        localStorage.setItem(key, value);
    } catch {
        // Ignore storage restrictions
    }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [ambience, setAmbienceState] = useState<AmbienceMode>("system");
    const [systemDark, setSystemDark] = useState(true);
    const [ambientEffects, setAmbientEffectsState] = useState(true);
    const [santaEnabled, setSantaEnabledState] = useState(true);
    const [bellsEnabled, setBellsEnabledState] = useState(true);
    const [snowFallingEnabled, setSnowFallingEnabledState] = useState(true);
    const [snowHeight, setSnowHeightState] = useState(DEFAULT_SNOW_HEIGHT);
    const [snowSpread, setSnowSpreadState] = useState(DEFAULT_SNOW_SPREAD);
    const [santaPreviewNonce, setSantaPreviewNonce] = useState(0);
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

            if (localStorage.getItem(EFFECTS_STORAGE_KEY) === "false") {
                setAmbientEffectsState(false);
            }
            if (localStorage.getItem(SANTA_STORAGE_KEY) === "false") {
                setSantaEnabledState(false);
            }
            if (localStorage.getItem(BELLS_STORAGE_KEY) === "false") {
                setBellsEnabledState(false);
            }
            if (localStorage.getItem(SNOW_FALLING_STORAGE_KEY) === "false") {
                setSnowFallingEnabledState(false);
            }
            const savedHeight = localStorage.getItem(SNOW_HEIGHT_STORAGE_KEY);
            if (savedHeight !== null) {
                const parsed = Number(savedHeight);
                if (Number.isFinite(parsed)) {
                    setSnowHeightState(clampInt(parsed, 0, MAX_SNOW_HEIGHT));
                }
            } else if (localStorage.getItem(LEGACY_SNOW_COLLECTION_KEY) === "false") {
                setSnowHeightState(0);
            }
            const savedSpread = localStorage.getItem(SNOW_SPREAD_STORAGE_KEY);
            if (savedSpread !== null) {
                const parsed = Number(savedSpread);
                if (Number.isFinite(parsed)) {
                    setSnowSpreadState(clampInt(parsed, 0, 100));
                }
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
        persistStorage(AMBIENCE_STORAGE_KEY, mode);
    }, []);

    const setAmbientEffects = useCallback((enabled: boolean) => {
        setAmbientEffectsState(enabled);
        persistStorage(EFFECTS_STORAGE_KEY, String(enabled));
    }, []);

    const setSantaEnabled = useCallback((enabled: boolean) => {
        setSantaEnabledState(enabled);
        persistStorage(SANTA_STORAGE_KEY, String(enabled));
    }, []);

    const setBellsEnabled = useCallback((enabled: boolean) => {
        setBellsEnabledState(enabled);
        persistStorage(BELLS_STORAGE_KEY, String(enabled));
    }, []);

    const setSnowFallingEnabled = useCallback((enabled: boolean) => {
        setSnowFallingEnabledState(enabled);
        persistStorage(SNOW_FALLING_STORAGE_KEY, String(enabled));
    }, []);

    const setSnowHeight = useCallback((height: number) => {
        const clamped = clampInt(height, 0, MAX_SNOW_HEIGHT);
        setSnowHeightState(clamped);
        persistStorage(SNOW_HEIGHT_STORAGE_KEY, String(clamped));
    }, []);

    const setSnowSpread = useCallback((spread: number) => {
        const clamped = clampInt(spread, 0, 100);
        setSnowSpreadState(clamped);
        persistStorage(SNOW_SPREAD_STORAGE_KEY, String(clamped));
    }, []);

    const triggerSantaPreview = useCallback(() => {
        setSantaPreviewNonce((n) => n + 1);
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
                santaEnabled,
                setSantaEnabled,
                bellsEnabled,
                setBellsEnabled,
                snowFallingEnabled,
                setSnowFallingEnabled,
                snowHeight,
                setSnowHeight,
                snowSpread,
                setSnowSpread,
                santaPreviewNonce,
                triggerSantaPreview,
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
