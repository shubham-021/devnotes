"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import {
    SlidersHorizontal,
    X,
    Moon,
    Sun,
    Monitor,
    CloudRain,
    SunDim,
    CloudLightning,
    Snowflake,
    Eye,
    Search,
    Check,
    RotateCcw,
} from "lucide-react";
import {
    useTheme,
    DEFAULT_SNOW_HEIGHT,
    DEFAULT_SNOW_SPREAD,
    MAX_SNOW_HEIGHT,
    type AmbienceMode,
} from "@/lib/theme-context";
import { unlockChristmasAudio } from "@/lib/christmas-audio";
import { useFont, fontOptions } from "@/lib/font-context";
import {
    useView,
    type ReadingWidth,
    type FontSizeOption,
    type LineHeightOption,
} from "@/lib/view-context";
import { cn } from "@/lib/utils";

const SPRING = { type: "spring", stiffness: 420, damping: 34 } as const;

const AMBIENCE_OPTIONS: {
    value: AmbienceMode;
    label: string;
    swatch: string;
    icon: typeof Moon;
    mobile: boolean;
}[] = [
    { value: "dark", label: "Dark", swatch: "#09090b", icon: Moon, mobile: true },
    { value: "light", label: "Light", swatch: "#f8f8f6", icon: Sun, mobile: true },
    {
        value: "system",
        label: "System",
        swatch: "linear-gradient(135deg, #09090b 50%, #f8f8f6 50%)",
        icon: Monitor,
        mobile: true,
    },
    { value: "rainy", label: "Rainy", swatch: "#dce7f2", icon: CloudRain, mobile: false },
    { value: "sunny", label: "Sunny", swatch: "#f7ebd0", icon: SunDim, mobile: false },
    {
        value: "thunderstorm",
        label: "Storm",
        swatch: "#060a16",
        icon: CloudLightning,
        mobile: false,
    },
    {
        value: "christmas",
        label: "Christmas",
        swatch: "linear-gradient(135deg, #ef4444 50%, #3b82f6 50%)",
        icon: Snowflake,
        mobile: false,
    },
];

const WIDTH_OPTIONS: { value: ReadingWidth; label: string; hint: string }[] = [
    { value: "narrow", label: "Narrow", hint: "640" },
    { value: "standard", label: "Standard", hint: "768" },
    { value: "wide", label: "Wide", hint: "920" },
];

const SIZE_OPTIONS: FontSizeOption[] = [13, 14, 15, 16, 17];

const LINE_HEIGHT_OPTIONS: { value: LineHeightOption; label: string }[] = [
    { value: "compact", label: "Compact" },
    { value: "default", label: "Default" },
    { value: "relaxed", label: "Relaxed" },
];

function ToggleSwitch({
    label,
    checked,
    onToggle,
    className,
}: {
    label: string;
    checked: boolean;
    onToggle: () => void;
    className?: string;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={onToggle}
            className={cn(
                "inline-flex items-center gap-2 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer",
                className
            )}
        >
            <span className="truncate">{label}</span>
            <span
                className={cn(
                    "w-7 h-4 rounded-full p-0.5 transition-colors flex items-center shrink-0",
                    checked
                        ? "bg-[var(--text-primary)] justify-end"
                        : "bg-[var(--surface-active)] justify-start"
                )}
            >
                <motion.span
                    layout
                    transition={SPRING}
                    className={cn(
                        "w-3 h-3 rounded-full",
                        checked ? "bg-[var(--bg-surface)]" : "bg-[var(--text-muted)]"
                    )}
                />
            </span>
        </button>
    );
}

const WIDTH_PX: Record<ReadingWidth, number> = {
    narrow: 640,
    standard: 768,
    wide: 920,
};

