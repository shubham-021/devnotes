import type {
    CodeAnnotation,
    CSyntaxKind,
    DiffStats,
    LineSegment,
    SyntaxToken,
    TokenizedLine,
} from "./types";

interface MatchRule {
    id: string | ((step: number, line: string) => string | null);
    pattern: string | RegExp;
    wholeWord?: boolean;
    priority: number;
    stepFilter?: (step: number) => boolean;
    lineFilter?: (line: string, step: number) => boolean;
}

const C_KEYWORDS = new Set([
    "auto",
    "break",
    "case",
    "char",
    "const",
    "continue",
    "default",
    "do",
    "double",
    "else",
    "enum",
    "extern",
    "float",
    "for",
    "goto",
    "if",
    "inline",
    "int",
    "long",
    "register",
    "restrict",
    "return",
    "short",
    "signed",
    "sizeof",
    "static",
    "struct",
    "switch",
    "typedef",
    "union",
    "unsigned",
    "void",
    "volatile",
    "while",
]);

const C_TYPES = new Set([
    "termios",
    "winsize",
    "abuf",
    "editorConfig",
    "editorKey",
    "tcflag_t",
    "size_t",
    "FILE",
]);

const MATCH_RULES: MatchRule[] = [
    // Headers (inside #include <...>)
    { id: "header-termios", pattern: "<termios.h>", priority: 100 },
    { id: "header-unistd", pattern: "<unistd.h>", priority: 100 },
    { id: "header-stdio", pattern: "<stdio.h>", priority: 100 },
    { id: "header-ctype", pattern: "<ctype.h>", priority: 100 },
    { id: "header-stdlib", pattern: "<stdlib.h>", priority: 100 },
    { id: "header-errno", pattern: "<errno.h>", priority: 100 },
    { id: "header-sys-ioctl", pattern: "<sys/ioctl.h>", priority: 100 },
    { id: "header-string", pattern: "<string.h>", priority: 100 },

    // Specific multi-token contextual phrases
    {
        id: "struct-termios-copy",
        pattern: /struct termios raw = (?:E\.)?orig_termios/,
        priority: 95,
    },
    {
        id: "ctrl-key-macro",
        pattern: "((k) & 0x1f)",
        priority: 95,
    },
    {
        id: "ctrl-key-call",
        pattern: /CTRL_KEY\('q'\)/,
        priority: 95,
    },
    {
        id: "forced-fallback-branch",
        pattern: "1 || ioctl",
        priority: 96,
        stepFilter: (s) => s >= 5 && s <= 7,
    },
    {
        id: "pause-read-key",
        pattern: "editorReadKey()",
        priority: 95,
        stepFilter: (s) => s >= 5 && s <= 7,
        lineFilter: (line) => line.trim() === "editorReadKey();",
    },
    {
        id: "debug-print-buf",
        pattern: "&buf[1]",
        priority: 95,
        stepFilter: (s) => s === 7,
    },
    {
        id: "sscanf-offset",
        pattern: "&buf[2]",
        priority: 95,
    },
    {
        id: "memcpy-append-dest",
        pattern: "&new[ab->len]",
        priority: 95,
    },
    {
        id: "nul-terminate-buf",
        pattern: "buf[i] = '\\0'",
        priority: 95,
    },
    {
        id: "init-char-nul",
        pattern: "char c = '\\0'",
        priority: 90,
        stepFilter: (s) => s === 3,
    },
    {
        id: "sizeof-buf-minus-one",
        pattern: "sizeof(buf) - 1",
        priority: 95,
    },
    {
        id: "unsigned-int-sizeof",
        pattern: "unsigned int i",
        priority: 92,
    },
    {
        id: "seq-buffer",
        pattern: "char seq[3]",
        priority: 92,
    },
    {
        id: "last-row-newline-guard",
        pattern: "y < E.screenrows - 1",
        priority: 92,
    },
    {
        id: "one-indexed-cursor",
        pattern: "E.cy + 1, E.cx + 1",
        priority: 95,
    },
    {
        id: "const-char-ptr",
        pattern: "const char *",
        priority: 90,
    },
    {
        id: "out-param-rows-cols",
        pattern: "int *rows, int *cols",
        priority: 90,
    },
    { id: "switch-block-scope", pattern: "int times", wholeWord: true, priority: 90 },
    {
        id: "post-decrement-loop",
        pattern: /(?:padding|times)--/,
        priority: 90,
    },
    {
        id: "seq0-zero-vs-O",
        pattern: "seq[0] == '0'",
        priority: 95,
    },
    {
        id: "end-key-row-bug",
        pattern: "E.cx = E.screenrows - 1",
        priority: 95,
    },
    {
        id: "bitwise-clear",
        pattern: "&= ~",
        priority: 85,
    },
    {
        id: "bitwise-set",
        pattern: "|=",
        priority: 85,
        lineFilter: (line) => line.includes("c_cflag"),
    },

    // VT100 / ANSI Escape Sequences
    { id: "esc-clear-screen", pattern: '"\\x1b[2J"', priority: 95 },
    { id: "esc-cursor-home", pattern: '"\\x1b[H"', priority: 95 },
    { id: "esc-bottom-right", pattern: '"\\x1b[999C\\x1b[999B"', priority: 95 },
    { id: "esc-dsr-cursor", pattern: '"\\x1b[6n"', priority: 95 },
    { id: "esc-erase-line", pattern: '"\\x1b[K"', priority: 95 },
    { id: "esc-hide-cursor", pattern: '"\\x1b[?25l"', priority: 95 },
    { id: "esc-show-cursor", pattern: '"\\x1b[?25h"', priority: 95 },
    { id: "esc-move-cursor", pattern: '"\\x1b[%d;%dH"', priority: 95 },
    { id: "esc-char", pattern: "'\\x1b'", priority: 90 },
    { id: "crlf-string", pattern: '"\\r\\n"', priority: 85 },
    { id: "tilde-crlf-string", pattern: '"~\\r\\n"', priority: 85 },

    // Struct types & macros
    { id: "struct-termios", pattern: "struct termios", priority: 80 },
    { id: "struct-winsize", pattern: "struct winsize", priority: 80 },
    { id: "struct-editorConfig", pattern: "struct editorConfig", priority: 80 },
    { id: "struct-abuf", pattern: "struct abuf", priority: 80 },
    { id: "enum-editorKey", pattern: "enum editorKey", priority: 80 },
    { id: "ABUF_INIT", pattern: "ABUF_INIT", wholeWord: true, priority: 85 },
    { id: "EDITOR_VERSION", pattern: "EDITOR_VERSION", wholeWord: true, priority: 85 },
    { id: "CTRL_KEY", pattern: "CTRL_KEY", wholeWord: true, priority: 85 },

    // POSIX & Terminal constants / flags / fields
    { id: "STDIN_FILENO", pattern: "STDIN_FILENO", wholeWord: true, priority: 80 },
    { id: "STDOUT_FILENO", pattern: "STDOUT_FILENO", wholeWord: true, priority: 80 },
    { id: "TCSAFLUSH", pattern: "TCSAFLUSH", wholeWord: true, priority: 80 },
    { id: "TIOCGWINSZ", pattern: "TIOCGWINSZ", wholeWord: true, priority: 80 },
    { id: "EAGAIN", pattern: "EAGAIN", wholeWord: true, priority: 80 },
    { id: "errno", pattern: "errno", wholeWord: true, priority: 80 },

    { id: "c_iflag", pattern: "c_iflag", wholeWord: true, priority: 80 },
    { id: "c_oflag", pattern: "c_oflag", wholeWord: true, priority: 80 },
    { id: "c_cflag", pattern: "c_cflag", wholeWord: true, priority: 80 },
    { id: "c_lflag", pattern: "c_lflag", wholeWord: true, priority: 80 },
    { id: "c_cc", pattern: "c_cc", wholeWord: true, priority: 80 },

    { id: "ECHO", pattern: "ECHO", wholeWord: true, priority: 80 },
    { id: "ICANON", pattern: "ICANON", wholeWord: true, priority: 80 },
    { id: "ISIG", pattern: "ISIG", wholeWord: true, priority: 80 },
    { id: "IEXTEN", pattern: "IEXTEN", wholeWord: true, priority: 80 },
    { id: "IXON", pattern: "IXON", wholeWord: true, priority: 80 },
    { id: "ICRNL", pattern: "ICRNL", wholeWord: true, priority: 80 },
    { id: "BRKINT", pattern: "BRKINT", wholeWord: true, priority: 80 },
    {
        id: (_step, line) => (line.includes("c_lflag") ? "INPCK-lflag" : "INPCK"),
        pattern: "INPCK",
        wholeWord: true,
        priority: 80,
    },
    { id: "ISTRIP", pattern: "ISTRIP", wholeWord: true, priority: 80 },
    { id: "OPOST", pattern: "OPOST", wholeWord: true, priority: 80 },
    { id: "CS8", pattern: "CS8", wholeWord: true, priority: 80 },
    { id: "VMIN", pattern: "VMIN", wholeWord: true, priority: 80 },
    { id: "VTIME", pattern: "VTIME", wholeWord: true, priority: 80 },

    { id: "ws_col", pattern: "ws_col", wholeWord: true, priority: 80 },
    { id: "ws_row", pattern: "ws_row", wholeWord: true, priority: 80 },

    // Virtual key enum members
    { id: "ARROW_KEYS", pattern: /ARROW_(?:LEFT|RIGHT|UP|DOWN)/, priority: 80 },
    { id: "PAGE_KEYS", pattern: /PAGE_(?:UP|DOWN)/, priority: 80 },
    { id: "HOME_END_KEYS", pattern: /(?:HOME|END)_KEY/, priority: 80 },
    { id: "DEL_KEY", pattern: "DEL_KEY", wholeWord: true, priority: 80 },

    // Standard library & POSIX functions
    { id: "tcgetattr", pattern: "tcgetattr", wholeWord: true, priority: 80 },
    { id: "tcsetattr", pattern: "tcsetattr", wholeWord: true, priority: 80 },
    { id: "atexit", pattern: "atexit", wholeWord: true, priority: 80 },
    { id: "iscntrl", pattern: "iscntrl", wholeWord: true, priority: 80 },
    { id: "perror", pattern: "perror", wholeWord: true, priority: 80 },
    { id: "printf-fn", pattern: "printf", wholeWord: true, priority: 80 },
    { id: "exit", pattern: "exit", wholeWord: true, priority: 80 },
    { id: "read-fn", pattern: "read", wholeWord: true, priority: 80 },
    { id: "write-fn", pattern: "write", wholeWord: true, priority: 80 },
    { id: "ioctl", pattern: "ioctl", wholeWord: true, priority: 80 },
    { id: "sscanf", pattern: "sscanf", wholeWord: true, priority: 80 },
    { id: "snprintf", pattern: "snprintf", wholeWord: true, priority: 80 },
    { id: "realloc", pattern: "realloc", wholeWord: true, priority: 80 },
    { id: "memcpy", pattern: "memcpy", wholeWord: true, priority: 80 },
    { id: "free", pattern: "free", wholeWord: true, priority: 80 },
    { id: "strlen", pattern: "strlen", wholeWord: true, priority: 80 },
    { id: "sizeof-op", pattern: "sizeof", wholeWord: true, priority: 75 },

    // Editor functions (step-aware where behavior evolves)
    {
        id: (step) => (step === 1 ? "enableRawMode-v1" : "enableRawMode"),
        pattern: "enableRawMode",
        wholeWord: true,
        priority: 80,
    },
    { id: "disableRawMode", pattern: "disableRawMode", wholeWord: true, priority: 80 },
    { id: "die", pattern: "die", wholeWord: true, priority: 80 },
    {
        id: (step) => {
            if (step < 12) return "editorReadKey-char";
            if (step === 12) return "editorReadKey-arrows";
            if (step === 13) return "editorReadKey-page";
            if (step === 14) return "editorReadKey-home-end";
            return "editorReadKey-del";
        },
        pattern: "editorReadKey",
        wholeWord: true,
        priority: 80,
    },
    {
        id: (step) => {
            if (step === 6) return "getCursorPosition-debug";
            if (step === 7) return "getCursorPosition-buffer";
            return "getCursorPosition-parse";
        },
        pattern: "getCursorPosition",
        wholeWord: true,
        priority: 80,
    },
    {
        id: (step) => (step === 4 ? "getWindowSize-ioctl" : "getWindowSize-fallback"),
        pattern: "getWindowSize",
        wholeWord: true,
        priority: 80,
    },
    { id: "abAppend", pattern: "abAppend", wholeWord: true, priority: 80 },
    { id: "abFree", pattern: "abFree", wholeWord: true, priority: 80 },
    {
        id: (step) => {
            if (step < 8) return "editorDrawRows-naive";
            if (step === 8) return "editorDrawRows-fixed";
            if (step === 9) return "editorDrawRows-abuf";
            return "editorDrawRows-welcome";
        },
        pattern: "editorDrawRows",
        wholeWord: true,
        priority: 80,
    },
    {
        id: (step) => {
            if (step < 9) return "editorRefreshScreen-direct";
            if (step < 11) return "editorRefreshScreen-abuf";
            return "editorRefreshScreen-cursor";
        },
        pattern: "editorRefreshScreen",
        wholeWord: true,
        priority: 80,
    },
    {
        id: (step) => (step === 11 ? "editorMoveCursor-wasd" : "editorMoveCursor-bounded"),
        pattern: "editorMoveCursor",
        wholeWord: true,
        priority: 80,
    },
    {
        id: "editorProcessKeypress",
        pattern: "editorProcessKeypress",
        wholeWord: true,
        priority: 80,
    },
    { id: "initEditor", pattern: "initEditor", wholeWord: true, priority: 80 },

    // Editor state variables & fields
    { id: "orig_termios", pattern: "orig_termios", wholeWord: true, priority: 70 },
    { id: "editor-state-E", pattern: "E", wholeWord: true, priority: 65 },
    { id: "cursor-cx-cy", pattern: /(?:\bcx\b|\bcy\b)/, priority: 72 },
    { id: "screen-dims", pattern: /(?:\bscreenrows\b|\bscreencols\b)/, priority: 72 },
    { id: "abuf-fields", pattern: /ab->(?:b|len)/, priority: 75 },
];

