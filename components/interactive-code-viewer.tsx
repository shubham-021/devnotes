"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    Check,
    Copy,
    GitCommitHorizontal,
} from "lucide-react";
import { useTheme } from "@/lib/theme-context";
import { cn } from "@/lib/utils";
import type {
    CodeAnnotation,
    DiffStats,
    TokenizedLine,
} from "@/lib/text-editor/types";
import { AnnotationPopover } from "./annotation-popover";

interface InteractiveCodeViewerProps {
    code: string;
    lines: TokenizedLine[];
    annotations: Record<string, CodeAnnotation>;
    diffStats: DiffStats;
}

export function InteractiveCodeViewer({
    code,
    lines,
    annotations,
    diffStats,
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

    const hasDiff = diffStats.added > 0 || diffStats.removed > 0;

    const gutterDigits = useMemo(() => {
        let maxNum = 0;
        for (const line of lines) {
            if (line.lineNumber > maxNum) maxNum = line.lineNumber;
        }
        return Math.max(2, String(maxNum).length);
    }, [lines]);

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
            <div className="relative rounded-lg overflow-hidden border border-[var(--border-hairline)] bg-[var(--surface-code)]">
                {/* Minimal Top-Right Action Controls */}
                <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
                    {hasDiff && showDiff && (
                        <span
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-mono tabular-nums border border-[var(--border-hairline)] bg-[var(--bg-elevated)] select-none"
                            aria-label={`${diffStats.added} lines added, ${diffStats.removed} lines removed`}
                            title={`${diffStats.added} added, ${diffStats.removed} removed vs previous step`}
                        >
                            <span
                                className={
                                    diffStats.added > 0
                                        ? isDark
                                            ? "text-emerald-400"
                                            : "text-emerald-700"
                                        : "text-[var(--text-muted)]"
                                }
                            >
                                +{diffStats.added}
                            </span>
                            <span
                                className={
                                    diffStats.removed > 0
                                        ? isDark
                                            ? "text-rose-400"
                                            : "text-rose-700"
                                        : "text-[var(--text-muted)]"
                                }
                            >
                                -{diffStats.removed}
                            </span>
                        </span>
                    )}

                    {hasDiff && (
                        <button
                            type="button"
                            onClick={() => setShowDiff((v) => !v)}
                            className={cn(
                                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer",
                                showDiff
                                    ? isDark
                                        ? "bg-emerald-500/20 border-emerald-500/45 text-emerald-300"
                                        : "bg-emerald-700/15 border-emerald-700/40 text-emerald-900"
                                    : "bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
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
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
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
                                        style={{ minWidth: `calc(${gutterDigits}ch + 2rem)` }}
                                        className={cn(
                                            "select-none shrink-0 whitespace-nowrap text-right pr-3 pl-3.5 text-[11px] tabular-nums border-l-2",
                                            highlightDiff
                                                ? isDark
                                                    ? "border-emerald-400 text-emerald-400/90"
                                                    : "border-emerald-700 text-emerald-800"
                                                : "border-transparent text-[var(--text-muted)] opacity-60"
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
                                                            "bg-[var(--surface-active)] ring-1 ring-[var(--border-strong)]"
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
