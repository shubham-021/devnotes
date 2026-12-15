"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

const STORAGE_KEY = "devnotes-modules-expanded";

export type NavDirection = -1 | 0 | 1;

interface NavContextValue {
    isModulesExpanded: boolean;
    toggleModulesExpanded: () => void;
    setModulesExpanded: (expanded: boolean) => void;
    isLoaded: boolean;
    direction: NavDirection;
    setDirection: (dir: NavDirection) => void;
}

const NavContext = createContext<NavContextValue | undefined>(undefined);

export function NavProvider({ children }: { children: ReactNode }) {
    const [isModulesExpanded, setIsModulesExpanded] = useState(true);
    const [isLoaded, setIsLoaded] = useState(false);
    const [direction, setDirection] = useState<NavDirection>(0);

    useEffect(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved === "false") {
                setIsModulesExpanded(false);
            } else if (saved === "true") {
                setIsModulesExpanded(true);
            }
        } catch {
            // Ignore storage access errors in restricted contexts
        }

        const raf = requestAnimationFrame(() => {
            document.documentElement.classList.remove("preload-modules-collapsed");
            setIsLoaded(true);
        });
        return () => cancelAnimationFrame(raf);
    }, []);

    useEffect(() => {
        if (!isLoaded) return;
        document.documentElement.setAttribute(
            "data-modules-expanded",
            isModulesExpanded ? "true" : "false"
        );
    }, [isModulesExpanded, isLoaded]);

    const setModulesExpanded = useCallback((expanded: boolean) => {
        setIsModulesExpanded(expanded);
        try {
            localStorage.setItem(STORAGE_KEY, String(expanded));
        } catch {
            // Ignore storage access errors
        }
    }, []);

    const toggleModulesExpanded = useCallback(() => {
        setIsModulesExpanded((prev) => {
            const next = !prev;
            try {
                localStorage.setItem(STORAGE_KEY, String(next));
            } catch {
                // Ignore storage access errors
            }
            return next;
        });
    }, []);

    return (
        <NavContext.Provider
            value={{
                isModulesExpanded,
                toggleModulesExpanded,
                setModulesExpanded,
                isLoaded,
                direction,
                setDirection,
            }}
        >
            {children}
        </NavContext.Provider>
    );
}

export function useNav() {
    const context = useContext(NavContext);
    if (!context) {
        throw new Error("useNav must be used within a NavProvider");
    }
    return context;
}