function isIdentChar(ch: string): boolean {
    return (
        (ch >= "a" && ch <= "z") ||
        (ch >= "A" && ch <= "Z") ||
        (ch >= "0" && ch <= "9") ||
        ch === "_"
    );
}

/**
 * Lightweight C syntax lexer producing contiguous tokens whose concatenation
 * equals `text` exactly.
 */
export function tokenizeCSyntax(text: string): SyntaxToken[] {
    const tokens: SyntaxToken[] = [];
    let i = 0;

    const push = (t: string, kind: CSyntaxKind) => {
        if (!t) return;
        const last = tokens[tokens.length - 1];
        if (last && last.kind === kind) {
            last.text += t;
        } else {
            tokens.push({ text: t, kind });
        }
    };

    while (i < text.length) {
        const ch = text[i];

        // Whitespace
        if (ch === " " || ch === "\t" || ch === "\r" || ch === "\n") {
            let j = i + 1;
            while (j < text.length && (text[j] === " " || text[j] === "\t")) j++;
            push(text.slice(i, j), "plain");
            i = j;
            continue;
        }

        // Preprocessor directives
        if (ch === "#") {
            let j = i + 1;
            while (j < text.length && isIdentChar(text[j])) j++;
            push(text.slice(i, j), "directive");
            i = j;
            continue;
        }

        // Angle-bracket header path <...> (only treat as header string when ending with .h>)
        if (ch === "<") {
            const closeIdx = text.indexOf(">", i + 1);
            if (closeIdx !== -1 && text.slice(i + 1, closeIdx).endsWith(".h")) {
                push(text.slice(i, closeIdx + 1), "string");
                i = closeIdx + 1;
                continue;
            }
        }

        // String or char literal
        if (ch === '"' || ch === "'") {
            const quote = ch;
            let j = i + 1;
            while (j < text.length) {
                if (text[j] === "\\") {
                    j += 2;
                    continue;
                }
                if (text[j] === quote) {
                    j++;
                    break;
                }
                j++;
            }
            push(text.slice(i, j), "string");
            i = j;
            continue;
        }

        // Numeric literal (hex or decimal)
        if (ch >= "0" && ch <= "9") {
            let j = i + 1;
            if (text[i] === "0" && (text[j] === "x" || text[j] === "X")) {
                j++;
                while (
                    j < text.length &&
                    ((text[j] >= "0" && text[j] <= "9") ||
                        (text[j] >= "a" && text[j] <= "f") ||
                        (text[j] >= "A" && text[j] <= "F"))
                ) {
                    j++;
                }
            } else {
                while (j < text.length && text[j] >= "0" && text[j] <= "9") j++;
            }
            push(text.slice(i, j), "number");
            i = j;
            continue;
        }

        // Identifier
        if (
            (ch >= "a" && ch <= "z") ||
            (ch >= "A" && ch <= "Z") ||
            ch === "_"
        ) {
            let j = i + 1;
            while (j < text.length && isIdentChar(text[j])) j++;
            const word = text.slice(i, j);

            // Look ahead past optional whitespace for '(' -> function call/definition
            let k = j;
            while (k < text.length && text[k] === " ") k++;
            const isCall = text[k] === "(";

            let kind: CSyntaxKind = "plain";
            if (C_KEYWORDS.has(word)) {
                kind = "keyword";
            } else if (C_TYPES.has(word)) {
                kind = "type";
            } else if (/^[A-Z][A-Z0-9_]*$/.test(word) && word.length > 1) {
                kind = "constant";
            } else if (isCall) {
                kind = "function";
            }

            push(word, kind);
            i = j;
            continue;
        }

        // Single character operator or punctuation
        push(ch, "plain");
        i++;
    }

    return tokens;
}

