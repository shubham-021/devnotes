"use client";

import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { useTheme } from "@/lib/theme-context";
import {
    startSantaJingleSession,
    unlockChristmasAudio,
    type SantaAudioSession,
} from "@/lib/christmas-audio";
import {
    BROOM_SPRITE,
    GIFT_BOX_BLUE,
    GIFT_BOX_RED,
    LAMP_HEAD_SPRITE,
    PARACHUTE_GIFT_BLUE,
    PARACHUTE_GIFT_RED,
    REINDEER_FRAME_A,
    REINDEER_FRAME_B,
    REINDEER_REAR_A,
    REINDEER_REAR_B,
    SLEIGH_SPRITE,
    TREE_LIGHTS,
    TREE_SPRITE,
    drawPixelSprite,
    type PixelSprite,
} from "@/lib/christmas-sprites";

const PIXEL = 3; // Unified virtual pixel size (3x3 CSS px)
const SNOWBANK_COOLDOWN_MS = 750;
const GRAFFITI_MAX_ROWS = 92; // 276px max drop so it visibly clears expanded header bars
const SLEIGH_ARC_OFFSET = -17 * PIXEL;
const REAR_ARC_OFFSET = 5.5 * PIXEL;
const LEAD_ARC_OFFSET = 22.5 * PIXEL;

interface Snowflake {
    x: number;
    y: number;
    vx: number;
    vy: number;
    phase: number;
    freq: number;
    kind: "dot" | "cross";
    color: string;
    alpha: number;
}

interface DustParticle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    color: string;
    canSettle: boolean;
    size: number;
}

interface SparkleMote {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    color: string;
}

interface BankGlint {
    col: number;
    rowOffset: number;
    life: number;
    maxLife: number;
    color: string;
}

interface TwinkleStar {
    x: number;
    y: number;
    phase: number;
    speed: number;
    color: string;
}

interface ParachuteDrop {
    x: number;
    y: number;
    age: number;
    phase: number;
    isRed: boolean;
}

interface TreeGift {
    x: number;
    isRed: boolean;
    age: number;
    maxAge: number;
}

interface Point2D {
    x: number;
    y: number;
}

interface SplineSampler {
    totalLength: number;
    sampleAtDist: (dist: number) => {
        x: number;
        y: number;
        dx: number;
        dy: number;
    };
}

interface SantaFlight {
    cx: number;
    y: number;
    dir: 1 | -1;
    phase: "approach" | "stopped" | "depart";
    phaseElapsed: number;
    approachDuration: number;
    stopDuration: number;
    departDuration: number;
    approachSpline: SplineSampler;
    departSpline: SplineSampler | null;
    landX: number;
    landY: number;
    exitRight: boolean;
    treeGiftDropped: boolean;
    skyGiftDropped: boolean;
    dropTriggerRatio: number;
    lastTrailAt: number;
    isPreview: boolean;
    audio: SantaAudioSession;
}

function clamp(val: number, min: number, max: number) {
    return Math.max(min, Math.min(max, val));
}

function randomSantaDelayMs() {
    // 75s to 120s (1–2 min)
    return 75_000 + Math.random() * 45_000;
}

function mulberry32(seed: number) {
    let t = seed >>> 0;
    return () => {
        t += 0x6d2b79f5;
        let r = Math.imul(t ^ (t >>> 15), 1 | t);
        r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
        return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
}

/**
 * Generates a static offscreen canvas for the weathered top pixel graffiti:
 * dense/clustered blue & red pixel collections along the left & right sides,
 * randomly interleaved blue+red pixels across the center, and an uneven eroded bottom edge.
 */
function buildGraffitiCanvas(
    width: number,
    dpr: number
): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    const vCols = Math.ceil(width / PIXEL);
    const maxRows = GRAFFITI_MAX_ROWS;
    const canvasHeight = maxRows * PIXEL;

    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(canvasHeight * dpr));

    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    const rng = mulberry32(20261225);
    const blues = ["#1e3a8a", "#1d4ed8", "#2563eb", "#3b82f6", "#60a5fa"];
    const reds = ["#7f1d1d", "#991b1b", "#b91c1c", "#dc2626", "#ef4444"];

    for (let c = 0; c < vCols; c++) {
        const u = vCols > 1 ? c / (vCols - 1) : 0.5;
        const edgeProximity = Math.max(0, 1 - Math.min(u, 1 - u) / 0.27);
        const sideBoost = Math.pow(edgeProximity, 1.3);

        // Uneven ragged bottom boundary tall enough to extend below expanded top nav bars
        const wave =
            Math.sin(c * 0.068) * 8.0 +
            Math.sin(c * 0.19 + 1.4) * 5.5 +
            Math.cos(c * 0.47 + 0.5) * 3.5;
        const dripBoost = rng() < 0.09 ? 5 + rng() * 11 : 0;
        const bottomRow = clamp(
            Math.round(48 + sideBoost * 28 + wave + dripBoost),
            28,
            maxRows - 2
        );

        // Smooth transition from clustered side collections (0..0.24 & 0.76..1) to random mix in center
        const sideStrength = clamp((edgeProximity - 0.15) / 0.65, 0, 1);

        for (let r = 0; r < bottomRow; r++) {
            const depthRatio = r / bottomRow;

            // Patchy spray erosion voids so it looks like remnants of old graffiti
            const patchField =
                Math.sin(c * 0.16 + r * 0.19) * 0.5 +
                Math.cos(c * 0.09 - r * 0.15) * 0.5;
            const survival =
                (1.02 - depthRatio * 0.88) * (0.68 + patchField * 0.34);

            if (rng() > survival) continue;

            // Side collections: distinct clusters of blue pixels and red pixels;
            // Center: random blue + red pixels mixed together
            const clusterField =
                Math.sin(c * 0.14 + r * 0.17 + (u > 0.5 ? 2.1 : 0)) +
                Math.cos(c * 0.08 - r * 0.13) * 0.75;
            const useClustered = rng() < sideStrength;
            const isBlue = useClustered
                ? clusterField >= (u < 0.5 ? -0.15 : 0.15)
                : rng() < 0.5;

            const palette = isBlue ? blues : reds;
            const shadeIdx = Math.min(
                palette.length - 1,
                Math.floor(rng() * palette.length)
            );

            // Muted weathered opacity, fading softly near the bottom fringe
            const baseAlpha = 0.11 + rng() * 0.26;
            const fringeFade = depthRatio > 0.72 ? 1 - (depthRatio - 0.72) * 1.9 : 1;
            const alpha = clamp(baseAlpha * fringeFade, 0.05, 0.38);

            ctx.globalAlpha = alpha;
            ctx.fillStyle = palette[shadeIdx];
            ctx.fillRect(c * PIXEL, r * PIXEL, PIXEL, PIXEL);
        }

        // Occasional lonely faded paint specks below the ragged edge
        if (rng() < 0.22) {
            const strayRow = bottomRow + 1 + Math.floor(rng() * 5);
            if (strayRow < maxRows) {
                const isBlue = rng() < 0.5;
                ctx.globalAlpha = 0.08 + rng() * 0.14;
                ctx.fillStyle = isBlue ? blues[2] : reds[2];
                ctx.fillRect(c * PIXEL, strayRow * PIXEL, PIXEL, PIXEL);
            }
        }
    }

    ctx.globalAlpha = 1;
    return canvas;
}

/**
 * Builds an uneven real-world snow drift profile (height cap + deposit weight per column)
 * scaled by the user's height and horizontal spread settings.
 */