function SliderControl({
    id,
    label,
    value,
    min,
    max,
    step = 1,
    displayValue,
    markerPercent,
    actionLabel,
    onAction,
    isActionActive = false,
    muted = false,
    onChange,
}: {
    id: string;
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    displayValue: string;
    markerPercent?: number | null;
    actionLabel?: string;
    onAction?: () => void;
    isActionActive?: boolean;
    muted?: boolean;
    onChange: (value: number) => void;
}) {
    const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;

    return (
        <div className={cn("space-y-1.5 transition-opacity", muted && "opacity-50")}>
            <div className="flex items-center justify-between gap-2 min-w-0">
                <label
                    htmlFor={id}
                    className="text-[11px] text-[var(--text-muted)] truncate"
                >
                    {label}
                </label>
                <div className="flex items-center gap-1.5 shrink-0">
                    {actionLabel && onAction && (
                        <button
                            type="button"
                            onClick={onAction}
                            className={cn(
                                "px-1.5 py-0.5 rounded border text-[9.5px] font-mono transition-colors cursor-pointer",
                                isActionActive
                                    ? "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                                    : "border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                            )}
                        >
                            {actionLabel}
                        </button>
                    )}
                    <span className="font-mono text-[10.5px] tabular-nums text-[var(--text-secondary)]">
                        {displayValue}
                    </span>
                </div>
            </div>
            <div className="relative flex items-center h-4">
                {markerPercent != null && markerPercent > 0 && markerPercent < 100 && (
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[1.5px] h-2.5 rounded-full bg-[var(--text-muted)]/60 z-0"
                        style={{
                            left: `calc(${markerPercent}% + ${(50 - markerPercent) * 0.12}px)`,
                        }}
                    />
                )}
                <input
                    id={id}
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={value}
                    onChange={(e) => onChange(Number(e.target.value))}
                    className="settings-range relative z-10 w-full cursor-pointer"
                    style={{ "--range-pct": `${pct}%` } as CSSProperties}
                />
            </div>
        </div>
    );
}