interface CandidateMatch {
    start: number;
    end: number;
    priority: number;
    annotationId: string;
}

function computeLiteralMask(line: string): boolean[] {
    const mask = new Array<boolean>(line.length).fill(false);
    let i = 0;

    while (i < line.length) {
        const ch = line[i];

        if (ch === "<") {
            const closeIdx = line.indexOf(">", i + 1);
            if (closeIdx !== -1 && line.slice(i + 1, closeIdx).endsWith(".h")) {
                for (let k = i; k <= closeIdx; k++) mask[k] = true;
                i = closeIdx + 1;
                continue;
            }
        }

        if (ch === '"' || ch === "'") {
            const quote = ch;
            mask[i] = true;
            let j = i + 1;
            while (j < line.length) {
                mask[j] = true;
                if (line[j] === "\\") {
                    if (j + 1 < line.length) mask[j + 1] = true;
                    j += 2;
                    continue;
                }
                if (line[j] === quote) {
                    j++;
                    break;
                }
                j++;
            }
            i = j;
            continue;
        }

        i++;
    }

    return mask;
}

function isRuleLiteralPattern(pattern: string | RegExp): boolean {
    if (typeof pattern === "string") {
        return (
            pattern.startsWith('"') ||
            pattern.startsWith("'") ||
            pattern.startsWith("<")
        );
    }
    return false;
}

