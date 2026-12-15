/**
 * Hand-crafted red & blue pixel-art sprites for the Christmas ambience.
 * Every sprite shares a single curated winter palette and draws onto the
 * integer virtual-pixel grid for crisp, unified pixel aesthetics.
 */

export const PIXEL_PALETTE: Record<string, string> = {
    // Reds (Santa, ribbons, sleigh hull, broom collar)
    R: "#ef4444",
    r: "#9f1239",
    P: "#fda4af",
    // Blues (ice trim, cobalt gifts, reindeer, broom handle)
    B: "#3b82f6",
    b: "#1e3a8a",
    C: "#60a5fa",
    I: "#bae6fd",
    // Snow, runners, broom bristles
    W: "#f8fafc",
    S: "#cbd5e1",
    s: "#64748b",
    // Pine tree, trunk, street lamp iron & warm yellow glass
    G: "#15803d",
    g: "#14532d",
    T: "#78350f",
    M: "#334155",
    m: "#1e293b",
    Y: "#fde047",
    y: "#f59e0b",
};

export type PixelSprite = readonly string[];

// 26 x 14 — Red & blue sleigh packed with gifts + Santa facing right
export const SLEIGH_SPRITE: PixelSprite = [
    "..........WW..............",
    "..........RRRR............",
    "...........RRRRRR.........",
    "...I.I.....WWWWWW.........",
    "..RRIRR.R..WWPPbR.........",
    "..IIIIIBRB.WWWWWW.........",
    "..RRIRRRRR.RRRRRRR........",
    "..rrIrrBRBRRRRRRRRR....II.",
    ".CRRRRRRRRRRRRRRRRRR..ICC.",
    ".CRRRIIIRRRRRIIIRRRR.ICC..",
    "..rrrrrrrrrrrrrrrrrCCC....",
    "....SS..........SS........",
    "I..SSSS........SSSS.....II",
    ".ISSSSSSSSSSSSSSSSSSSSSSI.",
];

// 15 x 11 — Reindeer gallop Frame A (stride open), facing right
export const REINDEER_FRAME_A: PixelSprite = [
    "........I.I.I..",
    ".........III...",
    ".........BBB...",
    "........BBIBBR.",
    ".......BBBR....",
    ".W....BBBB.....",
    "..BBBBBBBB.....",
    "..bBBBBBBb.....",
    ".BB.....BB.....",
    "B........BB....",
    "...........B...",
];

// 15 x 11 — Reindeer gallop Frame B (stride gathered), facing right
export const REINDEER_FRAME_B: PixelSprite = [
    "........I.I.I..",
    ".........III...",
    ".........BBB...",
    "........BBIBBR.",
    ".......BBBR....",
    ".W....BBBB.....",
    "..BBBBBBBB.....",
    "..bBBBBBBb.....",
    "...BB..BB......",
    "....B..B.......",
    "....B...B......",
];

// Variant for the rear reindeer (ice-cyan nose instead of lead red nose)
export const REINDEER_REAR_A: PixelSprite = REINDEER_FRAME_A.map((row) =>
    row.replace("BBIBBR.", "BBIBBC.")
);
export const REINDEER_REAR_B: PixelSprite = REINDEER_FRAME_B.map((row) =>
    row.replace("BBIBBR.", "BBIBBC.")
);

// 7 x 9 — Tiny parachute gift drop (red box w/ ice ribbon)
export const PARACHUTE_GIFT_RED: PixelSprite = [
    "..RRR..",
    ".RWWWR.",
    "RBBBBBR",
    ".s...s.",
    "..s.s..",
    "..I.I..",
    ".RRIRR.",
    ".IIIII.",
    ".rrIrr.",
];

// 7 x 9 — Tiny parachute gift drop (blue box w/ red ribbon)
export const PARACHUTE_GIFT_BLUE: PixelSprite = [
    "..BBB..",
    ".BWWWB.",
    "BRRRRRB",
    ".s...s.",
    "..s.s..",
    "..R.R..",
    ".BBRBB.",
    ".RRRRR.",
    ".bbRbb.",
];

// 10 x 11 — Pixel broom cursor (bristles at bottom-left, handle top-right)
export const BROOM_SPRITE: PixelSprite = [
    "........BB",
    ".......BWB",
    "......BB..",
    ".....BB...",
    "....RR....",
    "...RRRR...",
    "..SSISSS..",
    ".SSISSIS..",
    "SSsSSsSS..",
    "SsSsSsS...",
    ".s.s.s....",
];

// 21 x 29 — Snow-dusted pixel Christmas tree with red & blue ornaments
export const TREE_SPRITE: PixelSprite = [
    "..........Y..........",
    ".........yYy.........",
    "..........Y..........",
    "..........G..........",
    ".........GGG.........",
    "........IGRGI........",
    ".........gGg.........",
    "........GBGBG........",
    ".......IGgGgGI.......",
    "......IggRGRggI......",
    "........GGBGG........",
    ".......GgGgGgG.......",
    "......GBgGgGgBG......",
    ".....IGgRGGGgRgI.....",
    ".......GGGBGGG.......",
    "......GgGgGgGgG......",
    ".....GRgGBGBGgRG.....",
    "....IGggGgGgGggGI....",
    "...IGgRGGGBGGGRGgI...",
    ".....GgGgGgGgGgG.....",
    "....GBgGgRGRgGgBG....",
    "...IGggGgGgGgGggGI...",
    "..IGgRGGGBGBGGGRGgI..",
    ".IggGgGgGgGgGgGgGggI.",
    "...IgGGGGGGGGGGGgI...",
    ".........TTT.........",
    ".........TTT.........",
    ".........TTT.........",
    ".........TTT.........",
];

