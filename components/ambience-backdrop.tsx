"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { useTheme } from "@/lib/theme-context";
import { ChristmasBackdrop } from "@/components/christmas-backdrop";

interface RainDrop {
    x: number;
    y: number;
    len: number;
    vy: number;
    vx: number;
    alpha: number;
}

interface BoltSegment {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    width: number;
    alphaScale: number;
}

interface ActiveLightning {
    originX: number;
    segments: BoltSegment[];
    startTime: number;
    duration: number;
    doublePulse: boolean;
}

function subdivideBolt(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    disp: number,
    depth: number,
    width: number,
    alphaScale: number,
    out: BoltSegment[]
) {
    if (depth === 0) {
        out.push({ x1, y1, x2, y2, width, alphaScale });
        return;
    }
    const mx = (x1 + x2) * 0.5 + (Math.random() - 0.5) * disp;
    const my = (y1 + y2) * 0.5 + (Math.random() - 0.5) * disp * 0.35;

    subdivideBolt(x1, y1, mx, my, disp * 0.54, depth - 1, width, alphaScale, out);
    subdivideBolt(mx, my, x2, y2, disp * 0.54, depth - 1, width, alphaScale, out);

    // Occasional delicate side branch
    if (depth >= 2 && depth <= 4 && Math.random() < 0.36) {
        const dir = Math.random() < 0.5 ? -1 : 1;
        const bx = mx + dir * (28 + Math.random() * 68);
        const by = my + (48 + Math.random() * 95);
        subdivideBolt(
            mx,
            my,
            bx,
            by,
            disp * 0.45,
            Math.max(1, depth - 2),
            Math.max(0.55, width * 0.52),
            alphaScale * 0.58,
            out
        );
    }
}

function createLightningStrike(width: number, height: number): ActiveLightning {
    // Keep strikes in left/right peripheral margins on desktop so text stays calm
    const onLeft = Math.random() < 0.5;
    const originX = onLeft
        ? width * (0.06 + Math.random() * 0.18)
        : width * (0.76 + Math.random() * 0.18);
    const endX = originX + (Math.random() - 0.5) * Math.min(180, width * 0.14);
    const endY = height * (0.42 + Math.random() * 0.36);

    const segments: BoltSegment[] = [];
    subdivideBolt(originX, -10, endX, endY, 96, 5, 1.45, 1, segments);

    return {
        originX,
        segments,
        startTime: performance.now(),
        duration: 420 + Math.random() * 140,
        doublePulse: Math.random() > 0.38,
    };
}

function lightningEnvelope(progress: number, doublePulse: boolean): number {
    if (progress < 0 || progress > 1) return 0;
    if (!doublePulse) {
        if (progress < 0.12) return progress / 0.12;
        return Math.pow(1 - (progress - 0.12) / 0.88, 1.8);
    }
    // Flickering double-strike curve
    if (progress < 0.08) return progress / 0.08;
    if (progress < 0.24) return 1 - ((progress - 0.08) / 0.16) * 0.72;
    if (progress < 0.36) return 0.28 + ((progress - 0.24) / 0.12) * 0.68;
    return 0.96 * Math.pow(1 - (progress - 0.36) / 0.64, 1.75);
}