function findLineMatches(
    line: string,
    stepNumber: number,
    annotations: Record<string, CodeAnnotation>
): CandidateMatch[] {
    const candidates: CandidateMatch[] = [];
    const literalMask = computeLiteralMask(line);

    for (const rule of MATCH_RULES) {
        if (rule.stepFilter && !rule.stepFilter(stepNumber)) continue;
        if (rule.lineFilter && !rule.lineFilter(line, stepNumber)) continue;

        const resolvedId =
            typeof rule.id === "function" ? rule.id(stepNumber, line) : rule.id;
        if (!resolvedId || !annotations[resolvedId]) continue;

        const allowInsideLiteral = isRuleLiteralPattern(rule.pattern);

        if (typeof rule.pattern === "string") {
            let searchFrom = 0;
            while (searchFrom <= line.length - rule.pattern.length) {
                const idx = line.indexOf(rule.pattern, searchFrom);
                if (idx === -1) break;
                const end = idx + rule.pattern.length;

                if (!allowInsideLiteral && literalMask[idx]) {
                    searchFrom = end;
                    continue;
                }

                if (rule.wholeWord) {
                    const beforeOk = idx === 0 || !isIdentChar(line[idx - 1]);
                    const afterOk = end === line.length || !isIdentChar(line[end]);
                    if (beforeOk && afterOk) {
                        candidates.push({
                            start: idx,
                            end,
                            priority: rule.priority,
                            annotationId: resolvedId,
                        });
                    }
                } else {
                    candidates.push({
                        start: idx,
                        end,
                        priority: rule.priority,
                        annotationId: resolvedId,
                    });
                }

                searchFrom = end;
            }
        } else {
            const flags = rule.pattern.flags.includes("g")
                ? rule.pattern.flags
                : `${rule.pattern.flags}g`;
            const regex = new RegExp(rule.pattern.source, flags);
            let m: RegExpExecArray | null;
            while ((m = regex.exec(line)) !== null) {
                if (m[0].length === 0) break;
                if (!allowInsideLiteral && literalMask[m.index]) continue;
                candidates.push({
                    start: m.index,
                    end: m.index + m[0].length,
                    priority: rule.priority,
                    annotationId: resolvedId,
                });
            }
        }
    }

    // Highest priority, then longest match, then earliest start
    candidates.sort((a, b) => {
        if (b.priority !== a.priority) return b.priority - a.priority;
        const lenDiff = b.end - b.start - (a.end - a.start);
        if (lenDiff !== 0) return lenDiff;
        return a.start - b.start;
    });

    const accepted: CandidateMatch[] = [];
    for (const cand of candidates) {
        const overlaps = accepted.some(
            (existing) => !(cand.end <= existing.start || cand.start >= existing.end)
        );
        if (!overlaps) {
            accepted.push(cand);
        }
    }

    accepted.sort((a, b) => a.start - b.start);
    return accepted;
}