export const TREE_LIGHTS: readonly {
    col: number;
    row: number;
    color: string;
    phase: number;
}[] = [
    { col: 10, row: 5, color: "#ef4444", phase: 0.2 },
    { col: 9, row: 7, color: "#60a5fa", phase: 1.4 },
    { col: 11, row: 7, color: "#60a5fa", phase: 2.8 },
    { col: 9, row: 9, color: "#ef4444", phase: 0.9 },
    { col: 11, row: 9, color: "#ef4444", phase: 3.5 },
    { col: 10, row: 10, color: "#60a5fa", phase: 2.1 },
    { col: 7, row: 12, color: "#60a5fa", phase: 4.0 },
    { col: 13, row: 12, color: "#60a5fa", phase: 1.1 },
    { col: 8, row: 13, color: "#ef4444", phase: 3.0 },
    { col: 13, row: 13, color: "#ef4444", phase: 4.8 },
    { col: 10, row: 14, color: "#60a5fa", phase: 1.9 },
    { col: 6, row: 16, color: "#ef4444", phase: 2.4 },
    { col: 9, row: 16, color: "#60a5fa", phase: 0.5 },
    { col: 11, row: 16, color: "#60a5fa", phase: 3.9 },
    { col: 14, row: 16, color: "#ef4444", phase: 1.7 },
    { col: 6, row: 18, color: "#ef4444", phase: 4.3 },
    { col: 10, row: 18, color: "#60a5fa", phase: 2.6 },
    { col: 14, row: 18, color: "#ef4444", phase: 0.8 },
    { col: 5, row: 20, color: "#60a5fa", phase: 3.2 },
    { col: 9, row: 20, color: "#ef4444", phase: 1.2 },
    { col: 11, row: 20, color: "#ef4444", phase: 4.1 },
    { col: 15, row: 20, color: "#60a5fa", phase: 2.0 },
    { col: 5, row: 22, color: "#ef4444", phase: 0.4 },
    { col: 9, row: 22, color: "#60a5fa", phase: 3.7 },
    { col: 11, row: 22, color: "#60a5fa", phase: 1.5 },
    { col: 15, row: 22, color: "#ef4444", phase: 4.6 },
];

// 5 x 5 — Small pixel gift boxes dropped by Santa beside the tree
export const GIFT_BOX_RED: PixelSprite = [
    ".I.I.",
    "RRIRR",
    "IIIII",
    "RRIRR",
    "rrIrr",
];

export const GIFT_BOX_BLUE: PixelSprite = [
    ".R.R.",
    "BBRBB",
    "RRRRR",
    "BBRBB",
    "bbRbb",
];

// 11 x 12 — Vintage pixel street lamp head with snow dusting & warm yellow lantern
export const LAMP_HEAD_SPRITE: PixelSprite = [
    ".....W.....",
    "....IWI....",
    "...mmmmm...",
    "..MMMMMMM..",
    ".mMMMMMMMm.",
    "..myYYYym..",
    "..myYYYym..",
    "..myyYyym..",
    "..mMMMMMm..",
    "...mmMmm...",
    "....MMM....",
    "....mMm....",
];

/**
 * Draws a palette-indexed sprite onto a 2D canvas snapped to integer pixel sizes.
 */
export function drawPixelSprite(
    ctx: CanvasRenderingContext2D,
    sprite: PixelSprite,
    x: number,
    y: number,
    pixelSize: number,
    options?: {
        flipX?: boolean;
        alpha?: number;
        paletteOverrides?: Record<string, string>;
    }
) {
    const rows = sprite.length;
    const cols = rows > 0 ? sprite[0].length : 0;
    const flipX = options?.flipX ?? false;
    const prevAlpha = ctx.globalAlpha;

    if (options?.alpha !== undefined) {
        ctx.globalAlpha = prevAlpha * options.alpha;
    }

    const baseX = Math.round(x);
    const baseY = Math.round(y);
    const overrides = options?.paletteOverrides;

    for (let r = 0; r < rows; r++) {
        const line = sprite[r];
        for (let c = 0; c < cols; c++) {
            const ch = line[c];
            if (ch === ".") continue;
            const color = overrides?.[ch] ?? PIXEL_PALETTE[ch];
            if (!color) continue;

            const drawCol = flipX ? cols - 1 - c : c;
            ctx.fillStyle = color;
            ctx.fillRect(
                baseX + drawCol * pixelSize,
                baseY + r * pixelSize,
                pixelSize,
                pixelSize
            );
        }
    }

    if (options?.alpha !== undefined) {
        ctx.globalAlpha = prevAlpha;
    }
}
