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
                "w-[min(420px,calc(100vw-24px))] rounded-xl overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] backdrop-blur-md transition-opacity duration-150",
                isDark
                    ? "shadow-[0_22px_55px_rgba(0,0,0,0.72)]"
                    : "shadow-[0_18px_42px_rgba(0,0,0,0.14)]"
            )}
        >
            {/* Directional caret */}
            {coords && (
                <div
                    style={{ left: coords.arrowLeft - 5 }}
                    className={cn(
                        "absolute w-2.5 h-2.5 rotate-45 pointer-events-none bg-[var(--bg-elevated)] border-[var(--border-strong)]",
                        coords.placement === "bottom"
                            ? "-top-1.5 border-l border-t"
                            : "-bottom-1.5 border-r border-b"
                    )}
                />
            )}

            {/* Header */}
            <div className="px-4 py-2.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
                <h4 className="font-mono text-[13px] font-medium leading-snug break-all text-[var(--text-primary)]">
                    {annotation.title}
                </h4>

                {isPinned && (
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close annotation"
                        className="shrink-0 p-1 rounded-md transition-colors cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                )}
            </div>

            {/* Scrollable Body */}
            <div className="annotation-scroll max-h-[min(360px,55vh)] overflow-y-auto px-4 py-3 space-y-3 text-[12.5px] leading-relaxed">
                <p className="text-[var(--text-secondary)]">
                    {annotation.summary}
                </p>

                {annotation.details && annotation.details.length > 0 && (
                    <div className="rounded-lg border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[12px]">
                        {annotation.details.map((item, idx) => (
                            <div key={idx} className="px-3 py-2 flex flex-col gap-0.5">
                                {item.label && (
                                    <span className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                                        {item.label}
                                    </span>
                                )}
                                <span className="text-[var(--text-secondary)]">
                                    {item.text}
                                </span>
                            </div>
                        ))}
                    </div>
                )}

                {annotation.codeExample && (
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-code)] overflow-hidden">
                        {annotation.codeExample.label && (
                            <div className="px-3 py-1 text-[10.5px] font-medium border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-muted)]">
                                {annotation.codeExample.label}
                            </div>
                        )}
                        <pre className="p-2.5 font-mono text-[11px] leading-relaxed overflow-x-auto m-0 text-[var(--text-primary)]">
                            <code>{annotation.codeExample.code}</code>
                        </pre>
                    </div>
                )}

                {annotation.note && (
                    <div className="border-l-2 border-[var(--border-strong)] bg-[var(--surface-subtle)] pl-3 py-1.5 pr-2.5 rounded-r-md text-[12px] text-[var(--text-secondary)]">
                        {annotation.note}
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="px-4 py-1.5 border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)] flex items-center justify-between text-[10.5px] text-[var(--text-muted)]">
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