/**
 * Computes 0-based changed line indices in `currCode` and added/removed
 * non-blank line counts relative to `prevCode` using line-level LCS.
 */
export function computeLineDiff(
    prevCode: string | null,
    currCode: string
): { changedLines: Set<number>; diffStats: DiffStats } {
    if (!prevCode) {
        return {
            changedLines: new Set(),
            diffStats: { added: 0, removed: 0 },
        };
    }

    const a = prevCode.split("\n");
    const b = currCode.split("\n");
    const m = a.length;
    const n = b.length;

    // Standard LCS DP table
    const dp: number[][] = Array.from({ length: m + 1 }, () =>
        new Array(n + 1).fill(0)
    );

    for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
            if (a[i] === b[j]) {
                dp[i][j] = 1 + dp[i + 1][j + 1];
            } else {
                dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
            }
        }
    }

    const matchedPrev = new Set<number>();
    const matchedCurr = new Set<number>();
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
        if (a[i] === b[j]) {
            matchedPrev.add(i);
            matchedCurr.add(j);
            i++;
            j++;
        } else if (dp[i + 1][j] >= dp[i][j + 1]) {
            i++;
        } else {
            j++;
        }
    }

    const changedLines = new Set<number>();
    for (let idx = 0; idx < n; idx++) {
        if (!matchedCurr.has(idx) && b[idx].trim() !== "") {
            changedLines.add(idx);
        }
    }

    let removed = 0;
    for (let idx = 0; idx < m; idx++) {
        if (!matchedPrev.has(idx) && a[idx].trim() !== "") {
            removed++;
        }
    }

    return {
        changedLines,
        diffStats: {
            added: changedLines.size,
            removed,
        },
    };
}