function buildDriftProfile(
    cols: number,
    width: number,
    treeCol: number,
    lampCol: number,
    snowHeightPx: number,
    snowSpreadPct: number
) {
    const driftCap = new Float32Array(cols);
    const depositBias = new Float32Array(cols);
    const maxRows = snowHeightPx / PIXEL;

    if (maxRows <= 0 || snowSpreadPct <= 0) {
        return { driftCap, depositBias };
    }

    const baseScale = maxRows / 18;
    const halfWidth = width * 0.5;
    const reachX = halfWidth * (snowSpreadPct / 100);
    const fullCoverage = snowSpreadPct >= 100;
    const feather = fullCoverage
        ? 0
        : Math.min(54, reachX * 0.5, Math.max(0, (halfWidth - reachX) * 1.6));

    for (let c = 0; c < cols; c++) {
        let spreadMask = 1;
        if (!fullCoverage) {
            const px = (c + 0.5) * PIXEL;
            const edgeDist = Math.min(px, width - px);
            const edgeWobble =
                (Math.sin(c * 0.14 + 0.5) * 5 + Math.cos(c * 0.31) * 3) *
                Math.min(1, feather / 24);
            const innerStart = Math.max(0, reachX - feather * 0.75 + edgeWobble);
            const outerEnd = Math.min(
                halfWidth,
                reachX + feather * 0.25 + edgeWobble
            );
            if (edgeDist >= outerEnd) {
                spreadMask = 0;
            } else if (edgeDist > innerStart) {
                const t = (edgeDist - innerStart) / Math.max(1, outerEnd - innerStart);
                spreadMask = 1 - t * t * (3 - 2 * t);
            }
        }

        if (spreadMask <= 0.01) {
            driftCap[c] = 0;
            depositBias[c] = 0;
            continue;
        }

        const macro =
            Math.sin(c * 0.023 + 0.6) * 3.4 +
            Math.sin(c * 0.061 + 2.1) * 2.3 +
            Math.cos(c * 0.135 + 0.4) * 1.4;

        // Subtle deeper drifts sheltered around the tree and lamp post
        const treeShelter = Math.exp(-Math.pow((c - treeCol) / 22, 2)) * 3.8;
        const lampShelter = Math.exp(-Math.pow((c - lampCol) / 18, 2)) * 3.2;

        const baseCap = clamp(
            (9.5 + macro + treeShelter + lampShelter) * baseScale,
            Math.min(maxRows, Math.max(1.0, 4.0 * baseScale)),
            maxRows
        );
        const cap = baseCap * spreadMask;
        driftCap[c] = cap < 0.35 ? 0 : cap;
        depositBias[c] =
            driftCap[c] > 0
                ? clamp(0.65 + (baseCap / Math.max(1, maxRows)) * 0.85, 0.6, 1.5)
                : 0;
    }

    return { driftCap, depositBias };
}

function drawPixelLine(
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number
) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / PIXEL));
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = Math.round((x0 + (x1 - x0) * t) / PIXEL) * PIXEL;
        const py = Math.round((y0 + (y1 - y0) * t) / PIXEL) * PIXEL;
        ctx.fillRect(px, py, PIXEL, PIXEL);
    }
}

function getTreeOrigin(width: number, height: number) {
    const treeX = Math.round(clamp(width * 0.042, 18, 68) / PIXEL) * PIXEL;
    const treeWidth = TREE_SPRITE[0].length * PIXEL;
    const treeHeight = TREE_SPRITE.length * PIXEL;
    const treeY = height - treeHeight;
    return { treeX, treeY, treeWidth, treeHeight };
}

function drawChristmasTree(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    now: number
) {
    const { treeX, treeY } = getTreeOrigin(width, height);

    // Gentle star glow at top of the tree
    const starX = treeX + 10.5 * PIXEL;
    const starY = treeY + 1.5 * PIXEL;
    const starGlow = ctx.createRadialGradient(starX, starY, 1, starX, starY, 34);
    starGlow.addColorStop(0, "rgba(253, 224, 71, 0.18)");
    starGlow.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = starGlow;
    ctx.fillRect(starX - 34, starY - 34, 68, 68);

    drawPixelSprite(ctx, TREE_SPRITE, treeX, treeY, PIXEL);

    // Twinkling red & blue pixel ornaments
    for (let i = 0; i < TREE_LIGHTS.length; i++) {
        const l = TREE_LIGHTS[i];
        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * 0.0032 + l.phase));
        ctx.globalAlpha = pulse;
        ctx.fillStyle = l.color;
        ctx.fillRect(treeX + l.col * PIXEL, treeY + l.row * PIXEL, PIXEL, PIXEL);
    }
    ctx.globalAlpha = 1;
}

function evalCatmullRomSegment(
    p0: Point2D,
    p1: Point2D,
    p2: Point2D,
    p3: Point2D,
    u: number
): Point2D {
    const d01 = Math.sqrt(Math.max(1e-4, Math.hypot(p1.x - p0.x, p1.y - p0.y)));
    const d12 = Math.sqrt(Math.max(1e-4, Math.hypot(p2.x - p1.x, p2.y - p1.y)));
    const d23 = Math.sqrt(Math.max(1e-4, Math.hypot(p3.x - p2.x, p3.y - p2.y)));

    const t0 = 0;
    const t1 = t0 + d01;
    const t2 = t1 + d12;
    const t3 = t2 + d23;
    const t = t1 + clamp(u, 0, 1) * (t2 - t1);

    const lerpPt = (a: Point2D, b: Point2D, ta: number, tb: number): Point2D => {
        const w = (t - ta) / Math.max(1e-5, tb - ta);
        return { x: a.x + (b.x - a.x) * w, y: a.y + (b.y - a.y) * w };
    };

    const a1 = lerpPt(p0, p1, t0, t1);
    const a2 = lerpPt(p1, p2, t1, t2);
    const a3 = lerpPt(p2, p3, t2, t3);
    const b1 = lerpPt(a1, a2, t0, t2);
    const b2 = lerpPt(a2, a3, t1, t3);
    return lerpPt(b1, b2, t1, t2);
}

/** Centripetal Catmull-Rom evaluation (alpha = 0.5) to prevent cusps or pinch jerks on turns. */
function evalCatmullRom(points: Point2D[], t: number): Point2D {
    const n = points.length;
    if (n === 0) return { x: 0, y: 0 };
    if (n === 1) return points[0];

    const segs = n - 1;
    const scaled = clamp(t, 0, 1) * segs;
    const i = Math.min(segs - 1, Math.floor(scaled));
    const u = scaled - i;

    const p1 = points[i];
    const p2 = points[i + 1];
    const p0 = i > 0 ? points[i - 1] : { x: 2 * p1.x - p2.x, y: 2 * p1.y - p2.y };
    const p3 =
        i + 2 < n ? points[i + 2] : { x: 2 * p2.x - p1.x, y: 2 * p2.y - p1.y };

    return evalCatmullRomSegment(p0, p1, p2, p3, u);
}

function buildSplineSampler(points: Point2D[], samples = 240): SplineSampler {
    const pts: Point2D[] = [];
    const cum: number[] = [0];
    let total = 0;

    for (let i = 0; i <= samples; i++) {
        const pt = evalCatmullRom(points, i / samples);
        pts.push(pt);
        if (i > 0) {
            total += Math.hypot(pt.x - pts[i - 1].x, pt.y - pts[i - 1].y);
            cum.push(total);
        }
    }

    const startSpan = Math.min(3, samples);
    const sdx = pts[startSpan].x - pts[0].x;
    const sdy = pts[startSpan].y - pts[0].y;
    const slen = Math.hypot(sdx, sdy) || 1;
    const startUx = sdx / slen;
    const startUy = sdy / slen;

    const endIdx = Math.max(0, samples - 3);
    const edx = pts[samples].x - pts[endIdx].x;
    const edy = pts[samples].y - pts[endIdx].y;
    const elen = Math.hypot(edx, edy) || 1;
    const endUx = edx / elen;
    const endUy = edy / elen;

    const pointAtDist = (d: number): Point2D => {
        if (d <= 0) {
            return { x: pts[0].x + startUx * d, y: pts[0].y + startUy * d };
        }
        if (d >= total) {
            return {
                x: pts[samples].x + endUx * (d - total),
                y: pts[samples].y + endUy * (d - total),
            };
        }
        let lo = 0;
        let hi = samples;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (cum[mid] < d) lo = mid + 1;
            else hi = mid;
        }
        const idx = clamp(lo, 1, samples);
        const segLen = Math.max(0.0001, cum[idx] - cum[idx - 1]);
        const frac = clamp((d - cum[idx - 1]) / segLen, 0, 1);
        const a = pts[idx - 1];
        const b = pts[idx];
        return {
            x: a.x + (b.x - a.x) * frac,
            y: a.y + (b.y - a.y) * frac,
        };
    };

    return {
        totalLength: Math.max(1, total),
        sampleAtDist(dist: number) {
            const pos = pointAtDist(dist);
            const pBack = pointAtDist(dist - 8);
            const pFwd = pointAtDist(dist + 8);
            return {
                x: pos.x,
                y: pos.y,
                dx: pFwd.x - pBack.x,
                dy: pFwd.y - pBack.y,
            };
        },
    };
}

function computePartPose(dx: number, dy: number) {
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    const raw = clamp(nx / 0.42, -1, 1);
    const eased = raw * (1.5 - 0.5 * raw * raw);
    const sign = eased >= 0 ? 1 : -1;
    const drawSx =
        Math.abs(eased) >= 0.995 ? sign : sign * Math.max(0.14, Math.abs(eased));
    const tilt = eased * ny * 0.4;
    return { drawSx, tilt };
}