export function SettingsButton() {
    const [isOpen, setIsOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [fontSearch, setFontSearch] = useState("");
    const [viewportWidth, setViewportWidth] = useState(0);
    const searchRef = useRef<HTMLInputElement>(null);

    const {
        ambience,
        theme,
        setAmbience,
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
        triggerSantaPreview,
        isMobile,
    } = useTheme();
    const { selectedFont, setSelectedFont } = useFont();
    const {
        readingWidth,
        setReadingWidth,
        fontSize,
        setFontSize,
        lineHeight,
        setLineHeight,
        resetViewSettings,
    } = useView();

    useEffect(() => {
        setMounted(true);
        const updateWidth = () => setViewportWidth(window.innerWidth);
        updateWidth();
        window.addEventListener("resize", updateWidth);
        return () => window.removeEventListener("resize", updateWidth);
    }, []);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === ",") {
                e.preventDefault();
                setIsOpen((prev) => !prev);
            } else if (e.key === "Escape" && isOpen) {
                setIsOpen(false);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) {
            setFontSearch("");
        }
    }, [isOpen]);

    const filteredFonts = fontOptions.filter(
        (font) =>
            font.name.toLowerCase().includes(fontSearch.toLowerCase()) ||
            font.category.toLowerCase().includes(fontSearch.toLowerCase())
    );

    const visibleModes = isMobile
        ? AMBIENCE_OPTIONS.filter((opt) => opt.mobile)
        : AMBIENCE_OPTIONS;

    const activeModeValue: AmbienceMode = isMobile
        ? ambience === "system"
            ? "system"
            : theme
        : ambience;

    const contentWidthPx = WIDTH_PX[readingWidth];
    const contentSkirtPct =
        viewportWidth > contentWidthPx + 24
            ? Math.max(
                  1,
                  Math.min(
                      99,
                      Math.round(((viewportWidth - contentWidthPx) / viewportWidth) * 100)
                  )
              )
            : null;

    const handleReset = () => {
        if (!isMobile) {
            resetViewSettings();
            setAmbientEffects(true);
            setSantaEnabled(true);
            setBellsEnabled(true);
            setSnowFallingEnabled(true);
            setSnowHeight(DEFAULT_SNOW_HEIGHT);
            setSnowSpread(DEFAULT_SNOW_SPREAD);
        }
        setAmbience("system");
        setSelectedFont(fontOptions[0]);
        setFontSearch("");
    };

    const modal = (
        <AnimatePresence>
            {isOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Settings"
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                >
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        onClick={() => setIsOpen(false)}
                        className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 8 }}
                        transition={SPRING}
                        className="relative w-[min(560px,calc(100vw-24px))] max-h-[min(720px,88vh)] flex flex-col rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl overflow-hidden"
                    >
                        {/* Header */}
                        <div className="px-5 py-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between">
                            <div>
                                <h2 className="text-[13.5px] font-semibold tracking-tight text-[var(--text-primary)]">
                                    {isMobile ? "Settings" : "View & Ambience"}
                                </h2>
                                <p className="text-[11px] text-[var(--text-muted)]">
                                    Changes preview live
                                </p>
                            </div>
                            <motion.button
                                type="button"
                                whileTap={{ scale: 0.92 }}
                                onClick={() => setIsOpen(false)}
                                aria-label="Close settings"
                                className="h-7 w-7 inline-flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </motion.button>
                        </div>

                        {/* Body */}
                        <LayoutGroup id="settings-modal-group">
                            <div className="overflow-y-auto overscroll-contain px-5 py-4 space-y-5">
                                {/* Mode / Ambience */}
                                <section className="space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-[10.5px] uppercase tracking-widest text-[var(--text-muted)]">
                                            {isMobile ? "Mode" : "Ambience"}
                                        </span>
                                        {!isMobile && (
                                            <ToggleSwitch
                                                label="Visual mood"
                                                checked={ambientEffects}
                                                onToggle={() =>
                                                    setAmbientEffects(!ambientEffects)
                                                }
                                            />
                                        )}
                                    </div>

                                    <div className="grid grid-cols-3 gap-1.5">
                                        {visibleModes.map((opt) => {
                                            const Icon = opt.icon;
                                            const isSelected = activeModeValue === opt.value;
                                            return (
                                                <motion.button
                                                    key={opt.value}
                                                    type="button"
                                                    whileTap={{ scale: 0.97 }}
                                                    onClick={() => {
                                                        if (opt.value === "christmas") {
                                                            unlockChristmasAudio();
                                                        }
                                                        setAmbience(opt.value);
                                                    }}
                                                    className={cn(
                                                        "relative flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer",
                                                        isSelected
                                                            ? "border-[var(--border-strong)] text-[var(--text-primary)]"
                                                            : "border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
                                                    )}
                                                >
                                                    {isSelected && (
                                                        <motion.span
                                                            layoutId="settings-ambience-bg"
                                                            transition={SPRING}
                                                            className="absolute inset-0 rounded-lg bg-[var(--surface-active)] -z-10"
                                                        />
                                                    )}
                                                    <span
                                                        aria-hidden="true"
                                                        className="w-3 h-3 rounded-full border border-[var(--border-strong)] shrink-0"
                                                        style={{ background: opt.swatch }}
                                                    />
                                                    <span className="text-[12px] font-medium truncate">
                                                        {opt.label}
                                                    </span>
                                                    <Icon className="w-3 h-3 ml-auto opacity-60 shrink-0" />
                                                </motion.button>
                                            );
                                        })}
                                    </div>

                                    {!isMobile && ambience === "christmas" && (
                                        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-3 space-y-3">
                                            <div className="grid grid-cols-3 gap-x-4 gap-y-2">
                                                <ToggleSwitch
                                                    label="Santa sleigh"
                                                    checked={santaEnabled}
                                                    onToggle={() =>
                                                        setSantaEnabled(!santaEnabled)
                                                    }
                                                    className="w-full justify-between"
                                                />
                                                <ToggleSwitch
                                                    label="Jingle bells"
                                                    checked={bellsEnabled}
                                                    onToggle={() => {
                                                        const next = !bellsEnabled;
                                                        if (next) unlockChristmasAudio();
                                                        setBellsEnabled(next);
                                                    }}
                                                    className="w-full justify-between"
                                                />
                                                <ToggleSwitch
                                                    label="Falling snow"
                                                    checked={snowFallingEnabled}
                                                    onToggle={() =>
                                                        setSnowFallingEnabled(
                                                            !snowFallingEnabled
                                                        )
                                                    }
                                                    className="w-full justify-between"
                                                />
                                            </div>

                                            <div className="pt-2.5 border-t border-[var(--border-hairline)] grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3">
                                                <SliderControl
                                                    id="christmas-snow-height"
                                                    label="Snow height"
                                                    value={snowHeight}
                                                    min={0}
                                                    max={MAX_SNOW_HEIGHT}
                                                    step={3}
                                                    displayValue={
                                                        snowHeight === 0
                                                            ? "Off"
                                                            : `${snowHeight}px`
                                                    }
                                                    onChange={setSnowHeight}
                                                />
                                                <SliderControl
                                                    id="christmas-snow-spread"
                                                    label="Snow spread"
                                                    value={snowSpread}
                                                    min={0}
                                                    max={100}
                                                    step={1}
                                                    displayValue={
                                                        snowSpread === 0
                                                            ? "Off"
                                                            : snowSpread === 100
                                                              ? "Full"
                                                              : `${snowSpread}%`
                                                    }
                                                    markerPercent={contentSkirtPct}
                                                    actionLabel={
                                                        contentSkirtPct !== null
                                                            ? "Content edge"
                                                            : undefined
                                                    }
                                                    isActionActive={
                                                        contentSkirtPct !== null &&
                                                        snowSpread === contentSkirtPct
                                                    }
                                                    onAction={
                                                        contentSkirtPct !== null
                                                            ? () =>
                                                                  setSnowSpread(
                                                                      contentSkirtPct
                                                                  )
                                                            : undefined
                                                    }
                                                    muted={snowHeight === 0}
                                                    onChange={setSnowSpread}
                                                />
                                            </div>

                                            <div className="pt-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
                                                <span className="text-[11px] text-[var(--text-muted)]">
                                                    Watch Santa pass and chime live
                                                </span>
                                                <button
                                                    type="button"
                                                    disabled={!ambientEffects}
                                                    onClick={() => {
                                                        unlockChristmasAudio();
                                                        triggerSantaPreview();
                                                    }}
                                                    className={cn(
                                                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors shrink-0",
                                                        ambientEffects
                                                            ? "border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                                                            : "border-[var(--border-hairline)] text-[var(--text-muted)] opacity-50 cursor-not-allowed"
                                                    )}
                                                >
                                                    <Eye className="w-3.5 h-3.5" />
                                                    <span>Preview sleigh</span>
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </section>

                                {/* Desktop-only Width & Font Manipulators */}
                                {!isMobile && (
                                    <>
                                        <hr className="border-0 border-t border-[var(--border-hairline)]" />

                                        <section className="space-y-2">
                                            <span className="block font-mono text-[10.5px] uppercase tracking-widest text-[var(--text-muted)]">
                                                Body Width
                                            </span>
                                            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
                                                {WIDTH_OPTIONS.map((opt) => {
                                                    const isSelected =
                                                        readingWidth === opt.value;
                                                    return (
                                                        <button
                                                            key={opt.value}
                                                            type="button"
                                                            onClick={() =>
                                                                setReadingWidth(opt.value)
                                                            }
                                                            className={cn(
                                                                "relative py-1.5 px-2 rounded-md text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5",
                                                                isSelected
                                                                    ? "text-[var(--text-primary)] font-medium"
                                                                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                                            )}
                                                        >
                                                            {isSelected && (
                                                                <motion.span
                                                                    layoutId="settings-width-bg"
                                                                    transition={SPRING}
                                                                    className="absolute inset-0 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-hairline)] shadow-xs"
                                                                />
                                                            )}
                                                            <span className="relative">
                                                                {opt.label}
                                                            </span>
                                                            <span className="relative font-mono text-[10px] opacity-55">
                                                                {opt.hint}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </section>

                                        <div className="grid grid-cols-2 gap-4">
                                            <section className="space-y-2">
                                                <span className="block font-mono text-[10.5px] uppercase tracking-widest text-[var(--text-muted)]">
                                                    Font Size
                                                </span>
                                                <div className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
                                                    {SIZE_OPTIONS.map((size) => {
                                                        const isSelected = fontSize === size;
                                                        return (
                                                            <button
                                                                key={size}
                                                                type="button"
                                                                onClick={() => setFontSize(size)}
                                                                className={cn(
                                                                    "relative py-1.5 rounded-md font-mono text-[11.5px] transition-colors cursor-pointer",
                                                                    isSelected
                                                                        ? "text-[var(--text-primary)] font-medium"
                                                                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                                                )}
                                                            >
                                                                {isSelected && (
                                                                    <motion.span
                                                                        layoutId="settings-size-bg"
                                                                        transition={SPRING}
                                                                        className="absolute inset-0 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-hairline)] shadow-xs"
                                                                    />
                                                                )}
                                                                <span className="relative">
                                                                    {size}
                                                                </span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </section>

                                            <section className="space-y-2">
                                                <span className="block font-mono text-[10.5px] uppercase tracking-widest text-[var(--text-muted)]">
                                                    Line Spacing
                                                </span>
                                                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
                                                    {LINE_HEIGHT_OPTIONS.map((opt) => {
                                                        const isSelected =
                                                            lineHeight === opt.value;
                                                        return (
                                                            <button
                                                                key={opt.value}
                                                                type="button"
                                                                onClick={() =>
                                                                    setLineHeight(opt.value)
                                                                }
                                                                className={cn(
                                                                    "relative py-1.5 rounded-md text-[11.5px] transition-colors cursor-pointer",
                                                                    isSelected
                                                                        ? "text-[var(--text-primary)] font-medium"
                                                                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                                                )}
                                                            >
                                                                {isSelected && (
                                                                    <motion.span
                                                                        layoutId="settings-lh-bg"
                                                                        transition={SPRING}
                                                                        className="absolute inset-0 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-hairline)] shadow-xs"
                                                                    />
                                                                )}
                                                                <span className="relative">
                                                                    {opt.label}
                                                                </span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </section>
                                        </div>
                                    </>
                                )}

                                <hr className="border-0 border-t border-[var(--border-hairline)]" />

                                {/* Font Family */}
                                <section className="space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-[10.5px] uppercase tracking-widest text-[var(--text-muted)]">
                                            Font
                                        </span>
                                        <span className="text-[11px] text-[var(--text-muted)]">
                                            {selectedFont.name}
                                        </span>
                                    </div>

                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)]" />
                                        <input
                                            ref={searchRef}
                                            type="text"
                                            value={fontSearch}
                                            onChange={(e) => setFontSearch(e.target.value)}
                                            placeholder="Filter fonts..."
                                            className="w-full text-xs rounded-lg pl-8 pr-7 py-2 border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)] transition-colors"
                                        />
                                        {fontSearch && (
                                            <button
                                                type="button"
                                                onClick={() => setFontSearch("")}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>

                                    <div className="max-h-44 overflow-y-auto overscroll-contain rounded-lg border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
                                        {filteredFonts.length === 0 ? (
                                            <div className="py-5 text-center text-xs text-[var(--text-muted)]">
                                                No fonts match &ldquo;{fontSearch}&rdquo;
                                            </div>
                                        ) : (
                                            filteredFonts.map((font) => {
                                                const isSelected =
                                                    selectedFont.value === font.value;
                                                return (
                                                    <button
                                                        key={font.value}
                                                        type="button"
                                                        onClick={() => setSelectedFont(font)}
                                                        className={cn(
                                                            "w-full flex items-center justify-between px-3 py-2 text-left transition-colors cursor-pointer",
                                                            isSelected
                                                                ? "bg-[var(--surface-active)] text-[var(--text-primary)]"
                                                                : "text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                                                        )}
                                                    >
                                                        <div className="flex items-baseline gap-2.5 min-w-0">
                                                            <span
                                                                className="text-xs font-medium truncate"
                                                                style={{
                                                                    fontFamily: font.cssFamily,
                                                                }}
                                                            >
                                                                {font.name}
                                                            </span>
                                                            <span className="text-[10.5px] text-[var(--text-muted)] capitalize">
                                                                {font.category}
                                                            </span>
                                                        </div>
                                                        {isSelected && (
                                                            <Check className="w-3.5 h-3.5 text-[var(--text-primary)] shrink-0" />
                                                        )}
                                                    </button>
                                                );
                                            })
                                        )}
                                    </div>
                                </section>
                            </div>
                        </LayoutGroup>

                        {/* Footer */}
                        <div className="px-5 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)] flex items-center justify-between">
                            <button
                                type="button"
                                onClick={handleReset}
                                className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                            >
                                <RotateCcw className="w-3 h-3" />
                                Reset defaults
                            </button>
                            {!isMobile && (
                                <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                                    Press ⌘, to toggle · Esc to close
                                </span>
                            )}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );

    return (
        <>
            <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setIsOpen(true)}
                aria-label="Open settings"
                aria-expanded={isOpen}
                title="Settings (⌘,)"
                className={cn(
                    "h-8 w-8 inline-flex items-center justify-center rounded-md border transition-colors duration-150 cursor-pointer",
                    isOpen
                        ? "border-[var(--border-strong)] bg-[var(--surface-active)] text-[var(--text-primary)]"
                        : "border-[var(--border-hairline)] bg-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]"
                )}
            >
                <SlidersHorizontal className="w-3.5 h-3.5" />
            </motion.button>

            {mounted ? createPortal(modal, document.body) : null}
        </>
    );
}
