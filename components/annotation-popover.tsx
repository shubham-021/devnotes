"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Pin } from "lucide-react";
import type { CodeAnnotation } from "@/lib/text-editor/types";
import { cn } from "@/lib/utils";

interface AnnotationPopoverProps {
    annotation: CodeAnnotation | null;
    anchorEl: HTMLElement | null;
    isPinned: boolean;
    theme: "light" | "dark";
    onMouseEnter: () => void;
    onMouseLeave: () => void;
    onClose: () => void;
}

interface PopoverCoords {
    top: number;
    left: number;
    placement: "bottom" | "top";
    arrowLeft: number;
}

export function AnnotationPopover({
    annotation,
    anchorEl,
    isPinned,
    theme,
    onMouseEnter,
    onMouseLeave,
    onClose,
}: AnnotationPopoverProps) {
    const cardRef = useRef<HTMLDivElement>(null);
    const [mounted, setMounted] = useState(false);
    const [coords, setCoords] = useState<PopoverCoords | null>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    useLayoutEffect(() => {
        if (!annotation || !anchorEl || !mounted) {
            setCoords(null);
            return;
        }

        const updatePosition = () => {
            if (!anchorEl || !cardRef.current) return;

            const rect = anchorEl.getBoundingClientRect();
            const cardWidth = cardRef.current.offsetWidth || 400;
            const cardHeight = cardRef.current.offsetHeight || 220;
            const margin = 12;
            const gap = 10;

            const spaceBelow = window.innerHeight - rect.bottom - margin;
            const spaceAbove = rect.top - margin;

            let placement: "bottom" | "top" = "bottom";
            if (spaceBelow < cardHeight + gap && spaceAbove > spaceBelow) {
                placement = "top";
            }

            let top =
                placement === "bottom"
                    ? rect.bottom + gap
                    : rect.top - cardHeight - gap;

            top = Math.max(
                margin,
                Math.min(top, window.innerHeight - cardHeight - margin)
            );

            const anchorCenter = rect.left + rect.width / 2;
            let left = anchorCenter - cardWidth / 2;
            left = Math.max(
                margin,
                Math.min(left, window.innerWidth - cardWidth - margin)
            );

            const arrowLeft = Math.max(
                18,
                Math.min(anchorCenter - left, cardWidth - 18)
            );

            setCoords({ top, left, placement, arrowLeft });
        };

        updatePosition();

        window.addEventListener("scroll", updatePosition, true);
        window.addEventListener("resize", updatePosition);
        return () => {
            window.removeEventListener("scroll", updatePosition, true);
            window.removeEventListener("resize", updatePosition);
        };
    }, [annotation, anchorEl, mounted]);

    if (!mounted || !annotation || !anchorEl) return null;

    const isDark = theme === "dark";

    return createPortal(
        <div
            ref={cardRef}
            role="dialog"
            aria-label={annotation.title}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            style={{
                position: "fixed",
                top: coords ? coords.top : -9999,
                left: coords ? coords.left : -9999,
                opacity: coords ? 1 : 0,
                zIndex: 80,
            }}
            className={cn(
                "w-[min(420px,calc(100vw-24px))] rounded-xl overflow-hidden border transition-opacity duration-150",
                isDark
                    ? "bg-zinc-900/95 backdrop-blur-md border-zinc-700/80 text-zinc-100 shadow-[0_22px_55px_rgba(0,0,0,0.72)]"
                    : "bg-[#fdfbf7]/98 backdrop-blur-md border-[#d6cbb8] text-[#3d3629] shadow-[0_18px_42px_rgba(61,54,41,0.18)]"
            )}
        >
            {/* Directional caret */}
            {coords && (
                <div
                    style={{ left: coords.arrowLeft - 5 }}
                    className={cn(
                        "absolute w-2.5 h-2.5 rotate-45 pointer-events-none",
                        coords.placement === "bottom"
                            ? "-top-1.5 border-l border-t"
                            : "-bottom-1.5 border-r border-b",
                        isDark
                            ? "bg-zinc-900 border-zinc-700/80"
                            : "bg-[#fdfbf7] border-[#d6cbb8]"
                    )}
                />
            )}

            {/* Header */}
            <div
                className={cn(
                    "px-4 py-2.5 border-b flex items-center justify-between gap-2",
                    isDark ? "border-zinc-800/90" : "border-[#e6dec9]"
                )}
            >
                <h4
                    className={cn(
                        "font-mono text-[13px] font-medium leading-snug break-all",
                        isDark ? "text-white" : "text-[#1a1610]"
                    )}
                >
                    {annotation.title}
                </h4>

                {isPinned && (
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close annotation"
                        className={cn(
                            "shrink-0 p-1 rounded-md transition-colors cursor-pointer",
                            isDark
                                ? "text-zinc-400 hover:text-white hover:bg-zinc-800"
                                : "text-[#786c5e] hover:text-[#1a1610] hover:bg-[#e6dec9]"
                        )}
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                )}
            </div>

            {/* Scrollable Body */}
            <div className="annotation-scroll max-h-[min(360px,55vh)] overflow-y-auto px-4 py-3 space-y-3 text-[12.5px] leading-relaxed">
                <p className={isDark ? "text-zinc-200" : "text-[#3d3629]"}>
                    {annotation.summary}
                </p>

                {annotation.details && annotation.details.length > 0 && (
                    <div
                        className={cn(
                            "rounded-lg border divide-y text-[12px]",
                            isDark
                                ? "bg-zinc-950/60 border-zinc-800 divide-zinc-800/80"
                                : "bg-[#f5f0e6]/70 border-[#e6dec9] divide-[#e6dec9]"
                        )}
                    >
                        {annotation.details.map((item, idx) => (
                            <div key={idx} className="px-3 py-2 flex flex-col gap-0.5">
                                {item.label && (
                                    <span
                                        className={cn(
                                            "font-mono text-[11px] font-semibold",
                                            isDark ? "text-zinc-100" : "text-[#1a1610]"
                                        )}
                                    >
                                        {item.label}
                                    </span>
                                )}
                                <span
                                    className={
                                        isDark ? "text-zinc-300" : "text-[#574d3e]"
                                    }
                                >
                                    {item.text}
                                </span>
                            </div>
                        ))}
                    </div>
                )}

                {annotation.codeExample && (
                    <div
                        className={cn(
                            "rounded-lg border overflow-hidden",
                            isDark
                                ? "bg-zinc-950 border-zinc-800"
                                : "bg-[#eee7d6] border-[#d6cbb8]"
                        )}
                    >
                        {annotation.codeExample.label && (
                            <div
                                className={cn(
                                    "px-3 py-1 text-[10.5px] font-medium border-b",
                                    isDark
                                        ? "text-zinc-400 border-zinc-800 bg-zinc-900/60"
                                        : "text-[#6b5e4d] border-[#d6cbb8] bg-[#e6dec9]/60"
                                )}
                            >
                                {annotation.codeExample.label}
                            </div>
                        )}
                        <pre
                            className={cn(
                                "p-2.5 font-mono text-[11px] leading-relaxed overflow-x-auto m-0",
                                isDark ? "text-zinc-200" : "text-[#2c261d]"
                            )}
                        >
                            <code>{annotation.codeExample.code}</code>
                        </pre>
                    </div>
                )}

                {annotation.note && (
                    <div
                        className={cn(
                            "border-l-2 pl-3 py-1.5 pr-2.5 rounded-r-md text-[12px]",
                            isDark
                                ? "border-zinc-600 bg-zinc-800/45 text-zinc-300"
                                : "border-[#b8aa93] bg-[#eee7d6]/75 text-[#3d3629]"
                        )}
                    >
                        {annotation.note}
                    </div>
                )}
            </div>

            {/* Footer */}
            <div
                className={cn(
                    "px-4 py-1.5 border-t flex items-center justify-between text-[10.5px]",
                    isDark
                        ? "bg-zinc-950/50 border-zinc-800/80 text-zinc-500"
                        : "bg-[#f5f0e6]/80 border-[#e6dec9] text-[#786c5e]"
                )}
            >
                <span className="inline-flex items-center gap-1">
                    <Pin className="w-3 h-3" />
                    {isPinned
                        ? "Pinned · Esc or click outside to close"
                        : "Click token to pin"}
                </span>
            </div>
        </div>,
        document.body
    );
}