function drawBankedSprite(
    ctx: CanvasRenderingContext2D,
    sprite: PixelSprite,
    cx: number,
    cy: number,
    drawSx: number,
    tilt: number,
    alpha: number
) {
    const w = sprite[0].length * PIXEL;
    const h = sprite.length * PIXEL;
    if (Math.abs(drawSx) >= 0.995 && Math.abs(tilt) < 0.015) {
        drawPixelSprite(ctx, sprite, cx - w * 0.5, cy - h * 0.5, PIXEL, {
            flipX: drawSx < 0,
            alpha,
        });
        return;
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.scale(drawSx, 1);
    drawPixelSprite(ctx, sprite, -w * 0.5, -h * 0.5, PIXEL, { alpha });
    ctx.restore();
}

function toWorldAnchor(
    cx: number,
    cy: number,
    lx: number,
    ly: number,
    drawSx: number,
    tilt: number
) {
    const sx = lx * drawSx;
    const c = Math.cos(tilt);
    const s = Math.sin(tilt);
    return {
        x: cx + sx * c - ly * s,
        y: cy + sx * s + ly * c,
    };
}

/** Cruise then smoothly ease to zero velocity at s=1. */
function easeCruiseOut(u: number, cruiseEnd = 0.72): number {
    const t = clamp(u, 0, 1);
    const v = 2 / (1 + cruiseEnd);
    if (t <= cruiseEnd) return v * t;
    const r = (t - cruiseEnd) / (1 - cruiseEnd);
    return v * cruiseEnd + 0.5 * v * (1 - cruiseEnd) * (2 * r - r * r);
}

/** Ease smoothly from zero velocity at s=0 into cruise speed. */
function easeInCruise(u: number, accelEnd = 0.28): number {
    const t = clamp(u, 0, 1);
    const v = 2 / (2 - accelEnd);
    if (t <= accelEnd) {
        const r = t / accelEnd;
        return 0.5 * v * accelEnd * r * r;
    }
    return 0.5 * v * accelEnd + v * (t - accelEnd);
}

function drawStreetLamp(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    now: number
): { lampX: number; lanternY: number } {
    const lampCenterX =
        Math.round((width - clamp(width * 0.055, 44, 92)) / PIXEL) * PIXEL;
    const postHeight = clamp(Math.round((height * 0.24) / PIXEL) * PIXEL, 150, 222);
    const headHeight = LAMP_HEAD_SPRITE.length * PIXEL;
    const headX = lampCenterX - 5 * PIXEL;
    const headY = height - postHeight - headHeight;
    const postTopY = headY + headHeight;
    const lanternX = lampCenterX + PIXEL * 0.5;
    const lanternY = headY + 6.5 * PIXEL;

    const breathe = 0.94 + 0.06 * Math.sin(now * 0.0013);

    // 1. Soft non-harsh downward yellow light beam (stretched radial gradient -> zero hard edges)
    ctx.save();
    ctx.translate(lanternX - 4, lanternY + 18);
    ctx.scale(1.0, 2.15);
    const beamRadius = Math.max(125, postHeight * 0.64);
    const beamGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, beamRadius);
    beamGrad.addColorStop(0, `rgba(253, 224, 71, ${(0.095 * breathe).toFixed(3)})`);
    beamGrad.addColorStop(0.32, `rgba(250, 204, 21, ${(0.045 * breathe).toFixed(3)})`);
    beamGrad.addColorStop(0.7, `rgba(234, 179, 8, ${(0.014 * breathe).toFixed(3)})`);
    beamGrad.addColorStop(1, "rgba(234, 179, 8, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.arc(0, 0, beamRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Soft circular halo right around the lantern panes
    const haloRadius = 72;
    const halo = ctx.createRadialGradient(
        lanternX,
        lanternY,
        2,
        lanternX,
        lanternY,
        haloRadius
    );
    halo.addColorStop(0, `rgba(254, 240, 138, ${(0.15 * breathe).toFixed(3)})`);
    halo.addColorStop(0.45, `rgba(253, 224, 71, ${(0.05 * breathe).toFixed(3)})`);
    halo.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(
        lanternX - haloRadius,
        lanternY - haloRadius,
        haloRadius * 2,
        haloRadius * 2
    );

    // 3. Pixel-art iron post & stepped pedestal base
    const postLeft = lampCenterX - PIXEL;
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(postLeft, postTopY, PIXEL, height - postTopY);
    ctx.fillStyle = "#334155";
    ctx.fillRect(postLeft + PIXEL, postTopY, PIXEL, height - postTopY);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(postLeft + PIXEL * 2, postTopY, PIXEL, height - postTopY);

    // Pedestal base
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(lampCenterX - 2 * PIXEL, height - 5 * PIXEL, 5 * PIXEL, 5 * PIXEL);
    ctx.fillStyle = "#334155";
    ctx.fillRect(lampCenterX - PIXEL, height - 5 * PIXEL, 3 * PIXEL, 5 * PIXEL);

    // 4. Pixel lantern head
    drawPixelSprite(ctx, LAMP_HEAD_SPRITE, headX, headY, PIXEL);

    return { lampX: lanternX, lanternY };
}

export function ChristmasBackdrop() {
    const {
        santaEnabled,
        bellsEnabled,
        snowFallingEnabled,
        snowHeight,
        snowSpread,
        santaPreviewNonce,
    } = useTheme();

    const skyCanvasRef = useRef<HTMLCanvasElement>(null);
    const bankCanvasRef = useRef<HTMLCanvasElement>(null);

    const prefsRef = useRef({
        santaEnabled,
        bellsEnabled,
        snowFallingEnabled,
        snowHeight,
        snowSpread,
    });
    const previewFnRef = useRef<(() => void) | null>(null);
    const lastHandledPreviewRef = useRef(santaPreviewNonce);

    useEffect(() => {
        prefsRef.current = {
            santaEnabled,
            bellsEnabled,
            snowFallingEnabled,
            snowHeight,
            snowSpread,
        };
    }, [santaEnabled, bellsEnabled, snowFallingEnabled, snowHeight, snowSpread]);

    useEffect(() => {
        if (santaPreviewNonce > lastHandledPreviewRef.current) {
            lastHandledPreviewRef.current = santaPreviewNonce;
            previewFnRef.current?.();
        }
    }, [santaPreviewNonce]);

    useEffect(() => {
        const skyCanvas = skyCanvasRef.current;
        const bankCanvas = bankCanvasRef.current;
        if (!skyCanvas || !bankCanvas) return;

        const skyCtx = skyCanvas.getContext("2d");
        const bankCtx = bankCanvas.getContext("2d");
        if (!skyCtx || !bankCtx) return;

        let width = window.innerWidth;
        let height = window.innerHeight;
        let cols = Math.ceil(width / PIXEL);
        let heightMap = new Float32Array(cols);
        let sweepCooldown = new Float64Array(cols);
        let driftCap = new Float32Array(cols);
        let depositBias = new Float32Array(cols);
        let graffitiCanvas: HTMLCanvasElement | null = null;

        const getSceneAnchors = (w: number) => {
            const treeCol = Math.round(clamp(w * 0.042, 18, 68) / PIXEL) + 10;
            const lampCol = Math.round((w - clamp(w * 0.055, 44, 92)) / PIXEL);
            return { treeCol, lampCol };
        };

        const starterRatioForCol = (col: number) =>
            0.3 + 0.16 * Math.sin(col * 0.09 + 0.7);

        const seedStarterSnow = (
            targetCols: number,
            cap: ArrayLike<number>
        ) => {
            const arr = new Float32Array(targetCols);
            for (let i = 0; i < targetCols; i++) {
                // Modest uneven starter dusting so snow visibly continues piling unevenly
                const c = cap[i];
                if (c <= 0.05) continue;
                const seeded = Math.max(c >= 1 ? 1.0 : 0.35, c * starterRatioForCol(i));
                arr[i] = Math.min(c, seeded);
            }
            return arr;
        };

        const configureCanvas = (
            canvas: HTMLCanvasElement,
            ctx: CanvasRenderingContext2D,
            w: number,
            h: number,
            dpr: number
        ) => {
            canvas.width = Math.floor(w * dpr);
            canvas.height = Math.floor(h * dpr);
            canvas.style.width = `${w}px`;
            canvas.style.height = `${h}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.imageSmoothingEnabled = false;
        };

        const initStars = (): TwinkleStar[] =>
            Array.from({ length: 34 }, () => ({
                x: Math.floor(Math.random() * Math.max(1, Math.floor(width / PIXEL))) * PIXEL,
                y:
                    Math.floor(
                        Math.random() * Math.max(1, Math.floor((height * 0.45) / PIXEL))
                    ) * PIXEL,
                phase: Math.random() * Math.PI * 2,
                speed: 0.7 + Math.random() * 1.4,
                color:
                    Math.random() < 0.22
                        ? "#60a5fa"
                        : Math.random() < 0.14
                          ? "#fca5a5"
                          : "#e2e8f0",
            }));

        let stars = initStars();

        const resize = () => {
            const prevMap = heightMap;
            const prevCols = cols;
            width = window.innerWidth;
            height = window.innerHeight;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);

            configureCanvas(skyCanvas, skyCtx, width, height, dpr);
            configureCanvas(bankCanvas, bankCtx, width, height, dpr);

            cols = Math.ceil(width / PIXEL);
            const nextMap = new Float32Array(cols);
            for (let i = 0; i < cols; i++) {
                const srcIdx = Math.min(
                    prevCols - 1,
                    Math.floor((i / Math.max(1, cols)) * prevCols)
                );
                nextMap[i] = prevMap[srcIdx] ?? 0;
            }
            heightMap = nextMap;
            sweepCooldown = new Float64Array(cols);

            const anchors = getSceneAnchors(width);
            const profile = buildDriftProfile(
                cols,
                width,
                anchors.treeCol,
                anchors.lampCol,
                prefsRef.current.snowHeight,
                prefsRef.current.snowSpread
            );
            driftCap = profile.driftCap;
            depositBias = profile.depositBias;
            for (let i = 0; i < cols; i++) {
                heightMap[i] = Math.min(driftCap[i], heightMap[i]);
            }
            graffitiCanvas = buildGraffitiCanvas(width, dpr);
            stars = initStars();
        };

        let appliedHeight = prefsRef.current.snowHeight;
        let appliedSpread = prefsRef.current.snowSpread;
        resize();
        if (appliedHeight > 0 && appliedSpread > 0) {
            heightMap = seedStarterSnow(cols, driftCap);
        }
        window.addEventListener("resize", resize);

        // Snowflakes scaled to viewport width so cleared spaces visibly re-collect unevenly
        const flakeCount = Math.round(clamp(width * 0.12, 115, 210));
        const makeFlake = (randomY: boolean): Snowflake => {
            const isHero = Math.random() < 0.16;
            const roll = Math.random();
            const color =
                roll < 0.68 ? "#f8fafc" : roll < 0.92 ? "#e2e8f0" : "#bae6fd";
            return {
                x: Math.random() * width,
                y: randomY ? Math.random() * height : -12 - Math.random() * 40,
                vx: (Math.random() - 0.5) * 0.35,
                vy: isHero ? 1.45 + Math.random() * 0.7 : 0.8 + Math.random() * 1.0,
                phase: Math.random() * Math.PI * 2,
                freq: 0.018 + Math.random() * 0.022,
                kind: isHero ? "cross" : "dot",
                color,
                alpha: isHero
                    ? 0.68 + Math.random() * 0.25
                    : 0.32 + Math.random() * 0.45,
            };
        };

        const flakes: Snowflake[] = Array.from({ length: flakeCount }, () =>
            makeFlake(true)
        );
        const dustParticles: DustParticle[] = [];
        const skySparkles: SparkleMote[] = [];
        const bankGlints: BankGlint[] = [];
        const giftDrops: ParachuteDrop[] = [];
        const treeGifts: TreeGift[] = [];

        // Pointer & Broom state
        const pointer = {
            x: -999,
            y: -999,
            vx: 0,
            vy: 0,
            angle: 0,
            facingRight: true,
            overInteractive: false,
            lastMoveAt: 0,
            broomActive: false,
        };

        const setBroomCursorClass = (active: boolean) => {
            if (pointer.broomActive === active) return;
            pointer.broomActive = active;
            document.documentElement.classList.toggle("christmas-broom-active", active);
        };

        const handleMouseMove = (e: MouseEvent) => {
            const now = performance.now();
            const dx = pointer.x < 0 ? 0 : e.clientX - pointer.x;
            const dy = pointer.y < 0 ? 0 : e.clientY - pointer.y;

            pointer.x = e.clientX;
            pointer.y = e.clientY;
            pointer.vx = pointer.vx * 0.45 + clamp(dx, -40, 40) * 0.55;
            pointer.vy = pointer.vy * 0.45 + clamp(dy, -40, 40) * 0.55;
            pointer.lastMoveAt = now;

            if (Math.abs(dx) > 1.2) {
                pointer.facingRight = dx > 0;
            }

            const target = e.target as HTMLElement | null;
            pointer.overInteractive = Boolean(
                target?.closest(
                    "a, button, input, select, textarea, label, [role='button'], [role='dialog'], header"
                )
            );
        };

        const clearPointer = () => {
            pointer.x = -999;
            pointer.y = -999;
            pointer.vx = 0;
            pointer.vy = 0;
            setBroomCursorClass(false);
        };

        const handleUserGesture = () => {
            if (prefsRef.current.bellsEnabled) {
                unlockChristmasAudio();
            }
        };

        window.addEventListener("mousemove", handleMouseMove, { passive: true });
        document.addEventListener("mouseleave", clearPointer);
        window.addEventListener("blur", clearPointer);
        window.addEventListener("pointerdown", handleUserGesture, { passive: true });
        window.addEventListener("keydown", handleUserGesture, { passive: true });

        // Santa wandering flight + tree stop state
        const TRAIN_HALF_WIDTH = 30 * PIXEL;
        let activeSanta: SantaFlight | null = null;
        let nextSantaAt = performance.now() + 3800;

        const buildDepartSpline = (
            landX: number,
            takeoffY: number,
            exitRight: boolean
        ) => {
            const startX = landX - LEAD_ARC_OFFSET;
            const takeoffLoop: Point2D[] = [
                { x: startX, y: takeoffY },
                { x: startX - 28, y: takeoffY - 12 },
                { x: startX - 52, y: takeoffY - 50 },
                { x: startX - 44, y: takeoffY - 102 },
                { x: startX - 4, y: takeoffY - 144 },
                { x: startX + 70, y: takeoffY - 168 },
            ];

            if (exitRight) {
                return buildSplineSampler([
                    ...takeoffLoop,
                    {
                        x: width * (0.44 + Math.random() * 0.14),
                        y: height * (0.34 + Math.random() * 0.14),
                    },
                    {
                        x: width * (0.72 + Math.random() * 0.12),
                        y: height * (0.2 + Math.random() * 0.14),
                    },
                    {
                        x: width + TRAIN_HALF_WIDTH + 75,
                        y: height * (0.14 + Math.random() * 0.14),
                    },
                ]);
            }

            const turnX = clamp(
                width * (0.58 + Math.random() * 0.1),
                startX + 200,
                width - 140
            );
            const turnMidY = clamp(
                height * (0.25 + Math.random() * 0.08),
                125,
                Math.max(150, takeoffY - 220)
            );
            const rY = clamp(height * 0.1, 68, 96);

            return buildSplineSampler([
                ...takeoffLoop,
                {
                    x: Math.min(turnX - 60, width * (0.4 + Math.random() * 0.08)),
                    y: (takeoffY - 168 + turnMidY + rY) * 0.52,
                },
                { x: turnX - 24, y: turnMidY + rY },
                { x: turnX + 46, y: turnMidY + rY * 0.45 },
                { x: turnX + 58, y: turnMidY },
                { x: turnX + 34, y: turnMidY - rY * 0.55 },
                { x: turnX - 36, y: turnMidY - rY },
                {
                    x: width * (0.26 + Math.random() * 0.1),
                    y: height * (0.14 + Math.random() * 0.08),
                },
                {
                    x: -TRAIN_HALF_WIDTH - 75,
                    y: height * (0.12 + Math.random() * 0.14),
                },
            ]);
        };

        const getCruiseSpeed = () => clamp(width * 0.068, 72, 112);

        const spawnSanta = (isPreview = false) => {
            if (activeSanta) {
                if (!isPreview) return;
                activeSanta.audio.stop();
                activeSanta = null;
            }

            const { treeX, treeWidth } = getTreeOrigin(width, height);
            const landX = clamp(
                treeX + treeWidth + TRAIN_HALF_WIDTH + 10,
                170,
                width * 0.44
            );
            const landCol = clamp(Math.floor(landX / PIXEL), 0, cols - 1);
            const snowAtLand =
                prefsRef.current.snowHeight > 0 && prefsRef.current.snowSpread > 0
                    ? heightMap[landCol] * PIXEL
                    : 0;
            const landY = height - snowAtLand - 14 * PIXEL;

            const enterFromRight = Math.random() < 0.55;
            const exitRight = Math.random() < 0.6;
            const glideInPoints: Point2D[] = [
                { x: landX + 190, y: Math.max(120, landY - 30) },
                { x: landX + 75, y: landY },
                { x: landX, y: landY },
            ];

            let approachPoints: Point2D[];
            if (enterFromRight) {
                const midX = Math.max(
                    landX + 270,
                    width * (0.46 + Math.random() * 0.14)
                );
                const upperRightX = Math.max(
                    midX + 140,
                    width * (0.72 + Math.random() * 0.1)
                );
                approachPoints = [
                    {
                        x: width + TRAIN_HALF_WIDTH + 75,
                        y: height * (0.15 + Math.random() * 0.16),
                    },
                    {
                        x: upperRightX,
                        y: height * (0.2 + Math.random() * 0.16),
                    },
                    {
                        x: midX,
                        y: height * (0.24 + Math.random() * 0.16),
                    },
                    ...glideInPoints,
                ];
            } else {
                const turnCenterY = clamp(
                    height * (0.28 + Math.random() * 0.1),
                    165,
                    Math.max(195, landY - 190)
                );
                const turnRadiusY = clamp(height * 0.13, 84, 128);
                const turnBaseX = clamp(
                    width * (0.64 + Math.random() * 0.12),
                    landX + 280,
                    width - 155
                );
                const turnApexX = Math.min(
                    width - 92,
                    turnBaseX + clamp(width * 0.08, 68, 112)
                );

                approachPoints = [
                    {
                        x: -TRAIN_HALF_WIDTH - 75,
                        y: height * (0.14 + Math.random() * 0.12),
                    },
                    {
                        x: Math.min(turnBaseX - 140, width * (0.34 + Math.random() * 0.1)),
                        y: height * (0.12 + Math.random() * 0.1),
                    },
                    { x: turnBaseX, y: turnCenterY - turnRadiusY },
                    { x: turnApexX - 18, y: turnCenterY - turnRadiusY * 0.52 },
                    { x: turnApexX, y: turnCenterY },
                    { x: turnApexX - 18, y: turnCenterY + turnRadiusY * 0.52 },
                    { x: turnBaseX - 30, y: turnCenterY + turnRadiusY },
                    ...glideInPoints,
                ];
            }

            const approachSpline = buildSplineSampler(approachPoints);
            const cruisePxPerSec = getCruiseSpeed();
            const approachSpan = approachSpline.totalLength + 25 * PIXEL;

            const audio = prefsRef.current.bellsEnabled
                ? startSantaJingleSession()
                : { updateSpatial: () => {}, stop: () => {} };

            activeSanta = {
                cx: approachPoints[0].x,
                y: approachPoints[0].y,
                dir: enterFromRight ? -1 : 1,
                phase: "approach",
                phaseElapsed: 0,
                approachDuration: clamp(
                    approachSpan / cruisePxPerSec,
                    10.0,
                    15.0
                ),
                stopDuration: 2.6,
                departDuration: 12.0,
                approachSpline,
                departSpline: null,
                landX,
                landY,
                exitRight,
                treeGiftDropped: false,
                skyGiftDropped: false,
                dropTriggerRatio: 0.28 + Math.random() * 0.36,
                lastTrailAt: 0,
                isPreview,
                audio,
            };
        };

        previewFnRef.current = () => {
            unlockChristmasAudio();
            spawnSanta(true);
            nextSantaAt = performance.now() + randomSantaDelayMs();
        };

        const hasNearbySnow = (centerCol: number, radiusCols: number) => {
            const start = Math.max(0, centerCol - radiusCols);
            const end = Math.min(cols - 1, centerCol + radiusCols);
            for (let c = start; c <= end; c++) {
                if (heightMap[c] >= 0.45) return true;
            }
            return false;
        };

        const spawnSparkleBurst = (cx: number, cy: number, count: number) => {
            const colors = ["#ef4444", "#60a5fa", "#bae6fd", "#f8fafc"];
            for (let i = 0; i < count; i++) {
                const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
                const spd = 0.7 + Math.random() * 1.9;
                skySparkles.push({
                    x: cx,
                    y: cy,
                    vx: Math.cos(angle) * spd,
                    vy: Math.sin(angle) * spd - 0.6,
                    life: 0,
                    maxLife: 24 + Math.random() * 18,
                    color: colors[i % colors.length],
                });
            }
        };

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

            skyCtx.clearRect(0, 0, width, height);
            bankCtx.clearRect(0, 0, width, height);

            // 1. Top weathered blue+red pixel graffiti remnant
            if (graffitiCanvas) {
                skyCtx.drawImage(
                    graffitiCanvas,
                    0,
                    0,
                    width,
                    GRAFFITI_MAX_ROWS * PIXEL
                );
            }

            // 2. Twinkling night stars
            for (let i = 0; i < stars.length; i++) {
                const st = stars[i];
                const alpha =
                    0.12 +
                    0.22 * (0.5 + 0.5 * Math.sin(now * 0.0016 * st.speed + st.phase));
                skyCtx.globalAlpha = alpha;
                skyCtx.fillStyle = st.color;
                skyCtx.fillRect(st.x, st.y, PIXEL, PIXEL);
            }
            skyCtx.globalAlpha = 1;

            // 3. Bottom-left small pixel Christmas tree & right-side street lamp
            drawChristmasTree(skyCtx, width, height, now);
            const lamp = drawStreetLamp(skyCtx, width, height, now);

            // 4. Santa flight scheduling & live snow preference sync
            const {
                santaEnabled: allowSanta,
                bellsEnabled: allowBells,
                snowFallingEnabled: allowFalling,
                snowHeight: allowHeight,
                snowSpread: allowSpread,
            } = prefsRef.current;
            const allowCollection = allowHeight > 0 && allowSpread > 0;

            if (allowHeight !== appliedHeight || allowSpread !== appliedSpread) {
                const prevHeight = appliedHeight;
                const prevSpread = appliedSpread;
                const prevCap = driftCap;
                appliedHeight = allowHeight;
                appliedSpread = allowSpread;

                const anchors = getSceneAnchors(width);
                const profile = buildDriftProfile(
                    cols,
                    width,
                    anchors.treeCol,
                    anchors.lampCol,
                    allowHeight,
                    allowSpread
                );
                driftCap = profile.driftCap;
                depositBias = profile.depositBias;

                if (!allowCollection) {
                    heightMap.fill(0);
                    bankGlints.length = 0;
                } else if (prevHeight <= 0 || prevSpread <= 0) {
                    heightMap = seedStarterSnow(cols, driftCap);
                } else {
                    const heightRatio = allowHeight / Math.max(1, prevHeight);
                    for (let c = 0; c < cols; c++) {
                        if (prevCap[c] <= 0.05 && driftCap[c] > 0.05) {
                            const seeded = Math.max(
                                driftCap[c] >= 1 ? 1.0 : 0.35,
                                driftCap[c] * starterRatioForCol(c)
                            );
                            heightMap[c] = Math.min(driftCap[c], seeded);
                        } else {
                            heightMap[c] = Math.min(
                                driftCap[c],
                                heightMap[c] * heightRatio
                            );
                        }
                    }
                }
            }

            if (!allowSanta && activeSanta && !activeSanta.isPreview) {
                activeSanta.audio.stop();
                activeSanta = null;
            }

            if (allowSanta && !activeSanta && now >= nextSantaAt) {
                spawnSanta(false);
                nextSantaAt = now + randomSantaDelayMs();
            }

            if (activeSanta) {
                const s = activeSanta;
                const dtSec = dt * 0.01667;
                s.phaseElapsed += dtSec;

                if (!allowBells) {
                    s.audio.stop();
                }

                let bobScale = 1;
                let pathFinished = false;
                let sleighSample = {
                    x: s.landX - SLEIGH_ARC_OFFSET,
                    y: s.y,
                    dx: -1,
                    dy: 0,
                };
                let rearSample = {
                    x: s.landX - REAR_ARC_OFFSET,
                    y: s.y,
                    dx: -1,
                    dy: 0,
                };
                let leadSample = {
                    x: s.landX - LEAD_ARC_OFFSET,
                    y: s.y,
                    dx: -1,
                    dy: 0,
                };

                if (s.phase === "approach") {
                    const u = clamp(s.phaseElapsed / s.approachDuration, 0, 1);
                    const eased = easeCruiseOut(u, 0.76);
                    const startDist = -25 * PIXEL;
                    const endDist = s.approachSpline.totalLength;
                    const dist = startDist + eased * (endDist - startDist);

                    const centerSample = s.approachSpline.sampleAtDist(dist);
                    sleighSample = s.approachSpline.sampleAtDist(
                        dist + SLEIGH_ARC_OFFSET
                    );
                    rearSample = s.approachSpline.sampleAtDist(
                        dist + REAR_ARC_OFFSET
                    );
                    leadSample = s.approachSpline.sampleAtDist(
                        dist + LEAD_ARC_OFFSET
                    );

                    s.cx = centerSample.x;
                    s.y = centerSample.y;
                    if (Math.abs(centerSample.dx) > 0.25) {
                        s.dir = centerSample.dx >= 0 ? 1 : -1;
                    }
                    bobScale = clamp((1 - u) * 2.8, 0, 1);

                    // Drop occasional parachute gift along his sky route
                    if (
                        !s.skyGiftDropped &&
                        u >= s.dropTriggerRatio &&
                        u < 0.72 &&
                        s.cx > 60 &&
                        s.cx < width - 60
                    ) {
                        s.skyGiftDropped = true;
                        giftDrops.push({
                            x: s.cx,
                            y: s.y + 10 * PIXEL,
                            age: 0,
                            phase: Math.random() * Math.PI * 2,
                            isRed: Math.random() < 0.5,
                        });
                    }

                    if (u >= 1) {
                        s.phase = "stopped";
                        s.phaseElapsed = 0;
                        s.dir = -1;
                        s.cx = s.landX;
                        s.y = s.landY;
                    }
                } else if (s.phase === "stopped") {
                    s.dir = -1;
                    s.cx = s.landX;
                    const landCol = clamp(Math.floor(s.landX / PIXEL), 0, cols - 1);
                    const snowAtLand = allowCollection
                        ? heightMap[landCol] * PIXEL
                        : 0;
                    s.y = height - snowAtLand - 14 * PIXEL;
                    bobScale = 0;

                    sleighSample = {
                        x: s.landX - SLEIGH_ARC_OFFSET,
                        y: s.y,
                        dx: -1,
                        dy: 0,
                    };
                    rearSample = {
                        x: s.landX - REAR_ARC_OFFSET,
                        y: s.y,
                        dx: -1,
                        dy: 0,
                    };
                    leadSample = {
                        x: s.landX - LEAD_ARC_OFFSET,
                        y: s.y,
                        dx: -1,
                        dy: 0,
                    };

                    if (!s.treeGiftDropped && s.phaseElapsed >= 0.85) {
                        s.treeGiftDropped = true;
                        const { treeX, treeWidth } = getTreeOrigin(width, height);
                        const giftX = treeX + treeWidth + 6 + (treeGifts.length % 2) * 18;
                        treeGifts.push({
                            x: giftX,
                            isRed: treeGifts.length % 2 === 0,
                            age: 0,
                            maxAge: 14,
                        });
                        if (treeGifts.length > 3) {
                            treeGifts.shift();
                        }
                        spawnSparkleBurst(giftX + 7, s.y + 11 * PIXEL, 7);
                    }

                    if (s.phaseElapsed >= s.stopDuration) {
                        s.departSpline = buildDepartSpline(s.landX, s.y, s.exitRight);
                        const departSpan = s.departSpline.totalLength + 50.5 * PIXEL;
                        s.departDuration = clamp(
                            departSpan / getCruiseSpeed(),
                            10.0,
                            15.0
                        );
                        s.phase = "depart";
                        s.phaseElapsed = 0;
                    }
                } else if (s.departSpline) {
                    const u = clamp(s.phaseElapsed / s.departDuration, 0, 1);
                    const eased = easeInCruise(u, 0.24);
                    const startDist = -LEAD_ARC_OFFSET;
                    const endDist = s.departSpline.totalLength + 28 * PIXEL;
                    const dist = startDist + eased * (endDist - startDist);

                    const centerSample = s.departSpline.sampleAtDist(dist);
                    sleighSample = s.departSpline.sampleAtDist(
                        dist + SLEIGH_ARC_OFFSET
                    );
                    rearSample = s.departSpline.sampleAtDist(
                        dist + REAR_ARC_OFFSET
                    );
                    leadSample = s.departSpline.sampleAtDist(
                        dist + LEAD_ARC_OFFSET
                    );

                    s.cx = centerSample.x;
                    s.y = centerSample.y;
                    if (Math.abs(centerSample.dx) > 0.25) {
                        s.dir = centerSample.dx >= 0 ? 1 : -1;
                    }
                    bobScale = clamp(u * 2.6, 0, 1);

                    if (u >= 1) {
                        pathFinished = true;
                    }
                }

                const bob = Math.sin(s.phaseElapsed * 1.9) * 6 * bobScale;
                const gallopToggle =
                    s.phase === "stopped"
                        ? true
                        : Math.floor(s.phaseElapsed * 4.8) % 2 === 0;

                const sleighCy = sleighSample.y + 7 * PIXEL + bob;
                const rearCy =
                    rearSample.y + 7.5 * PIXEL + bob + (gallopToggle ? 0 : PIXEL);
                const leadCy =
                    leadSample.y + 6.5 * PIXEL + bob + (gallopToggle ? PIXEL : 0);

                const sleighPose = computePartPose(sleighSample.dx, sleighSample.dy);
                const rearPose = computePartPose(rearSample.dx, rearSample.dy);
                const leadPose = computePartPose(leadSample.dx, leadSample.dy);

                const reinStart = toWorldAnchor(
                    sleighSample.x,
                    sleighCy,
                    12 * PIXEL,
                    -1 * PIXEL,
                    sleighPose.drawSx,
                    sleighPose.tilt
                );
                const reinMid = toWorldAnchor(
                    rearSample.x,
                    rearCy,
                    1.5 * PIXEL,
                    -1.5 * PIXEL,
                    rearPose.drawSx,
                    rearPose.tilt
                );
                const reinEnd = toWorldAnchor(
                    leadSample.x,
                    leadCy,
                    1.5 * PIXEL,
                    -1.5 * PIXEL,
                    leadPose.drawSx,
                    leadPose.tilt
                );

                skyCtx.fillStyle = "rgba(186, 230, 253, 0.55)";
                drawPixelLine(skyCtx, reinStart.x, reinStart.y, reinMid.x, reinMid.y);
                drawPixelLine(skyCtx, reinMid.x, reinMid.y, reinEnd.x, reinEnd.y);

                drawBankedSprite(
                    skyCtx,
                    SLEIGH_SPRITE,
                    sleighSample.x,
                    sleighCy,
                    sleighPose.drawSx,
                    sleighPose.tilt,
                    0.94
                );
                drawBankedSprite(
                    skyCtx,
                    gallopToggle ? REINDEER_REAR_A : REINDEER_REAR_B,
                    rearSample.x,
                    rearCy,
                    rearPose.drawSx,
                    rearPose.tilt,
                    0.94
                );
                drawBankedSprite(
                    skyCtx,
                    gallopToggle ? REINDEER_FRAME_A : REINDEER_FRAME_B,
                    leadSample.x,
                    leadCy,
                    leadPose.drawSx,
                    leadPose.tilt,
                    0.98
                );

                if (s.phase !== "stopped" && now - s.lastTrailAt > 65) {
                    s.lastTrailAt = now;
                    const wake = toWorldAnchor(
                        sleighSample.x,
                        sleighCy,
                        -11 * PIXEL,
                        5 * PIXEL,
                        sleighPose.drawSx,
                        sleighPose.tilt
                    );
                    const trailColors = ["#ef4444", "#60a5fa", "#bae6fd"];
                    skySparkles.push({
                        x: Math.round(wake.x / PIXEL) * PIXEL,
                        y: Math.round((wake.y + (Math.random() - 0.5) * 6) / PIXEL) * PIXEL,
                        vx: -Math.sign(sleighPose.drawSx || 1) * (0.25 + Math.random() * 0.4),
                        vy: 0.25 + Math.random() * 0.45,
                        life: 0,
                        maxLife: 32 + Math.random() * 20,
                        color:
                            trailColors[
                                Math.floor(Math.random() * trailColors.length)
                            ],
                    });
                }

                if (allowBells) {
                    const pan = clamp((s.cx / Math.max(1, width)) * 2 - 1, -0.9, 0.9);
                    const edgeFade = clamp(
                        Math.min(
                            (s.cx + TRAIN_HALF_WIDTH) / 220,
                            (width + TRAIN_HALF_WIDTH - s.cx) / 220
                        ),
                        0,
                        1
                    );
                    const stopQuiet = s.phase === "stopped" ? 0.14 : 1;
                    s.audio.updateSpatial(pan, edgeFade * stopQuiet);
                }

                if (pathFinished) {
                    s.audio.stop();
                    activeSanta = null;
                }
            }

            // Gifts left beside the tree by Santa
            for (let i = treeGifts.length - 1; i >= 0; i--) {
                const tg = treeGifts[i];
                tg.age += dt * 0.01667;
                if (tg.age >= tg.maxAge) {
                    treeGifts.splice(i, 1);
                    continue;
                }
                const fadeOut =
                    tg.age > tg.maxAge - 2.5 ? (tg.maxAge - tg.age) / 2.5 : 1;
                const gCol = clamp(Math.floor(tg.x / PIXEL), 0, cols - 1);
                const snowH = allowCollection ? heightMap[gCol] * PIXEL : 0;
                const gY = height - snowH - 5 * PIXEL;
                drawPixelSprite(
                    skyCtx,
                    tg.isRed ? GIFT_BOX_RED : GIFT_BOX_BLUE,
                    tg.x,
                    gY,
                    PIXEL,
                    { alpha: clamp(fadeOut, 0, 1) * 0.95 }
                );
            }

            // 5. Parachute gift drops
            for (let i = giftDrops.length - 1; i >= 0; i--) {
                const g = giftDrops[i];
                g.age += dt * 0.01667;
                g.x += Math.sin(g.age * 2.8 + g.phase) * 0.45 * dt;
                g.y += 1.15 * dt;

                const col = clamp(Math.floor(g.x / PIXEL), 0, cols - 1);
                const bankY = height - heightMap[col] * PIXEL;

                drawPixelSprite(
                    skyCtx,
                    g.isRed ? PARACHUTE_GIFT_RED : PARACHUTE_GIFT_BLUE,
                    g.x,
                    g.y,
                    2,
                    { alpha: 0.92 }
                );

                if (g.y + 18 >= bankY) {
                    spawnSparkleBurst(g.x + 7, bankY - 4, 8);
                    giftDrops.splice(i, 1);
                }
            }

            // 6. Sky sparkle motes
            for (let i = skySparkles.length - 1; i >= 0; i--) {
                const m = skySparkles[i];
                m.life += dt;
                m.x += m.vx * dt;
                m.y += m.vy * dt;
                const progress = m.life / m.maxLife;
                if (progress >= 1) {
                    skySparkles.splice(i, 1);
                    continue;
                }
                const steppedAlpha =
                    progress < 0.35 ? 0.9 : progress < 0.7 ? 0.55 : 0.25;
                skyCtx.globalAlpha = steppedAlpha;
                skyCtx.fillStyle = m.color;
                skyCtx.fillRect(
                    Math.round(m.x / PIXEL) * PIXEL,
                    Math.round(m.y / PIXEL) * PIXEL,
                    PIXEL,
                    PIXEL
                );
            }
            skyCtx.globalAlpha = 1;

            // 7. Falling pixel snow (catches warm yellow tint inside the lamp beam)
            if (allowFalling) {
                for (let i = 0; i < flakes.length; i++) {
                    const f = flakes[i];
                    f.phase += f.freq * dt;
                    f.x += (f.vx + Math.sin(f.phase) * 0.38) * dt;
                    f.y += f.vy * dt;

                    if (f.x < -12) f.x = width + 8;
                    if (f.x > width + 12) f.x = -8;

                    const col = clamp(Math.floor(f.x / PIXEL), 0, cols - 1);
                    const hasColumnSnow = allowCollection && driftCap[col] > 0.05;
                    const surfaceY = hasColumnSnow
                        ? height - heightMap[col] * PIXEL
                        : height + 8;

                    if (f.y >= surfaceY - PIXEL) {
                        if (hasColumnSnow && now >= sweepCooldown[col]) {
                            const baseAdd = f.kind === "cross" ? 1.1 : 0.72;
                            for (let dc = -1; dc <= 1; dc++) {
                                const tc = col + dc;
                                if (
                                    tc < 0 ||
                                    tc >= cols ||
                                    driftCap[tc] <= 0.05 ||
                                    now < sweepCooldown[tc]
                                )
                                    continue;
                                const spread = dc === 0 ? 1 : 0.45;
                                const add = baseAdd * spread * depositBias[tc];
                                heightMap[tc] = Math.min(
                                    driftCap[tc],
                                    heightMap[tc] + add
                                );
                            }
                        }
                        flakes[i] = makeFlake(false);
                        continue;
                    }

                    const sx = Math.round(f.x / PIXEL) * PIXEL;
                    const sy = Math.round(f.y / PIXEL) * PIXEL;
                    const inLampBeam =
                        f.y > lamp.lanternY - 12 &&
                        Math.abs(f.x - lamp.lampX) < 110;

                    skyCtx.globalAlpha = inLampBeam
                        ? Math.min(0.95, f.alpha + 0.14)
                        : f.alpha;
                    skyCtx.fillStyle = inLampBeam ? "#fef3c7" : f.color;

                    if (f.kind === "dot") {
                        skyCtx.fillRect(sx, sy, PIXEL, PIXEL);
                    } else {
                        skyCtx.fillRect(sx, sy - PIXEL, PIXEL, PIXEL * 3);
                        skyCtx.fillRect(sx - PIXEL, sy, PIXEL * 3, PIXEL);
                    }
                }
                skyCtx.globalAlpha = 1;
            }

            let broomShouldBeActive = false;

            if (!allowCollection) {
                heightMap.fill(0);
                bankGlints.length = 0;
                setBroomCursorClass(false);
            } else {
                // 8. Uneven natural snow relaxation (preserves mounds & valleys)
                for (let c = 0; c < cols; c++) {
                    if (driftCap[c] <= 0.05) {
                        heightMap[c] = 0;
                        continue;
                    }
                    const h = heightMap[c];
                    if (
                        c > 0 &&
                        driftCap[c - 1] > 0.05 &&
                        h - heightMap[c - 1] > 1.85
                    ) {
                        const transfer = (h - heightMap[c - 1]) * 0.22;
                        heightMap[c] -= transfer;
                        heightMap[c - 1] = Math.min(
                            driftCap[c - 1],
                            heightMap[c - 1] + transfer
                        );
                    }
                    if (
                        c < cols - 1 &&
                        driftCap[c + 1] > 0.05 &&
                        heightMap[c] - heightMap[c + 1] > 1.85
                    ) {
                        const transfer = (heightMap[c] - heightMap[c + 1]) * 0.22;
                        heightMap[c] -= transfer;
                        heightMap[c + 1] = Math.min(
                            driftCap[c + 1],
                            heightMap[c + 1] + transfer
                        );
                    }
                }

                // Cap-bound sublimation: only trims snow near/above its local drift cap so low/swept areas freely regrow
                const samples = Math.max(4, Math.floor(cols * 0.035));
                for (let s = 0; s < samples; s++) {
                    const col = Math.floor(Math.random() * cols);
                    const h = heightMap[col];
                    const cap = driftCap[col];
                    if (cap <= 0.05 || h < cap * 0.88) continue;

                    const excess = (h - cap * 0.88) / Math.max(1, cap * 0.12);
                    const meltAmount = 0.06 + excess * 0.28;
                    heightMap[col] = Math.max(0, h - meltAmount);

                    if (Math.random() < 0.28 && dustParticles.length < 220) {
                        const topY = height - Math.floor(h) * PIXEL;
                        dustParticles.push({
                            x: col * PIXEL,
                            y: topY,
                            vx: (Math.random() - 0.5) * 0.65,
                            vy: -0.22 - Math.random() * 0.45,
                            life: 0,
                            maxLife: 24 + Math.random() * 20,
                            color: Math.random() < 0.7 ? "#e2e8f0" : "#bae6fd",
                            canSettle: false,
                            size: PIXEL,
                        });
                    }
                }

                // Rare red & blue holiday glints inside the snowbank
                if (Math.random() < 0.12 && bankGlints.length < 18) {
                    const col = Math.floor(Math.random() * cols);
                    const rows = Math.floor(heightMap[col]);
                    if (rows >= 2) {
                        bankGlints.push({
                            col,
                            rowOffset: Math.floor(Math.random() * rows),
                            life: 0,
                            maxLife: 45 + Math.random() * 45,
                            color: Math.random() < 0.5 ? "#ef4444" : "#60a5fa",
                        });
                    }
                }

                // 9. Broom activation & directional sweeping physics (z-30 foreground)
                const moveStale = now - pointer.lastMoveAt > 45;
                const decay = Math.pow(moveStale ? 0.65 : 0.88, dt);
                pointer.vx *= decay;
                pointer.vy *= decay;
                if (Math.abs(pointer.vx) < 0.05) pointer.vx = 0;
                if (Math.abs(pointer.vy) < 0.05) pointer.vy = 0;

                const pointerInBottomBand =
                    pointer.x >= 0 &&
                    pointer.y >= height - (Math.max(12, allowHeight) + 36) &&
                    !pointer.overInteractive;
                const pointerCol = clamp(Math.floor(pointer.x / PIXEL), 0, cols - 1);
                broomShouldBeActive =
                    pointerInBottomBand &&
                    (hasNearbySnow(pointerCol, 24) || now - pointer.lastMoveAt < 350);

                setBroomCursorClass(broomShouldBeActive);

                if (broomShouldBeActive) {
                    const speed = Math.hypot(pointer.vx, pointer.vy);
                    const targetAngle = clamp(-pointer.vx * 0.032, -0.46, 0.46);
                    const angleBlend = 1 - Math.pow(0.72, dt);
                    pointer.angle += (targetAngle - pointer.angle) * angleBlend;

                    if (speed > 1.2) {
                        const sweepDir =
                            Math.abs(pointer.vx) > 0.6
                                ? Math.sign(pointer.vx)
                                : pointer.facingRight
                                  ? 1
                                  : -1;
                        const radiusCols = 7;

                        for (let dc = -radiusCols; dc <= radiusCols; dc++) {
                            const c = pointerCol + dc;
                            if (c < 0 || c >= cols) continue;

                            const h = heightMap[c];
                            if (h <= 0.05) continue;

                            const snowTopY = height - h * PIXEL;
                            if (pointer.y < snowTopY - 34) continue;

                            const weight = 1 - Math.abs(dc) / (radiusCols + 1);
                            const scoop = Math.min(
                                h,
                                weight * clamp(speed * 0.14, 0.4, 3.2)
                            );
                            if (scoop <= 0.05) continue;

                            heightMap[c] = Math.max(0, h - scoop);
                            sweepCooldown[c] = now + SNOWBANK_COOLDOWN_MS;

                            if (
                                dustParticles.length < 260 &&
                                Math.random() < 0.45 + weight * 0.45
                            ) {
                                const flingPower = clamp(speed * 0.34, 1.4, 8.5);
                                dustParticles.push({
                                    x: c * PIXEL,
                                    y: Math.min(
                                        height - PIXEL,
                                        Math.max(snowTopY, pointer.y - 4)
                                    ),
                                    vx:
                                        sweepDir *
                                            flingPower *
                                            (0.65 + Math.random() * 0.6) +
                                        (Math.random() - 0.5) * 1.1,
                                    vy:
                                        -0.9 -
                                        Math.min(3.4, flingPower * 0.35) -
                                        Math.random() * 1.6,
                                    life: 0,
                                    maxLife: 28 + Math.random() * 24,
                                    color:
                                        Math.random() < 0.75
                                            ? "#f8fafc"
                                            : Math.random() < 0.7
                                              ? "#dbeafe"
                                              : "#93c5fd",
                                    canSettle: Math.random() < 0.25,
                                    size: PIXEL,
                                });
                            }
                        }
                    }
                } else {
                    pointer.angle *= 0.75;
                }

                // 10. Render snowbank columns (z-30) with gentle warm reflection under lamp
                for (let c = 0; c < cols; c++) {
                    const rows = Math.floor(heightMap[c]);
                    if (rows <= 0) continue;

                    const px = c * PIXEL;
                    const topY = height - rows * PIXEL;
                    const distFromLamp = Math.abs(px - lamp.lampX);
                    const warmFactor = distFromLamp < 110 ? 1 - distFromLamp / 110 : 0;

                    if (rows > 2) {
                        bankCtx.fillStyle =
                            warmFactor > 0.25
                                ? "rgba(226, 232, 240, 0.9)"
                                : "rgba(191, 219, 254, 0.88)";
                        bankCtx.fillRect(px, topY + PIXEL, PIXEL, (rows - 1) * PIXEL);
                    } else if (rows === 2) {
                        bankCtx.fillStyle = "rgba(219, 234, 254, 0.9)";
                        bankCtx.fillRect(px, topY + PIXEL, PIXEL, PIXEL);
                    }

                    if (rows >= 3) {
                        bankCtx.fillStyle = "rgba(96, 165, 250, 0.28)";
                        bankCtx.fillRect(px, height - PIXEL, PIXEL, PIXEL);
                    }

                    bankCtx.fillStyle = warmFactor > 0.35 ? "#fefce8" : "#f8fafc";
                    bankCtx.fillRect(px, topY, PIXEL, PIXEL);

                    if (warmFactor > 0.1) {
                        bankCtx.fillStyle = `rgba(253, 224, 71, ${(warmFactor * 0.14).toFixed(3)})`;
                        bankCtx.fillRect(px, topY, PIXEL, rows * PIXEL);
                    }
                }

                // Render twinkling red/blue snowbank glints
                for (let i = bankGlints.length - 1; i >= 0; i--) {
                    const gl = bankGlints[i];
                    gl.life += dt;
                    const rows = Math.floor(heightMap[gl.col]);
                    if (gl.life >= gl.maxLife || gl.rowOffset >= rows) {
                        bankGlints.splice(i, 1);
                        continue;
                    }
                    const norm = gl.life / gl.maxLife;
                    const alpha = Math.sin(norm * Math.PI) * 0.65;
                    bankCtx.globalAlpha = alpha;
                    bankCtx.fillStyle = gl.color;
                    bankCtx.fillRect(
                        gl.col * PIXEL,
                        height - (gl.rowOffset + 1) * PIXEL,
                        PIXEL,
                        PIXEL
                    );
                }
                bankCtx.globalAlpha = 1;
            }

            // 11. Update & render broom dust + sublimation motes (z-30)
            for (let i = dustParticles.length - 1; i >= 0; i--) {
                const p = dustParticles[i];
                p.life += dt;
                p.vx *= Math.pow(0.95, dt);
                p.vy += (p.canSettle ? 0.17 : 0.045) * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;

                if (allowCollection && p.canSettle && p.vy > 0) {
                    const c = clamp(Math.floor(p.x / PIXEL), 0, cols - 1);
                    const surfY = height - heightMap[c] * PIXEL;
                    if (p.y >= surfY) {
                        if (now >= sweepCooldown[c]) {
                            heightMap[c] = Math.min(driftCap[c], heightMap[c] + 0.4);
                        }
                        dustParticles.splice(i, 1);
                        continue;
                    }
                }

                const progress = p.life / p.maxLife;
                if (progress >= 1 || p.y > height + 10) {
                    dustParticles.splice(i, 1);
                    continue;
                }

                bankCtx.globalAlpha = Math.max(0, 1 - progress) * 0.9;
                bankCtx.fillStyle = p.color;
                bankCtx.fillRect(
                    Math.round(p.x / PIXEL) * PIXEL,
                    Math.round(p.y / PIXEL) * PIXEL,
                    p.size,
                    p.size
                );
            }
            bankCtx.globalAlpha = 1;

            // 12. Draw dynamic tilted pixel broom cursor (z-30)
            if (broomShouldBeActive && pointer.x >= 0) {
                bankCtx.save();
                bankCtx.translate(pointer.x, pointer.y);
                bankCtx.rotate(pointer.angle);
                bankCtx.imageSmoothingEnabled = false;
                const flipBroom = pointer.facingRight;
                const offsetX = flipBroom ? -20 : -10;
                const offsetY = -24;
                drawPixelSprite(bankCtx, BROOM_SPRITE, offsetX, offsetY, PIXEL, {
                    flipX: flipBroom,
                });
                bankCtx.restore();
            }

            rafId = requestAnimationFrame(tick);
        };

        rafId = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(rafId);
            previewFnRef.current = null;
            if (activeSanta) {
                activeSanta.audio.stop();
                activeSanta = null;
            }
            setBroomCursorClass(false);
            window.removeEventListener("resize", resize);
            window.removeEventListener("mousemove", handleMouseMove);
            document.removeEventListener("mouseleave", clearPointer);
            window.removeEventListener("blur", clearPointer);
            window.removeEventListener("pointerdown", handleUserGesture);
            window.removeEventListener("keydown", handleUserGesture);
        };
    }, []);

    return (
        <>
            {/* Night sky layer behind reading content */}
            <motion.div
                key="christmas-sky-fx"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55 }}
                aria-hidden="true"
                className="hidden md:block fixed inset-0 z-0 pointer-events-none overflow-hidden"
            >
                <canvas ref={skyCanvasRef} className="fixed inset-0 pointer-events-none" />
            </motion.div>

            {/* Bottom uneven snowbank, directional dust, and broom overlay */}
            <motion.div
                key="christmas-bank-fx"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                aria-hidden="true"
                className="hidden md:block fixed inset-0 z-30 pointer-events-none overflow-hidden"
            >
                <canvas ref={bankCanvasRef} className="fixed inset-0 pointer-events-none" />
            </motion.div>
        </>
    );
}