function RainAndStormCanvas({ storm }: { storm: boolean }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let width = window.innerWidth;
        let height = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

        const resize = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        resize();
        window.addEventListener("resize", resize);

        const count = storm ? 74 : 52;
        const drops: RainDrop[] = Array.from({ length: count }, () => ({
            x: Math.random() * (width + 140),
            y: Math.random() * height,
            len: storm ? 18 + Math.random() * 24 : 13 + Math.random() * 17,
            vy: storm ? 8.8 + Math.random() * 5.2 : 5.4 + Math.random() * 3.8,
            vx: storm ? -1.85 : -0.75,
            alpha: storm ? 0.055 + Math.random() * 0.1 : 0.065 + Math.random() * 0.095,
        }));

        let activeStrike: ActiveLightning | null = null;
        let nextStrikeAt = performance.now() + (storm ? 2600 : Infinity);

        let rafId = 0;
        let lastTime = performance.now();

        const tick = (now: number) => {
            if (document.hidden) {
                lastTime = now;
                rafId = requestAnimationFrame(tick);
                return;
            }

            const dt = Math.min((now - lastTime) / 16.667, 2.5);
            lastTime = now;

            ctx.clearRect(0, 0, width, height);

            // Procedural lightning in storm mode
            if (storm) {
                if (!activeStrike && now >= nextStrikeAt) {
                    activeStrike = createLightningStrike(width, height);
                    nextStrikeAt = now + 6800 + Math.random() * 8800;
                }

                if (activeStrike) {
                    const progress =
                        (now - activeStrike.startTime) / activeStrike.duration;
                    if (progress >= 1) {
                        activeStrike = null;
                    } else {
                        const intensity = lightningEnvelope(
                            progress,
                            activeStrike.doublePulse
                        );

                        // Localized upper-cloud flash behind the strike
                        const cloudGlow = ctx.createRadialGradient(
                            activeStrike.originX,
                            0,
                            0,
                            activeStrike.originX,
                            0,
                            Math.max(width * 0.45, 360)
                        );
                        cloudGlow.addColorStop(
                            0,
                            `rgba(162, 194, 255, ${(intensity * 0.15).toFixed(3)})`
                        );
                        cloudGlow.addColorStop(1, "rgba(162, 194, 255, 0)");
                        ctx.fillStyle = cloudGlow;
                        ctx.fillRect(0, 0, width, height * 0.65);

                        // Outer atmospheric glow pass
                        ctx.save();
                        ctx.lineCap = "round";
                        ctx.lineJoin = "round";
                        ctx.shadowColor = `rgba(148, 188, 255, ${(intensity * 0.85).toFixed(3)})`;
                        ctx.shadowBlur = 16;

                        for (let i = 0; i < activeStrike.segments.length; i++) {
                            const s = activeStrike.segments[i];
                            ctx.strokeStyle = `rgba(155, 192, 255, ${(
                                intensity *
                                s.alphaScale *
                                0.34
                            ).toFixed(3)})`;
                            ctx.lineWidth = s.width * 3.2;
                            ctx.beginPath();
                            ctx.moveTo(s.x1, s.y1);
                            ctx.lineTo(s.x2, s.y2);
                            ctx.stroke();
                        }

                        // Bright core bolt pass
                        ctx.shadowBlur = 4;
                        for (let i = 0; i < activeStrike.segments.length; i++) {
                            const s = activeStrike.segments[i];
                            ctx.strokeStyle = `rgba(232, 242, 255, ${(
                                intensity *
                                s.alphaScale *
                                0.9
                            ).toFixed(3)})`;
                            ctx.lineWidth = s.width;
                            ctx.beginPath();
                            ctx.moveTo(s.x1, s.y1);
                            ctx.lineTo(s.x2, s.y2);
                            ctx.stroke();
                        }
                        ctx.restore();
                    }
                }
            }

            // Rain streaks (slate blue on daylight sky in Rainy, cool silver-blue in Storm)
            ctx.lineCap = "round";
            ctx.lineWidth = storm ? 1 : 0.9;
            const rgb = storm ? "182, 204, 244" : "34, 68, 102";

            for (let i = 0; i < drops.length; i++) {
                const d = drops[i];
                d.x += d.vx * dt;
                d.y += d.vy * dt;

                if (d.y > height + 30) {
                    d.y = -d.len - Math.random() * 40;
                    d.x = Math.random() * (width + 140);
                }
                if (d.x < -40) {
                    d.x = width + Math.random() * 60;
                }

                ctx.strokeStyle = `rgba(${rgb}, ${d.alpha})`;
                ctx.beginPath();
                ctx.moveTo(d.x, d.y);
                ctx.lineTo(d.x + d.vx * 2.2, d.y + d.len);
                ctx.stroke();
            }

            rafId = requestAnimationFrame(tick);
        };

        rafId = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener("resize", resize);
        };
    }, [storm]);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="fixed inset-0 pointer-events-none"
        />
    );
}

export function AmbienceBackdrop() {
    const { resolvedAmbience, ambientEffects, isMobile, isLoaded } = useTheme();
    const prefersReducedMotion = useReducedMotion();

    if (!isLoaded || isMobile) {
        return null;
    }

    const showEffects = ambientEffects && !prefersReducedMotion;

    return (
        <>
            {showEffects && (
                <div
                    aria-hidden="true"
                    className="hidden md:block fixed inset-0 z-0 pointer-events-none overflow-hidden"
                >
                    <AnimatePresence mode="wait">
                        {resolvedAmbience === "rainy" && (
                            <motion.div
                                key="rainy-fx"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.45 }}
                                className="absolute inset-0"
                            >
                                {/* Overcast rainy sky light gradient */}
                                <div
                                    className="absolute inset-0"
                                    style={{
                                        background:
                                            "radial-gradient(ellipse 90% 48% at 50% 0%, rgba(255, 255, 255, 0.34), rgba(145, 178, 210, 0.14) 55%, transparent 80%)",
                                    }}
                                />
                                <RainAndStormCanvas storm={false} />
                            </motion.div>
                        )}

                        {resolvedAmbience === "thunderstorm" && (
                            <motion.div
                                key="storm-fx"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.45 }}
                                className="absolute inset-0"
                            >
                                {/* Heavy cloud darkness with faint blue light filtering through */}
                                <motion.div
                                    animate={{
                                        opacity: [0.8, 1, 0.85, 0.8],
                                    }}
                                    transition={{
                                        duration: 14,
                                        repeat: Infinity,
                                        ease: "easeInOut",
                                    }}
                                    className="absolute inset-0"
                                    style={{
                                        background:
                                            "radial-gradient(ellipse 75% 42% at 32% 0%, rgba(44, 74, 146, 0.2), transparent 70%), radial-gradient(ellipse 65% 38% at 76% 4%, rgba(72, 108, 186, 0.13), transparent 72%)",
                                    }}
                                />
                                <RainAndStormCanvas storm={true} />
                            </motion.div>
                        )}

                        {resolvedAmbience === "sunny" && (
                            <motion.div
                                key="sunny-fx"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.55 }}
                                className="absolute inset-0"
                            >
                                <motion.div
                                    animate={{
                                        scale: [1, 1.07, 1],
                                        opacity: [0.78, 1, 0.78],
                                    }}
                                    transition={{
                                        duration: 11,
                                        repeat: Infinity,
                                        ease: "easeInOut",
                                    }}
                                    className="absolute -top-28 -right-24 w-[620px] h-[520px] rounded-full"
                                    style={{
                                        background:
                                            "radial-gradient(circle, rgba(245, 198, 102, 0.16) 0%, rgba(252, 224, 152, 0.08) 42%, transparent 72%)",
                                    }}
                                />
                                <div
                                    className="absolute inset-0"
                                    style={{
                                        background:
                                            "linear-gradient(125deg, rgba(255, 228, 168, 0.05) 0%, transparent 48%)",
                                    }}
                                />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}

            {resolvedAmbience === "christmas" && (
                <ChristmasBackdrop effectsEnabled={showEffects} />
            )}
        </>
    );
}
