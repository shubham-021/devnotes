"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { ChevronDown } from "lucide-react";
import {
    navigation,
    getModuleContext,
    getModuleFirstHref,
} from "@/lib/navigation";
import { useNav } from "@/lib/nav-context";
import { SettingsButton } from "@/components/settings-modal";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const PILL_SPRING = { type: "spring", stiffness: 420, damping: 34 } as const;

export function TopNav() {
    const pathname = usePathname();
    const { isModulesExpanded, toggleModulesExpanded, isLoaded, setDirection } = useNav();

    const moduleContext = useMemo(() => {
        if (!pathname.startsWith("/docs/")) return null;
        const slugParts = pathname.replace(/^\/docs\//, "").split("/").filter(Boolean);
        return getModuleContext(slugParts);
    }, [pathname]);

    const activeModuleTitle = moduleContext?.section.title ?? null;

    const moduleScrollRef = useRef<HTMLDivElement>(null);
    const activeModuleRef = useRef<HTMLAnchorElement>(null);
    const fileScrollRef = useRef<HTMLDivElement>(null);
    const activeFileRef = useRef<HTMLAnchorElement>(null);

    const [fileOverflow, setFileOverflow] = useState({ left: false, right: false });

    const updateFileOverflow = useCallback(() => {
        const el = fileScrollRef.current;
        if (!el) {
            setFileOverflow({ left: false, right: false });
            return;
        }
        const left = el.scrollLeft > 6;
        const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 6;
        setFileOverflow((prev) =>
            prev.left === left && prev.right === right ? prev : { left, right }
        );
    }, []);

    useEffect(() => {
        if (activeFileRef.current) {
            activeFileRef.current.scrollIntoView({
                behavior: "smooth",
                inline: "center",
                block: "nearest",
            });
        }
        const timer = setTimeout(updateFileOverflow, 180);
        return () => clearTimeout(timer);
    }, [pathname, updateFileOverflow]);

    useEffect(() => {
        if (isModulesExpanded && activeModuleRef.current) {
            activeModuleRef.current.scrollIntoView({
                behavior: "smooth",
                inline: "center",
                block: "nearest",
            });
        }
    }, [isModulesExpanded, activeModuleTitle]);

    useEffect(() => {
        updateFileOverflow();
        const el = fileScrollRef.current;
        if (!el) return;

        const observer = new ResizeObserver(updateFileOverflow);
        observer.observe(el);
        window.addEventListener("resize", updateFileOverflow);
        return () => {
            observer.disconnect();
            window.removeEventListener("resize", updateFileOverflow);
        };
    }, [moduleContext?.section.title, updateFileOverflow]);

    return (
        <LayoutGroup>
            <header className="sticky top-0 z-40 surface-header border-b border-[var(--border-hairline)] transition-colors duration-200">
                {/* Row 1: Primary Bar */}
                <div className="max-w-[var(--content-max-width)] mx-auto px-4 sm:px-6 h-12 flex items-center justify-between gap-3 transition-[max-width] duration-200">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <motion.div whileTap={{ scale: 0.96 }} className="shrink-0">
                            <Link
                                href="/"
                                onClick={() => setDirection(0)}
                                className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)] hover:opacity-80 transition-opacity"
                            >
                                DevNotes
                            </Link>
                        </motion.div>

                        <span
                            aria-hidden="true"
                            className="text-[var(--text-muted)] opacity-45 text-xs select-none"
                        >
                            /
                        </span>

                        <motion.button
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            onClick={toggleModulesExpanded}
                            aria-expanded={isModulesExpanded}
                            aria-controls="module-strip-shell"
                            className={cn(
                                "h-7 inline-flex items-center gap-1.5 px-2.5 rounded-md text-xs transition-colors cursor-pointer min-w-0",
                                isModulesExpanded
                                    ? "text-[var(--text-primary)] bg-[var(--surface-subtle)]"
                                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
                            )}
                        >
                            <span className="font-medium truncate">
                                {activeModuleTitle && !isModulesExpanded
                                    ? activeModuleTitle
                                    : "Modules"}
                            </span>
                            <motion.span
                                initial={false}
                                animate={{ rotate: isModulesExpanded ? 180 : 0 }}
                                transition={
                                    isLoaded
                                        ? { type: "spring", stiffness: 360, damping: 24 }
                                        : { duration: 0 }
                                }
                                className="inline-flex shrink-0 text-[var(--text-muted)]"
                            >
                                <ChevronDown className="w-3.5 h-3.5" />
                            </motion.span>
                        </motion.button>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        <SettingsButton />
                    </div>
                </div>

                {/* Row 2: Persistent Expand/Collapse Horizontal Module Strip */}
                <div id="module-strip-shell">
                    <AnimatePresence initial={false}>
                        {isModulesExpanded && (
                            <motion.div
                                key="module-strip"
                                initial={isLoaded ? { height: 0, opacity: 0 } : false}
                                animate={{
                                    height: "auto",
                                    opacity: 1,
                                    transition: isLoaded
                                        ? {
                                              height: {
                                                  type: "spring",
                                                  stiffness: 290,
                                                  damping: 30,
                                                  mass: 0.9,
                                              },
                                              opacity: {
                                                  duration: 0.25,
                                                  delay: 0.04,
                                                  ease: EASE,
                                              },
                                          }
                                        : { duration: 0 },
                                }}
                                exit={{
                                    height: 0,
                                    opacity: 0,
                                    transition: isLoaded
                                        ? {
                                              height: { duration: 0.28, ease: EASE },
                                              opacity: { duration: 0.16, ease: "easeOut" },
                                          }
                                        : { duration: 0 },
                                }}
                                className="overflow-hidden border-t border-[var(--border-hairline)]"
                            >
                                <nav
                                    ref={moduleScrollRef}
                                    aria-label="Modules"
                                    className="max-w-[var(--content-max-width)] mx-auto px-4 sm:px-6 py-2.5 flex flex-nowrap sm:flex-wrap items-center gap-1 overflow-x-auto sm:overflow-visible no-scrollbar transition-[max-width] duration-200"
                                >
                                    {navigation.map((section, idx) => {
                                        const isActive = activeModuleTitle === section.title;
                                        const firstHref = getModuleFirstHref(section);

                                        return (
                                            <motion.div
                                                key={section.title}
                                                initial={
                                                    isLoaded ? { opacity: 0, y: -6 } : false
                                                }
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={
                                                    isLoaded ? { opacity: 0, y: -4 } : undefined
                                                }
                                                transition={{
                                                    duration: isLoaded ? 0.24 : 0,
                                                    delay: isLoaded
                                                        ? Math.min(idx * 0.014, 0.18)
                                                        : 0,
                                                    ease: EASE,
                                                }}
                                                whileTap={{ scale: 0.96 }}
                                                className="shrink-0"
                                            >
                                                <Link
                                                    ref={
                                                        isActive ? activeModuleRef : undefined
                                                    }
                                                    href={firstHref}
                                                    prefetch
                                                    onClick={() => setDirection(0)}
                                                    className={cn(
                                                        "relative block px-2.5 py-1 rounded-md text-[12px] tracking-tight whitespace-nowrap transition-colors duration-150",
                                                        isActive
                                                            ? "text-[var(--text-primary)] font-medium"
                                                            : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
                                                    )}
                                                >
                                                    {isActive && (
                                                        <motion.span
                                                            layoutId="active-module-pill"
                                                            transition={PILL_SPRING}
                                                            className="absolute inset-0 rounded-md bg-[var(--surface-active)] -z-10"
                                                        />
                                                    )}
                                                    {section.title}
                                                </Link>
                                            </motion.div>
                                        );
                                    })}
                                </nav>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Row 3: Top Horizontal Scrollable File Divs (module pages only) */}
                <AnimatePresence initial={false}>
                    {moduleContext && (
                        <motion.div
                            key="file-strip"
                            initial={isLoaded ? { height: 0, opacity: 0 } : false}
                            animate={{
                                height: "auto",
                                opacity: 1,
                                transition: isLoaded
                                    ? {
                                          height: {
                                              type: "spring",
                                              stiffness: 320,
                                              damping: 32,
                                          },
                                          opacity: { duration: 0.22, ease: EASE },
                                      }
                                    : { duration: 0 },
                            }}
                            exit={{
                                height: 0,
                                opacity: 0,
                                transition: {
                                    height: { duration: 0.22, ease: EASE },
                                    opacity: { duration: 0.14 },
                                },
                            }}
                            className="overflow-hidden border-t border-[var(--border-hairline)] relative"
                        >
                            <div className="max-w-[var(--content-max-width)] mx-auto px-4 sm:px-6 relative transition-[max-width] duration-200">
                                {/* Subtle edge fades when horizontally scrollable */}
                                <div
                                    aria-hidden="true"
                                    className={cn(
                                        "pointer-events-none absolute left-4 sm:left-6 top-0 bottom-0 w-8 z-10 transition-opacity duration-200 bg-gradient-to-r from-[var(--bg-header-solid)] to-transparent",
                                        fileOverflow.left ? "opacity-100" : "opacity-0"
                                    )}
                                />
                                <div
                                    aria-hidden="true"
                                    className={cn(
                                        "pointer-events-none absolute right-4 sm:right-6 top-0 bottom-0 w-8 z-10 transition-opacity duration-200 bg-gradient-to-l from-[var(--bg-header-solid)] to-transparent",
                                        fileOverflow.right ? "opacity-100" : "opacity-0"
                                    )}
                                />

                                <div
                                    ref={fileScrollRef}
                                    onScroll={updateFileOverflow}
                                    role="navigation"
                                    aria-label={`${moduleContext.section.title} topics`}
                                    className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1.5"
                                >
                                    {moduleContext.section.items.map((item, idx) => {
                                        const href = `/docs/${item.slug}`;
                                        const isActive = idx === moduleContext.itemIndex;

                                        return (
                                            <motion.div
                                                key={item.slug}
                                                whileTap={{ scale: 0.96 }}
                                                className="shrink-0"
                                            >
                                                <Link
                                                    ref={isActive ? activeFileRef : undefined}
                                                    href={href}
                                                    prefetch
                                                    onClick={() => {
                                                        if (idx !== moduleContext.itemIndex) {
                                                            setDirection(
                                                                idx > moduleContext.itemIndex
                                                                    ? 1
                                                                    : -1
                                                            );
                                                        }
                                                    }}
                                                    aria-current={isActive ? "page" : undefined}
                                                    className={cn(
                                                        "relative block px-2.5 py-1.5 rounded-md text-[12px] whitespace-nowrap transition-colors duration-150 select-none",
                                                        isActive
                                                            ? "text-[var(--text-primary)] font-medium"
                                                            : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
                                                    )}
                                                >
                                                    {isActive && (
                                                        <>
                                                            <motion.span
                                                                layoutId={`active-file-bg-${moduleContext.section.title}`}
                                                                transition={PILL_SPRING}
                                                                className="absolute inset-0 rounded-md bg-[var(--surface-subtle)] -z-10"
                                                            />
                                                            <motion.span
                                                                layoutId={`active-file-line-${moduleContext.section.title}`}
                                                                transition={PILL_SPRING}
                                                                className="absolute left-2.5 right-2.5 bottom-0 h-[1.5px] bg-[var(--text-primary)]"
                                                            />
                                                        </>
                                                    )}
                                                    {item.title}
                                                </Link>
                                            </motion.div>
                                        );
                                    })}
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </header>
        </LayoutGroup>
    );
}
