"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export interface FontOption {
    name: string;
    value: string;
    category: "sans-serif" | "serif" | "monospace";
    cssFamily: string;
}

export const fontOptions: FontOption[] = [
    // Monospace
    { name: "DM Mono", value: "dm-mono", category: "monospace", cssFamily: "'DM Mono', monospace" },
    { name: "Geist Mono", value: "geist-mono", category: "monospace", cssFamily: "'Geist Mono', monospace" },
    { name: "Google Sans Code", value: "google-sans-code", category: "monospace", cssFamily: "'Google Sans Code', monospace" },
    { name: "JetBrains Mono", value: "jetbrains-mono", category: "monospace", cssFamily: "'JetBrains Mono', monospace" },
    { name: "IBM Plex Mono", value: "ibm-plex-mono", category: "monospace", cssFamily: "'IBM Plex Mono', monospace" },
    { name: "Fira Code", value: "fira-code", category: "monospace", cssFamily: "'Fira Code', monospace" },

    // Sans-Serif
    { name: "Inter", value: "inter", category: "sans-serif", cssFamily: "'Inter', sans-serif" },
    { name: "Geist", value: "geist", category: "sans-serif", cssFamily: "'Geist', sans-serif" },
    { name: "Plus Jakarta Sans", value: "plus-jakarta-sans", category: "sans-serif", cssFamily: "'Plus Jakarta Sans', sans-serif" },
    { name: "Instrument Sans", value: "instrument-sans", category: "sans-serif", cssFamily: "'Instrument Sans', sans-serif" },
    { name: "Hanken Grotesk", value: "hanken-grotesk", category: "sans-serif", cssFamily: "'Hanken Grotesk', sans-serif" },
    { name: "Atkinson Hyperlegible Next", value: "atkinson-hyperlegible-next", category: "sans-serif", cssFamily: "'Atkinson Hyperlegible Next', sans-serif" },

    // Serif
    { name: "Newsreader", value: "newsreader", category: "serif", cssFamily: "'Newsreader', serif" },
    { name: "Literata", value: "literata", category: "serif", cssFamily: "'Literata', serif" },
    { name: "Source Serif 4", value: "source-serif-4", category: "serif", cssFamily: "'Source Serif 4', serif" },
];

interface FontContextType {
    selectedFont: FontOption;
    setSelectedFont: (font: FontOption) => void;
    isLoaded: boolean;
}

const FontContext = createContext<FontContextType | undefined>(undefined);

const STORAGE_KEY = "devnotes-font-preference";
const FONT_LINK_ID = "devnotes-google-fonts";

function getGoogleFontUrl(fonts: FontOption[]): string {
    const families = fonts
        .filter((f) => f.value !== "dm-mono") // DM Mono is already loaded via next/font
        .map((f) => f.name.replace(/ /g, "+") + ":wght@400;500;600;700")
        .join("&family=");
    return `https://fonts.googleapis.com/css2?family=${families}&display=swap`;
}

export function FontProvider({ children }: { children: ReactNode }) {
    const [selectedFont, setSelectedFontState] = useState<FontOption>(fontOptions[0]);
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        if (document.getElementById(FONT_LINK_ID)) return;

        const link = document.createElement("link");
        link.id = FONT_LINK_ID;
        link.href = getGoogleFontUrl(fontOptions);
        link.rel = "stylesheet";
        document.head.appendChild(link);
    }, []);

    useEffect(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const font = fontOptions.find((f) => f.value === saved);
                if (font) {
                    setSelectedFontState(font);
                }
            }
        } catch {
            // Ignore storage restrictions
        }
        setIsLoaded(true);
    }, []);

    useEffect(() => {
        if (isLoaded) {
            document.documentElement.style.setProperty("--font-body", selectedFont.cssFamily);
            document.body.style.fontFamily = selectedFont.cssFamily;
        }
    }, [selectedFont, isLoaded]);

    const setSelectedFont = (font: FontOption) => {
        setSelectedFontState(font);
        try {
            localStorage.setItem(STORAGE_KEY, font.value);
        } catch {
            // Ignore storage restrictions
        }
    };

    return (
        <FontContext.Provider value={{ selectedFont, setSelectedFont, isLoaded }}>
            {children}
        </FontContext.Provider>
    );
}

export function useFont() {
    const context = useContext(FontContext);
    if (context === undefined) {
        throw new Error("useFont must be used within a FontProvider");
    }
    return context;
}
