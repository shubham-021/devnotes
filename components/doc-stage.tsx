"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ReactNode,
    type TouchEvent,
} from "react";
import { useRouter } from "next/navigation";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useNav } from "@/lib/nav-context";
import { IssueFooter } from "@/components/issue-footer";
import { cn } from "@/lib/utils";

export interface NeighborInfo {
    title: string;
    slug: string;
}

interface DocStageProps {
    slugKey: string;
    moduleTitle: string;
    itemIndex: number;
    totalItems: number;
    title: string;
    description: string;
    prev: NeighborInfo | null;
    next: NeighborInfo | null;
    children: ReactNode;
}

const EASE = [0.16, 1, 0.3, 1] as const;
const PULL_THRESHOLD = 72;

export function DocStage({
    slugKey,
    moduleTitle,
    itemIndex,
    totalItems,
    title,
    description,
    prev,
    next,
    children,
}: DocStageProps) {
    const router = useRouter();
    const { direction, setDirection } = useNav();

    const [hoveredEdge, setHoveredEdge] = useState<"left" | "right" | null>(null);
    const [focusedEdge, setFocusedEdge] = useState<"left" | "right" | null>(null);
    const [isSliderViewport, setIsSliderViewport] = useState(false);

    // Mobile horizontal pull tracking (strictly <= 400px viewport)
    const dragX = useMotionValue(0);
    const touchRef = useRef<{
        startX: number;
        startY: number;
        locked: "x" | "y" | null;
    } | null>(null);

    // SVG circular progress border (shown only while pulling toward prev/next)
    const leftRingOpacity = useTransform(dragX, [4, 18], [0, 1], { clamp: true });
    const rightRingOpacity = useTransform(dragX, [-18, -4], [1, 0], { clamp: true });
    const leftArrowOpacity = useTransform(dragX, [-12, 0, 10], [0, 0.7, 1], {
        clamp: true,
    });
    const rightArrowOpacity = useTransform(dragX, [-10, 0, 12], [1, 0.7, 0], {
        clamp: true,
    });

    const leftDashOffset = useTransform(dragX, [0, PULL_THRESHOLD], [100, 0], {
        clamp: true,
    });
    const rightDashOffset = useTransform(dragX, [-PULL_THRESHOLD, 0], [0, 100], {
        clamp: true,
    });

    const leftScale = useTransform(
        dragX,
        [0, 16, PULL_THRESHOLD],
        [0.85, 1, 1.1],
        { clamp: true }
    );
    const rightScale = useTransform(
        dragX,
        [-PULL_THRESHOLD, -16, 0],
        [1.1, 1, 0.85],
        { clamp: true }
    );

    const leftFillOpacity = useTransform(
        dragX,
        [0, PULL_THRESHOLD * 0.85, PULL_THRESHOLD],
        [0, 0.05, 0.16],
        { clamp: true }
    );
    const rightFillOpacity = useTransform(
        dragX,
        [-PULL_THRESHOLD, -PULL_THRESHOLD * 0.85, 0],
        [0.16, 0.05, 0],
        { clamp: true }
    );

    const leftIndicatorX = useTransform(dragX, [0, 140], [0, 70], { clamp: true });
    const rightIndicatorX = useTransform(dragX, [-140, 0], [-70, 0], { clamp: true });

    const navigateTo = useCallback(
        (target: NeighborInfo | null, dir: -1 | 1) => {
            if (!target) return;
            setDirection(dir);
            router.push(`/docs/${target.slug}`);
        },
        [router, setDirection]
    );

    useEffect(() => {
        if (prev) router.prefetch(`/docs/${prev.slug}`);
        if (next) router.prefetch(`/docs/${next.slug}`);
    }, [prev, next, router]);

    useEffect(() => {
        const media = window.matchMedia("(max-width: 400px)");
        setIsSliderViewport(media.matches);

        const handleChange = (e: MediaQueryListEvent) => {
            setIsSliderViewport(e.matches);
            if (!e.matches) {
                touchRef.current = null;
                dragX.set(0);
            }
        };

        media.addEventListener("change", handleChange);
        return () => media.removeEventListener("change", handleChange);
    }, [dragX]);

    useEffect(() => {
        dragX.set(0);
    }, [slugKey, dragX]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.defaultPrevented) return;
            if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;

            const target = e.target as HTMLElement | null;
            if (target) {
                const tag = target.tagName;
                if (
                    tag === "INPUT" ||
                    tag === "TEXTAREA" ||
                    tag === "SELECT" ||
                    target.isContentEditable
                ) {
                    return;
                }
                if (target.closest("[role='dialog']")) return;
            }

            if (e.key === "ArrowLeft") {
                if (prev) {
                    e.preventDefault();
                    navigateTo(prev, -1);
                }
            } else if (e.key === "ArrowRight") {
                if (next) {
                    e.preventDefault();
                    navigateTo(next, 1);
                }
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [prev, next, navigateTo]);

    const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
        if (!isSliderViewport || window.innerWidth > 400) {
            touchRef.current = null;
            return;
        }
        if (e.touches.length !== 1) return;

        // Allow native horizontal scrolling inside wide code blocks or tables
        const target = e.target as HTMLElement | null;
        const scrollable = target?.closest("pre, table");
        if (scrollable && scrollable.scrollWidth > scrollable.clientWidth) {
            touchRef.current = null;
            return;
        }

        const touch = e.touches[0];
        touchRef.current = {
            startX: touch.clientX,
            startY: touch.clientY,
            locked: null,
        };
    };

    const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
        if (!isSliderViewport || window.innerWidth > 400) return;
        const state = touchRef.current;
        if (!state || e.touches.length !== 1) return;

        const touch = e.touches[0];
        const dx = touch.clientX - state.startX;
        const dy = touch.clientY - state.startY;

        if (!state.locked) {
            if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
            if (Math.abs(dx) > Math.abs(dy) * 1.25) {
                state.locked = "x";
            } else {
                state.locked = "y";
                return;
            }
        }

        if (state.locked !== "x") return;

        const atBlockedBoundary = (dx > 0 && !prev) || (dx < 0 && !next);
        const clamped = atBlockedBoundary
            ? dx * 0.18
            : Math.max(-140, Math.min(140, dx));
        dragX.set(clamped);
    };

    const handleTouchEnd = () => {
        const state = touchRef.current;
        touchRef.current = null;
        if (!isSliderViewport || window.innerWidth > 400) {
            dragX.set(0);
            return;
        }
        if (!state || state.locked !== "x") {
            animate(dragX, 0, { type: "spring", stiffness: 360, damping: 32 });
            return;
        }

        const current = dragX.get();
        if (current >= PULL_THRESHOLD && prev) {
            navigateTo(prev, -1);
        } else if (current <= -PULL_THRESHOLD && next) {
            navigateTo(next, 1);
        } else {
            animate(dragX, 0, { type: "spring", stiffness: 360, damping: 32 });
        }
    };

    const showLeftButton = hoveredEdge === "left" || focusedEdge === "left";
    const showRightButton = hoveredEdge === "right" || focusedEdge === "right";

    const initialX = direction === 0 ? 0 : direction * 20;

    return (
        <div className="relative min-h-[calc(100vh-8rem)]">
            {/* Desktop Left Hover Navigation Area */}
            <div
                onMouseEnter={() => setHoveredEdge("left")}
                onMouseLeave={() => setHoveredEdge(null)}
                onFocus={() => setFocusedEdge("left")}
                onBlur={() => setFocusedEdge(null)}
                className="hidden md:flex fixed top-28 bottom-0 left-0 z-20 w-14 lg:w-24 xl:w-36 items-center justify-start pl-3 lg:pl-6 select-none"
            >
                <motion.button
                    type="button"
                    disabled={!prev}
                    aria-disabled={!prev}
                    aria-label={prev ? `Previous: ${prev.title}` : "No previous topic"}
                    onClick={() => navigateTo(prev, -1)}
                    initial={false}
                    animate={{
                        opacity: showLeftButton ? (prev ? 1 : 0.32) : 0,
                        x: showLeftButton ? 0 : -8,
                    }}
                    whileHover={prev ? { x: -2 } : undefined}
                    whileTap={prev ? { scale: 0.94 } : undefined}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className={cn(
                        "group/btn flex flex-col items-start gap-1.5 text-left outline-none",
                        prev ? "cursor-pointer" : "cursor-not-allowed"
                    )}
                >
                    <span
                        className={cn(
                            "w-9 h-9 rounded-full border inline-flex items-center justify-center transition-colors duration-150",
                            "border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]",
                            prev &&
                            "group-hover/btn:border-[var(--border-strong)] group-hover/btn:text-[var(--text-primary)] group-hover/btn:bg-[var(--surface-subtle)]"
                        )}
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </span>
                    {prev && (
                        <span className="hidden lg:block max-w-[116px] text-[11px] leading-tight text-[var(--text-muted)] group-hover/btn:text-[var(--text-secondary)] transition-colors line-clamp-2">
                            {prev.title}
                        </span>
                    )}
                </motion.button>
            </div>

            {/* Desktop Right Hover Navigation Area */}
            <div
                onMouseEnter={() => setHoveredEdge("right")}
                onMouseLeave={() => setHoveredEdge(null)}
                onFocus={() => setFocusedEdge("right")}
                onBlur={() => setFocusedEdge(null)}
                className="hidden md:flex fixed top-28 bottom-0 right-0 z-20 w-14 lg:w-24 xl:w-36 items-center justify-end pr-3 lg:pr-6 select-none"
            >
                <motion.button
                    type="button"
                    disabled={!next}
                    aria-disabled={!next}
                    aria-label={next ? `Next: ${next.title}` : "No next topic"}
                    onClick={() => navigateTo(next, 1)}
                    initial={false}
                    animate={{
                        opacity: showRightButton ? (next ? 1 : 0.32) : 0,
                        x: showRightButton ? 0 : 8,
                    }}
                    whileHover={next ? { x: 2 } : undefined}
                    whileTap={next ? { scale: 0.94 } : undefined}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className={cn(
                        "group/btn flex flex-col items-end gap-1.5 text-right outline-none",
                        next ? "cursor-pointer" : "cursor-not-allowed"
                    )}
                >
                    <span
                        className={cn(
                            "w-9 h-9 rounded-full border inline-flex items-center justify-center transition-colors duration-150",
                            "border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]",
                            next &&
                            "group-hover/btn:border-[var(--border-strong)] group-hover/btn:text-[var(--text-primary)] group-hover/btn:bg-[var(--surface-subtle)]"
                        )}
                    >
                        <ChevronRight className="w-4 h-4" />
                    </span>
                    {next && (
                        <span className="hidden lg:block max-w-[116px] text-[11px] leading-tight text-[var(--text-muted)] group-hover/btn:text-[var(--text-secondary)] transition-colors line-clamp-2">
                            {next.title}
                        </span>
                    )}
                </motion.button>
            </div>

            {/* Mobile Side Peek Arrow + Pull-Only Circular Progress Ring (<= 400px only) */}
            {prev && (
                <div className="min-[401px]:hidden fixed -left-2 top-1/2 -translate-y-1/2 z-30 pointer-events-none">
                    <motion.button
                        type="button"
                        onClick={() => navigateTo(prev, -1)}
                        aria-label={`Previous: ${prev.title}`}
                        style={{ x: leftIndicatorX, opacity: leftArrowOpacity }}
                        className="pointer-events-auto relative w-8 h-8 flex items-center justify-center cursor-pointer"
                    >
                        <motion.div
                            style={{ opacity: leftRingOpacity, scale: leftScale }}
                            className="absolute inset-0 rounded-full bg-[var(--bg-elevated)] shadow-sm flex items-center justify-center"
                        >
                            <motion.div
                                style={{ opacity: leftFillOpacity }}
                                className="absolute inset-0 rounded-full bg-[var(--text-primary)]"
                            />
                            <svg
                                viewBox="0 0 36 36"
                                className="w-8 h-8 -rotate-90"
                                aria-hidden="true"
                            >
                                <circle
                                    cx="18"
                                    cy="18"
                                    r="15"
                                    fill="none"
                                    stroke="var(--border-strong)"
                                    strokeOpacity="0.4"
                                    strokeWidth="2"
                                />
                                <motion.circle
                                    cx="18"
                                    cy="18"
                                    r="15"
                                    fill="none"
                                    stroke="var(--text-primary)"
                                    strokeWidth="2.25"
                                    strokeLinecap="round"
                                    pathLength={100}
                                    strokeDasharray="100"
                                    style={{ strokeDashoffset: leftDashOffset }}
                                />
                            </svg>
                        </motion.div>
                        <ArrowLeft className="relative w-3 h-3 text-[var(--text-secondary)]" />
                    </motion.button>
                </div>
            )}

            {next && (
                <div className="min-[401px]:hidden fixed -right-2 top-1/2 -translate-y-1/2 z-30 pointer-events-none">
                    <motion.button
                        type="button"
                        onClick={() => navigateTo(next, 1)}
                        aria-label={`Next: ${next.title}`}
                        style={{ x: rightIndicatorX, opacity: rightArrowOpacity }}
                        className="pointer-events-auto relative w-8 h-8 flex items-center justify-center cursor-pointer"
                    >
                        <motion.div
                            style={{ opacity: rightRingOpacity, scale: rightScale }}
                            className="absolute inset-0 rounded-full bg-[var(--bg-elevated)] shadow-sm flex items-center justify-center"
                        >
                            <motion.div
                                style={{ opacity: rightFillOpacity }}
                                className="absolute inset-0 rounded-full bg-[var(--text-primary)]"
                            />
                            <svg
                                viewBox="0 0 36 36"
                                className="w-8 h-8 -rotate-90"
                                aria-hidden="true"
                            >
                                <circle
                                    cx="18"
                                    cy="18"
                                    r="15"
                                    fill="none"
                                    stroke="var(--border-strong)"
                                    strokeOpacity="0.4"
                                    strokeWidth="2"
                                />
                                <motion.circle
                                    cx="18"
                                    cy="18"
                                    r="15"
                                    fill="none"
                                    stroke="var(--text-primary)"
                                    strokeWidth="2.25"
                                    strokeLinecap="round"
                                    pathLength={100}
                                    strokeDasharray="100"
                                    style={{ strokeDashoffset: rightDashOffset }}
                                />
                            </svg>
                        </motion.div>
                        <ArrowRight className="relative w-3 h-3 text-[var(--text-secondary)]" />
                    </motion.button>
                </div>
            )}

            {/* Reading Canvas (Desktop centered / <= 400px mobile carousel peek) */}
            <div
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onTouchCancel={handleTouchEnd}
                className="overflow-x-clip min-[401px]:overflow-visible px-5 min-[401px]:px-6 md:px-16 lg:px-10 py-4 min-[401px]:py-6 md:py-10 max-[400px]:touch-pan-y"
            >
                <div className="max-w-[var(--content-max-width)] mx-auto relative transition-[max-width] duration-200">
                    <motion.div style={{ x: dragX }} className="relative">
                        {/* Mobile Left Peeking Card (<= 400px only) */}
                        {prev && (
                            <div
                                role="button"
                                tabIndex={0}
                                onClick={() => navigateTo(prev, -1)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        navigateTo(prev, -1);
                                    }
                                }}
                                aria-label={`Previous: ${prev.title}`}
                                className="min-[401px]:hidden absolute top-0 bottom-0 right-[calc(100%+5px)] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] active:opacity-95 transition-opacity cursor-pointer"
                            />
                        )}

                        {/* Mobile Right Peeking Card (<= 400px only) */}
                        {next && (
                            <div
                                role="button"
                                tabIndex={0}
                                onClick={() => navigateTo(next, 1)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        navigateTo(next, 1);
                                    }
                                }}
                                aria-label={`Next: ${next.title}`}
                                className="min-[401px]:hidden absolute top-0 bottom-0 left-[calc(100%+5px)] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] active:opacity-95 transition-opacity cursor-pointer"
                            />
                        )}

                        {/* Active Article */}
                        <motion.article
                            key={slugKey}
                            initial={{ opacity: 0, x: initialX }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.28, ease: EASE }}
                            className={cn(
                                "doc-content min-w-0",
                                "rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-6",
                                "min-[401px]:rounded-none min-[401px]:border-0 min-[401px]:bg-transparent min-[401px]:px-0 min-[401px]:py-0"
                            )}
                        >
                            {/* Minimal Topic Meta Header */}
                            <div className="mb-3 flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-widest text-[var(--text-muted)]">
                                <span>{moduleTitle}</span>
                                <span className="tabular-nums">
                                    {String(itemIndex + 1).padStart(2, "0")} /{" "}
                                    {String(totalItems).padStart(2, "0")}
                                </span>
                            </div>

                            <h1 className="text-[1.75em] sm:text-[2.15em] font-semibold tracking-tight text-[var(--text-primary)] leading-[1.2]">
                                {title}
                            </h1>

                            {description && (
                                <p className="mt-2.5 text-[1em] leading-relaxed text-[var(--text-muted)]">
                                    {description}
                                </p>
                            )}

                            <hr className="my-7 border-0 border-t border-[var(--border-hairline)]" />

                            {children}

                            {slugKey.startsWith("text-editor/") && (
                                <aside
                                    aria-label="Tutorial attribution"
                                    className="mt-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-3.5 text-[13px] leading-relaxed text-[var(--text-secondary)]"
                                >
                                    <div className="mb-1 font-mono text-[10.5px] uppercase tracking-widest text-[var(--text-muted)]">
                                        Note
                                    </div>
                                    <p className="m-0">
                                        This is not an original product or tutorial of mine, I&apos;m learning how to build a text editor by following{" "}
                                        <a
                                            href="https://viewsourcecode.org/snaptoken/kilo/"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="underline underline-offset-4 decoration-[var(--border-strong)] text-[var(--text-primary)] hover:decoration-[var(--text-primary)] transition-colors"
                                        >
                                            Build Your Own Text Editor (kilo)
                                        </a>{" "}
                                        on viewsourcecode.org. This section is simply how I&apos;m structuring my notes along the way and sharing them with the world.
                                    </p>
                                </aside>
                            )}

                            <IssueFooter
                                className={
                                    slugKey.startsWith("text-editor/")
                                        ? "mt-6"
                                        : undefined
                                }
                            />
                        </motion.article>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