/**
 * Computes which 0-based line indices in `currCode` were added or changed
 * relative to `prevCode` using line-level LCS.
 */
export function computeChangedLines(
    prevCode: string | null,
    currCode: string
): Set<number> {
    return computeLineDiff(prevCode, currCode).changedLines;
}

export function tokenizeStepCode(
    code: string,
    prevCode: string | null,
    stepNumber: number,
    annotations: Record<string, CodeAnnotation>
): { lines: TokenizedLine[]; usedAnnotationIds: string[]; diffStats: DiffStats } {
    const rawLines = code.split("\n");
    const { changedLines: changedSet, diffStats } = computeLineDiff(
        prevCode,
        code
    );
    const usedIds = new Set<string>();

    const lines: TokenizedLine[] = rawLines.map((raw, idx) => {
        const matches = findLineMatches(raw, stepNumber, annotations);
        const segments: LineSegment[] = [];
        let cursor = 0;

        for (const m of matches) {
            if (m.start > cursor) {
                const gap = raw.slice(cursor, m.start);
                segments.push({
                    text: gap,
                    tokens: tokenizeCSyntax(gap),
                });
            }

            const matchedText = raw.slice(m.start, m.end);
            const ann = annotations[m.annotationId];
            usedIds.add(m.annotationId);
            segments.push({
                text: matchedText,
                annotationId: m.annotationId,
                category: ann.category,
                tokens: tokenizeCSyntax(matchedText),
            });

            cursor = m.end;
        }

        if (cursor < raw.length) {
            const tail = raw.slice(cursor);
            segments.push({
                text: tail,
                tokens: tokenizeCSyntax(tail),
            });
        }

        if (segments.length === 0) {
            segments.push({ text: "", tokens: [] });
        }

        return {
            lineNumber: idx + 1,
            raw,
            isChanged: changedSet.has(idx),
            segments,
        };
    });

    return {
        lines,
        usedAnnotationIds: Array.from(usedIds),
        diffStats,
    };
}
