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
    splashed: boolean;
}

interface SplashRipple {
    x: number;
    y: number;
    rx: number;
    maxRx: number;
    age: number;
    maxAge: number;
    alpha: number;
}

interface SplashDroplet {
    x: number;
    y: number;
    vx: number;
    vy: number;
    gravity: number;
    radius: number;
    age: number;
    maxAge: number;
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

        const ripples: SplashRipple[] = [];
        const splashDrops: SplashDroplet[] = [];

        const resize = () => {
            const prevHeight = height;
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            if (prevHeight !== height) {
                ripples.length = 0;
                splashDrops.length = 0;
            }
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
            alpha: storm ? 0.055 + Math.random() * 0.1 : 0.075 + Math.random() * 0.1,
            splashed: false,
        }));

        const spawnSplash = (impactX: number, dropAlpha: number, windVx: number) => {
            const groundY = height - 2;
            if (ripples.length < 120) {
                ripples.push({
                    x: impactX,
                    y: groundY,
                    rx: 1.4,
                    maxRx: storm ? 7.5 + Math.random() * 8.5 : 5.5 + Math.random() * 5.5,
                    age: 0,
                    maxAge: storm ? 16 + Math.random() * 7 : 18 + Math.random() * 8,
                    alpha: Math.min(0.42, dropAlpha * (storm ? 2.9 : 2.7)),
                });
            }

            if (splashDrops.length >= 300) return;

            const dropletCount = storm
                ? Math.random() < 0.45
                    ? 4
                    : 3
                : Math.random() < 0.45
                  ? 3
                  : 2;
            const baseAlpha = Math.min(0.5, dropAlpha * (storm ? 3.2 : 3.0));
            const gravity = storm ? 0.18 : 0.15;

            for (let j = 0; j < dropletCount; j++) {
                let vx: number;
                if (j === 0) {
                    vx = -(0.45 + Math.random() * (storm ? 1.15 : 0.8)) + windVx * 0.15;
                } else if (j === 1) {
                    vx = 0.45 + Math.random() * (storm ? 1.15 : 0.8) + windVx * 0.15;
                } else {
                    vx = (Math.random() - 0.5) * (storm ? 1.8 : 0.9) + windVx * 0.18;
                }

                const vy = storm
                    ? -(1.6 + Math.random() * 2.15)
                    : -(1.25 + Math.random() * 1.55);

                splashDrops.push({
                    x: impactX + (Math.random() - 0.5) * 2,
                    y: groundY,
                    vx,
                    vy,
                    gravity,
                    radius: storm
                        ? 0.85 + Math.random() * 0.65
                        : 0.75 + Math.random() * 0.55,
                    age: 0,
                    maxAge: storm ? 16 + Math.random() * 11 : 15 + Math.random() * 10,
                    alpha: baseAlpha * (0.75 + Math.random() * 0.35),
                });
            }
        };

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
            let lightningIntensity = 0;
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
                        lightningIntensity = intensity;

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

            // Rain streaks (slate blue on overcast sky in Rainy, cool silver-blue in Storm)
            ctx.lineCap = "round";
            ctx.lineWidth = storm ? 1 : 0.9;
            const rgb = storm ? "182, 204, 244" : "34, 68, 102";

            for (let i = 0; i < drops.length; i++) {
                const d = drops[i];
                d.x += d.vx * dt;
                d.y += d.vy * dt;

                if (d.x < -40) {
                    d.x = width + Math.random() * 60;
                }

                const tipY = d.y + d.len;
                if (tipY >= height) {
                    const aboveRatio = Math.max(0, Math.min(1, (height - d.y) / d.len));
                    const impactX = d.x + d.vx * 2.2 * aboveRatio;

                    if (!d.splashed && d.y < height + d.vy * 3) {
                        d.splashed = true;
                        if (impactX >= -10 && impactX <= width + 10) {
                            spawnSplash(impactX, d.alpha, d.vx);
                        }
                    }

                    if (d.y < height) {
                        ctx.strokeStyle = `rgba(${rgb}, ${d.alpha})`;
                        ctx.beginPath();
                        ctx.moveTo(d.x, d.y);
                        ctx.lineTo(impactX, height);
                        ctx.stroke();
                    } else {
                        d.y = -d.len - Math.random() * 40;
                        d.x = Math.random() * (width + 140);
                        d.splashed = false;
                    }
                    continue;
                }

                ctx.strokeStyle = `rgba(${rgb}, ${d.alpha})`;
                ctx.beginPath();
                ctx.moveTo(d.x, d.y);
                ctx.lineTo(d.x + d.vx * 2.2, tipY);
                ctx.stroke();
            }

            // Ground splash ripples and airborne rebound droplets at bottom of viewport
            const flashBoost = storm ? 1 + lightningIntensity * 0.45 : 1;

            ctx.lineWidth = storm ? 0.95 : 0.85;
            for (let i = ripples.length - 1; i >= 0; i--) {
                const r = ripples[i];
                r.age += dt;
                if (r.age >= r.maxAge) {
                    ripples[i] = ripples[ripples.length - 1];
                    ripples.pop();
                    continue;
                }

                const t = r.age / r.maxAge;
                const easeOut = 1 - Math.pow(1 - t, 2);
                const rx = r.rx + (r.maxRx - r.rx) * easeOut;
                const ry = Math.max(0.75, rx * 0.28);
                const alpha = Math.min(0.65, r.alpha * (1 - t) * flashBoost);

                ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.ellipse(r.x, r.y, rx, ry, 0, 0, Math.PI * 2);
                ctx.stroke();

                if (t < 0.28) {
                    const spikeH = (storm ? 6.5 : 4.5) * Math.sin((t / 0.28) * Math.PI);
                    ctx.beginPath();
                    ctx.moveTo(r.x, r.y);
                    ctx.lineTo(r.x, r.y - spikeH);
                    ctx.stroke();
                }
            }

            for (let i = splashDrops.length - 1; i >= 0; i--) {
                const p = splashDrops[i];
                p.x += p.vx * dt;
                p.vy += p.gravity * dt;
                p.y += p.vy * dt;
                p.age += dt;

                if (p.age >= p.maxAge || (p.vy > 0 && p.y >= height - 0.5)) {
                    splashDrops[i] = splashDrops[splashDrops.length - 1];
                    splashDrops.pop();
                    continue;
                }

                const lifeFrac = p.age / p.maxAge;
                const alpha = Math.min(
                    0.7,
                    p.alpha * Math.pow(1 - lifeFrac, 1.15) * flashBoost
                );

                ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.65).toFixed(3)})`;
                ctx.lineWidth = p.radius * 1.15;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(p.x - p.vx * 1.1, p.y - p.vy * 1.1);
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
                                            "radial-gradient(ellipse 90% 48% at 50% 0%, rgba(226, 238, 249, 0.2), rgba(124, 162, 198, 0.16) 55%, transparent 82%)",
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
                                {/* Soft radial sunlight spreading from upper-right */}
                                <div
                                    className="absolute inset-0"
                                    style={{
                                        background:
                                            "radial-gradient(ellipse 85% 75% at 92% 4%, rgba(250, 214, 124, 0.22) 0%, rgba(252, 228, 160, 0.1) 38%, transparent 78%)",
                                    }}
                                />
                                <motion.div
                                    animate={{
                                        scale: [1, 1.07, 1],
                                        opacity: [0.82, 1, 0.82],
                                    }}
                                    transition={{
                                        duration: 11,
                                        repeat: Infinity,
                                        ease: "easeInOut",
                                    }}
                                    className="absolute -top-28 -right-24 w-[660px] h-[580px] rounded-full"
                                    style={{
                                        background:
                                            "radial-gradient(circle at 68% 32%, rgba(255, 252, 236, 0.72) 0%, rgba(252, 224, 146, 0.28) 28%, rgba(248, 206, 114, 0.1) 54%, transparent 78%)",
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
