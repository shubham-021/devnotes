"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
    Check,
    Copy,
    ChevronLeft,
    ChevronRight,
    GitCommitHorizontal,
} from "lucide-react";
import { useTheme } from "@/lib/theme-context";
import { cn } from "@/lib/utils";
import type {
    CodeAnnotation,
    TokenizedLine,
} from "@/lib/text-editor/types";
import { AnnotationPopover } from "./annotation-popover";

interface NeighborLink {
    slug: string;
    title: string;
}

interface InteractiveCodeViewerProps {
    code: string;
    lines: TokenizedLine[];
    annotations: Record<string, CodeAnnotation>;
    prevStep: NeighborLink | null;
    nextStep: NeighborLink | null;
}

export function InteractiveCodeViewer({
    code,
    lines,
    annotations,
    prevStep,
    nextStep,
}: InteractiveCodeViewerProps) {
    const { theme } = useTheme();
    const isDark = theme === "dark";

    const [copied, setCopied] = useState(false);
    const [showDiff, setShowDiff] = useState(false);

    const [activeAnnotationId, setActiveAnnotationId] = useState<string | null>(null);
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
    const [isPinned, setIsPinned] = useState(false);

    const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const changedLineCount = useMemo(
        () => lines.filter((l) => l.isChanged).length,
        [lines]
    );

    const clearTimers = useCallback(() => {
        if (openTimerRef.current) {
            clearTimeout(openTimerRef.current);
            openTimerRef.current = null;
        }
        if (closeTimerRef.current) {
            clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    }, []);

    const closePopover = useCallback(() => {
        clearTimers();
        setIsPinned(false);
        setActiveAnnotationId(null);
        setAnchorEl(null);
    }, [clearTimers]);

    useEffect(() => {
        return () => clearTimers();
    }, [clearTimers]);

    useEffect(() => {
        if (!isPinned) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                closePopover();
            }
        };

        const handlePointerDown = (e: MouseEvent) => {
            const target = e.target as HTMLElement | null;
            if (!target) return;
            if (target.closest("[data-annotated-token]")) return;
            if (target.closest("[role='dialog']")) return;
            closePopover();
        };

        document.addEventListener("keydown", handleKeyDown);
        document.addEventListener("mousedown", handlePointerDown);
        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.removeEventListener("mousedown", handlePointerDown);
        };
    }, [isPinned, closePopover]);

    const handleTokenHoverEnter = (id: string, el: HTMLElement) => {
        if (isPinned) return;
        clearTimers();
        openTimerRef.current = setTimeout(() => {
            setActiveAnnotationId(id);
            setAnchorEl(el);
        }, 45);
    };

    const scheduleHoverClose = () => {
        if (isPinned) return;
        clearTimers();
        closeTimerRef.current = setTimeout(() => {
            setActiveAnnotationId(null);
            setAnchorEl(null);
        }, 160);
    };

    const handleTokenClick = (id: string, el: HTMLElement) => {
        clearTimers();
        if (isPinned && activeAnnotationId === id && anchorEl === el) {
            closePopover();
            return;
        }
        setActiveAnnotationId(id);
        setAnchorEl(el);
        setIsPinned(true);
    };

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch (err) {
            console.error("Failed to copy code:", err);
        }
    };

    const activeAnnotation = activeAnnotationId
        ? annotations[activeAnnotationId] ?? null
        : null;

    return (
        <div className="not-prose space-y-4">
            {/* Simple C Code Frame */}
            <div
                className={cn(
                    "relative rounded-lg overflow-hidden",
                    isDark
                        ? "bg-[#18181b]"
                        : "bg-[#e6dec9] border border-[#d6cbb8]"
                )}
            >
                {/* Minimal Top-Right Action Controls */}
                <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
                    {changedLineCount > 0 && (
                        <button
                            type="button"
                            onClick={() => setShowDiff((v) => !v)}
                            className={cn(
                                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer",
                                showDiff
                                    ? isDark
                                        ? "bg-emerald-500/20 border-emerald-500/45 text-emerald-300"
                                        : "bg-emerald-700/15 border-emerald-700/40 text-emerald-900"
                                    : isDark
                                        ? "bg-zinc-800/85 border-zinc-700 text-zinc-300 hover:bg-zinc-700 hover:text-white"
                                        : "bg-[#f5f0e6]/90 border-[#d6cbb8] text-[#574d3e] hover:bg-[#fdfbf7] hover:text-[#1a1610]"
                            )}
                            title="Show or hide lines changed in this step"
                        >
                            <GitCommitHorizontal className="w-3 h-3" />
                            Diff
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={handleCopy}
                        className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer",
                            isDark
                                ? "bg-zinc-800/85 border-zinc-700 text-zinc-300 hover:bg-zinc-700 hover:text-white"
                                : "bg-[#f5f0e6]/90 border-[#d6cbb8] text-[#574d3e] hover:bg-[#fdfbf7] hover:text-[#1a1610]"
                        )}
                        aria-label={copied ? "Copied!" : "Copy C code"}
                    >
                        {copied ? (
                            <>
                                <Check className="w-3 h-3 text-emerald-500" />
                                Copied
                            </>
                        ) : (
                            <>
                                <Copy className="w-3 h-3" />
                                Copy
                            </>
                        )}
                    </button>
                </div>

                <div className="overflow-x-auto py-3">
                    <div className="min-w-max font-mono text-[12px] sm:text-[13px] leading-[1.65]">
                        {lines.map((line) => {
                            const highlightDiff = showDiff && line.isChanged;
                            return (
                                <div
                                    key={line.lineNumber}
                                    className={cn(
                                        "flex items-baseline transition-colors",
                                        highlightDiff &&
                                            (isDark
                                                ? "bg-emerald-500/[0.06]"
                                                : "bg-emerald-700/[0.07]")
                                    )}
                                >
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            "select-none shrink-0 text-right pr-3 pl-3.5 w-11 text-[11px] tabular-nums border-l-2",
                                            highlightDiff
                                                ? isDark
                                                    ? "border-emerald-400 text-emerald-400/90"
                                                    : "border-emerald-700 text-emerald-800"
                                                : isDark
                                                    ? "border-transparent text-zinc-600"
                                                    : "border-transparent text-[#8c7f6d]"
                                        )}
                                    >
                                        {line.lineNumber}
                                    </span>
                                    <span className="pr-5 pl-1 whitespace-pre">
                                        {line.segments.map((seg, segIdx) => {
                                            if (!seg.annotationId) {
                                                return (
                                                    <span key={segIdx}>
                                                        {seg.tokens.map((tok, tIdx) => (
                                                            <span
                                                                key={tIdx}
                                                                className={`c-tok-${tok.kind}`}
                                                            >
                                                                {tok.text}
                                                            </span>
                                                        ))}
                                                    </span>
                                                );
                                            }

                                            const annId = seg.annotationId;
                                            const isThisActive =
                                                activeAnnotationId === annId &&
                                                anchorEl !== null &&
                                                anchorEl.dataset.annKey ===
                                                    `${line.lineNumber}-${segIdx}`;

                                            return (
                                                <span
                                                    key={segIdx}
                                                    role="button"
                                                    tabIndex={0}
                                                    data-annotated-token="true"
                                                    data-ann-key={`${line.lineNumber}-${segIdx}`}
                                                    onMouseEnter={(e) =>
                                                        handleTokenHoverEnter(
                                                            annId,
                                                            e.currentTarget
                                                        )
                                                    }
                                                    onMouseLeave={scheduleHoverClose}
                                                    onClick={(e) =>
                                                        handleTokenClick(
                                                            annId,
                                                            e.currentTarget
                                                        )
                                                    }
                                                    onKeyDown={(e) => {
                                                        if (
                                                            e.key === "Enter" ||
                                                            e.key === " "
                                                        ) {
                                                            e.preventDefault();
                                                            handleTokenClick(
                                                                annId,
                                                                e.currentTarget
                                                            );
                                                        } else if (e.key === "Escape") {
                                                            closePopover();
                                                        }
                                                    }}
                                                    className={cn(
                                                        "rounded-[3px] px-[1.5px] -mx-[1.5px] cursor-pointer transition-colors duration-100 focus:outline-none",
                                                        isThisActive &&
                                                            (isDark
                                                                ? "bg-zinc-700/55 ring-1 ring-zinc-500/60"
                                                                : "bg-[#d6cbb8]/75 ring-1 ring-[#a89980]/60")
                                                    )}
                                                >
                                                    {seg.tokens.map((tok, tIdx) => (
                                                        <span
                                                            key={tIdx}
                                                            className={`c-tok-${tok.kind}`}
                                                        >
                                                            {tok.text}
                                                        </span>
                                                    ))}
                                                </span>
                                            );
                                        })}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Bottom Sequential Step Navigation */}
            <nav
                aria-label="Step navigation"
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4"
            >
                {prevStep ? (
                    <Link
                        href={`/docs/text-editor/${prevStep.slug}`}
                        className={cn(
                            "group/nav flex items-center gap-3 rounded-xl border p-3.5 transition-colors",
                            isDark
                                ? "border-zinc-800 bg-zinc-900/50 hover:bg-zinc-900 hover:border-zinc-700"
                                : "border-[#d6cbb8] bg-[#ede5d2]/60 hover:bg-[#e6dec9]"
                        )}
                    >
                        <ChevronLeft
                            className={cn(
                                "w-4 h-4 shrink-0 transition-transform group-hover/nav:-translate-x-0.5",
                                isDark ? "text-zinc-400" : "text-[#6b5e4d]"
                            )}
                        />
                        <div className="min-w-0">
                            <div
                                className={cn(
                                    "text-[10.5px] uppercase tracking-wider font-semibold",
                                    isDark ? "text-zinc-500" : "text-[#786c5e]"
                                )}
                            >
                                Previous Step
                            </div>
                            <div
                                className={cn(
                                    "text-sm font-medium truncate",
                                    isDark ? "text-zinc-100" : "text-[#1a1610]"
                                )}
                            >
                                {prevStep.title}
                            </div>
                        </div>
                    </Link>
                ) : (
                    <div className="hidden sm:block" />
                )}

                {nextStep && (
                    <Link
                        href={`/docs/text-editor/${nextStep.slug}`}
                        className={cn(
                            "group/nav flex items-center justify-end gap-3 rounded-xl border p-3.5 text-right transition-colors",
                            isDark
                                ? "border-zinc-800 bg-zinc-900/50 hover:bg-zinc-900 hover:border-zinc-700"
                                : "border-[#d6cbb8] bg-[#ede5d2]/60 hover:bg-[#e6dec9]"
                        )}
                    >
                        <div className="min-w-0">
                            <div
                                className={cn(
                                    "text-[10.5px] uppercase tracking-wider font-semibold",
                                    isDark ? "text-zinc-500" : "text-[#786c5e]"
                                )}
                            >
                                Next Step
                            </div>
                            <div
                                className={cn(
                                    "text-sm font-medium truncate",
                                    isDark ? "text-zinc-100" : "text-[#1a1610]"
                                )}
                            >
                                {nextStep.title}
                            </div>
                        </div>
                        <ChevronRight
                            className={cn(
                                "w-4 h-4 shrink-0 transition-transform group-hover/nav:translate-x-0.5",
                                isDark ? "text-zinc-400" : "text-[#6b5e4d]"
                            )}
                        />
                    </Link>
                )}
            </nav>

            {/* Floating Portal Popover */}
            <AnnotationPopover
                annotation={activeAnnotation}
                anchorEl={anchorEl}
                isPinned={isPinned}
                theme={theme}
                onMouseEnter={clearTimers}
                onMouseLeave={scheduleHoverClose}
                onClose={closePopover}
            />
        </div>
    );
}
