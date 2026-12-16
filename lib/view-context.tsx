"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

export type ReadingWidth = "standard" | "wide" | "extra-wide";
export type FontSizeOption = 13 | 14 | 15 | 16 | 17;
export type LineHeightOption = "compact" | "default" | "relaxed";

export interface ViewSettings {
    readingWidth: ReadingWidth;
    fontSize: FontSizeOption;
    lineHeight: LineHeightOption;
}

export const DEFAULT_VIEW_SETTINGS: ViewSettings = {
    readingWidth: "standard",
    fontSize: 15,
    lineHeight: "default",
};

const WIDTH_CSS: Record<ReadingWidth, string> = {
    standard: "48rem",
    wide: "60rem",
    "extra-wide": "75rem",
};

const LINE_HEIGHT_CSS: Record<LineHeightOption, string> = {
    compact: "1.6",
    default: "1.75",
    relaxed: "1.9",
};

const STORAGE_KEY = "devnotes-view-settings";

interface ViewContextValue extends ViewSettings {
    setReadingWidth: (width: ReadingWidth) => void;
    setFontSize: (size: FontSizeOption) => void;
    setLineHeight: (lh: LineHeightOption) => void;
    resetViewSettings: () => void;
    isLoaded: boolean;
}

const ViewContext = createContext<ViewContextValue | undefined>(undefined);

function applyCssVars(settings: ViewSettings) {
    const root = document.documentElement;
    root.style.setProperty("--content-max-width", WIDTH_CSS[settings.readingWidth]);
    root.style.setProperty("--doc-font-size", `${settings.fontSize}px`);
    root.style.setProperty("--doc-line-height", LINE_HEIGHT_CSS[settings.lineHeight]);
}

export function ViewProvider({ children }: { children: ReactNode }) {
    const [settings, setSettings] = useState<ViewSettings>(DEFAULT_VIEW_SETTINGS);
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw) as Partial<ViewSettings>;
                setSettings({
                    readingWidth:
                        parsed.readingWidth && parsed.readingWidth in WIDTH_CSS
                            ? parsed.readingWidth
                            : DEFAULT_VIEW_SETTINGS.readingWidth,
                    fontSize:
                        parsed.fontSize && [13, 14, 15, 16, 17].includes(parsed.fontSize)
                            ? parsed.fontSize
                            : DEFAULT_VIEW_SETTINGS.fontSize,
                    lineHeight:
                        parsed.lineHeight && parsed.lineHeight in LINE_HEIGHT_CSS
                            ? parsed.lineHeight
                            : DEFAULT_VIEW_SETTINGS.lineHeight,
                });
            }
        } catch {
            // Ignore malformed storage
        }
        setIsLoaded(true);
    }, []);

    useEffect(() => {
        if (!isLoaded) return;
        applyCssVars(settings);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        } catch {
            // Ignore storage restrictions
        }
    }, [settings, isLoaded]);

    const setReadingWidth = useCallback((readingWidth: ReadingWidth) => {
        setSettings((prev) => ({ ...prev, readingWidth }));
    }, []);

    const setFontSize = useCallback((fontSize: FontSizeOption) => {
        setSettings((prev) => ({ ...prev, fontSize }));
    }, []);

    const setLineHeight = useCallback((lineHeight: LineHeightOption) => {
        setSettings((prev) => ({ ...prev, lineHeight }));
    }, []);

    const resetViewSettings = useCallback(() => {
        setSettings(DEFAULT_VIEW_SETTINGS);
    }, []);

    return (
        <ViewContext.Provider
            value={{
                ...settings,
                setReadingWidth,
                setFontSize,
                setLineHeight,
                resetViewSettings,
                isLoaded,
            }}
        >
            {children}
        </ViewContext.Provider>
    );
}

export function useView() {
    const context = useContext(ViewContext);
    if (!context) {
        throw new Error("useView must be used within a ViewProvider");
    }
    return context;
}
