import type { CodeAnnotation } from "./types";

export const ANNOTATIONS: Record<string, CodeAnnotation> = {
    // =========================================================================
    // HEADERS
    // =========================================================================
    "header-termios": {
        id: "header-termios",
        title: "<termios.h>",
        category: "posix",
        summary:
            "POSIX terminal I/O header exposing struct termios, line-discipline bitflags, control-character indices, and tcgetattr/tcsetattr.",
        details: [
            {
                label: "Why here",
                text: "Required to switch the terminal out of default canonical (cooked) mode into raw mode so keystrokes arrive immediately without echoing.",
            },
            {
                label: "Key symbols",
                text: "struct termios, tcgetattr(), tcsetattr(), TCSAFLUSH, ECHO, ICANON, IXON, ICRNL, OPOST, VMIN, VTIME.",
            },
        ],
        hasPersonalNote: true,
    },
    "header-unistd": {
        id: "header-unistd",
        title: "<unistd.h>",
        category: "posix",
        summary:
            "POSIX operating system API header providing low-level unbuffered file descriptor syscalls and standard descriptor constants.",
        details: [
            {
                label: "Why here",
                text: "Gives us read(), write(), STDIN_FILENO, and STDOUT_FILENO so the editor reads raw keypress bytes and flushes VT100 escape sequences directly without stdio buffering.",
            },
        ],
    },
    "header-stdio": {
        id: "header-stdio",
        title: "<stdio.h>",
        category: "c-lang",
        summary:
            "C standard I/O library for formatted input/output, error diagnostics, and buffered FILE * streams.",
        details: [
            {
                label: "Used for",
                text: "perror() in die(), snprintf() for cursor/welcome formatting, sscanf() for parsing cursor coordinates, and printf() during raw-input debugging.",
            },
            {
                label: "Note",
                text: "Unlike <unistd.h> file descriptors, <stdio.h> FILE * streams buffer output in user space — which is why screen rendering uses write() directly.",
            },
        ],
        hasPersonalNote: true,
    },
    "header-ctype": {
        id: "header-ctype",
        title: "<ctype.h>",
        category: "c-lang",
        summary:
            "Character classification and conversion utilities operating on unsigned char values (or EOF).",
        details: [
            {
                label: "Why here",
                text: "Provides iscntrl() to distinguish non-printable ASCII control bytes (0–31, 127) from printable characters (32–126) when inspecting raw input.",
            },
        ],
    },
    "header-stdlib": {
        id: "header-stdlib",
        title: "<stdlib.h>",
        category: "c-lang",
        summary:
            "Standard utilities for process lifecycle hooks, termination, and dynamic heap allocation.",
        details: [
            {
                label: "Why here",
                text: "Provides atexit() to register raw-mode cleanup, exit() to quit cleanly or on failure, and realloc()/free() for the dynamic append buffer.",
            },
        ],
    },
    "header-errno": {
        id: "header-errno",
        title: "<errno.h>",
        category: "posix",
        summary:
            "Exposes the thread-local errno status variable and symbolic POSIX error codes like EAGAIN.",
        details: [
            {
                label: "Why here",
                text: "Lets editorReadKey() tell the difference between a harmless non-blocking read timeout (EAGAIN) and an actual I/O failure.",
            },
        ],
    },
    "header-sys-ioctl": {
        id: "header-sys-ioctl",
        title: "<sys/ioctl.h>",
        category: "posix",
        summary:
            "Declares the ioctl() device-control syscall, struct winsize, and TIOCGWINSZ request constant.",
        details: [
            {
                label: "Why here",
                text: "Lets the editor query the terminal kernel driver directly for the current row and column count.",
            },
        ],
    },
    "header-string": {
        id: "header-string",
        title: "<string.h>",
        category: "c-lang",
        summary:
            "Raw memory and C-string utilities operating on contiguous byte buffers.",
        details: [
            {
                label: "Why here",
                text: "Provides memcpy() to copy slices into the heap-allocated append buffer without NUL-termination assumptions, and strlen() for formatted escape strings.",
            },
        ],
    },

    // =========================================================================
    // POSIX / TERMINAL CONSTANTS, FLAGS & SYSCALLS
    // =========================================================================
    STDIN_FILENO: {
        id: "STDIN_FILENO",
        title: "STDIN_FILENO",
        category: "posix",
        summary:
            "POSIX file descriptor 0 — the kernel handle for standard input connected to the controlling terminal.",
        note: "Used with tcgetattr/tcsetattr and read() so input comes straight from the terminal device rather than buffered stdin.",
    },
    STDOUT_FILENO: {
        id: "STDOUT_FILENO",
        title: "STDOUT_FILENO",
        category: "posix",
        summary:
            "POSIX file descriptor 1 — the kernel handle for standard output connected to the terminal window.",
        note: "Used with write() and ioctl(..., TIOCGWINSZ, ...) to push screen updates immediately and query window dimensions.",
        hasPersonalNote: true,
    },
    "struct-termios": {
        id: "struct-termios",
        title: "struct termios",
        category: "posix",
        summary:
            "Kernel-defined structure holding the terminal line discipline's input, output, control, local flags, and control-character timeouts.",
        details: [
            {
                label: "c_iflag",
                text: "Input mode — how incoming bytes are processed before reaching the program.",
            },
            {
                label: "c_oflag",
                text: "Output mode — how written bytes are translated before reaching the terminal.",
            },
            {
                label: "c_cflag",
                text: "Control mode — hardware/line settings like character bit-width (CS8) and baud rate.",
            },
            {
                label: "c_lflag",
                text: "Local mode — terminal-side behavior like line buffering (ICANON), echoing (ECHO), and signals (ISIG).",
            },
        ],
        hasPersonalNote: true,
    },
    orig_termios: {
        id: "orig_termios",
        title: "orig_termios",
        category: "editor",
        summary:
            "Snapshot of the terminal's original attributes captured before entering raw mode.",
        note: "Stored globally (later inside struct editorConfig E) so disableRawMode() can restore the shell cleanly on exit instead of leaving the user's terminal broken.",
    },
    tcgetattr: {
        id: "tcgetattr",
        title: "tcgetattr(fd, &termios_p)",
        category: "posix",
        summary:
            "Reads the current terminal attributes for fd into a struct termios via an out-pointer. Returns -1 on failure (e.g., stdin redirected from a non-TTY).",
        note: "Always modify a copy of the existing attributes rather than zero-initializing a blank struct, so unrelated terminal settings remain intact.",
        hasPersonalNote: true,
    },
    tcsetattr: {
        id: "tcsetattr",
        title: "tcsetattr(fd, optional_actions, &termios_p)",
        category: "posix",
        summary:
            "Writes modified terminal attributes back to the kernel terminal driver. Returns -1 on error.",
        hasPersonalNote: true,
    },
    TCSAFLUSH: {
        id: "TCSAFLUSH",
        title: "TCSAFLUSH",
        category: "posix",
        summary:
            "Specifies when tcsetattr() applies changes and how pending buffered bytes are handled.",
        details: [
            {
                label: "TCSANOW",
                text: "Apply changes immediately without waiting for pending output.",
            },
            {
                label: "TCSADRAIN",
                text: "Wait until all pending output has been transmitted, then apply changes.",
            },
            {
                label: "TCSAFLUSH",
                text: "Wait until pending output is transmitted, discard any unread input still sitting in the buffer, then apply changes.",
            },
        ],
        note: "Discarding unread input prevents leftover keystrokes from leaking back into the shell after quitting the editor.",
        hasPersonalNote: true,
    },
    c_iflag: {
        id: "c_iflag",
        title: "c_iflag (tcflag_t)",
        category: "posix",
        summary:
            "Input mode bitmask controlling how incoming bytes are processed by the terminal driver before read() sees them.",
        details: [
            { label: "c_iflag", text: "Input mode — incoming byte translation & flow control." },
            { label: "c_oflag", text: "Output mode — outgoing byte translation (OPOST)." },
            { label: "c_cflag", text: "Control mode — character size & serial parameters (CS8)." },
            { label: "c_lflag", text: "Local mode — canonical buffering, echo, signals." },
        ],
        hasPersonalNote: true,
    },
    c_oflag: {
        id: "c_oflag",
        title: "c_oflag (tcflag_t)",
        category: "posix",
        summary:
            "Output mode bitmask controlling how bytes written by the program are transformed before reaching the terminal.",
        note: "Clearing OPOST stops the kernel from rewriting '\\n' into '\\r\\n' behind our back.",
        hasPersonalNote: true,
    },
    c_cflag: {
        id: "c_cflag",
        title: "c_cflag (tcflag_t)",
        category: "posix",
        summary:
            "Control mode bitmask governing hardware/communication characteristics such as character bit size and baud rate.",
        hasPersonalNote: true,
    },
    c_lflag: {
        id: "c_lflag",
        title: "c_lflag (tcflag_t)",
        category: "posix",
        summary:
            "Local mode bitmask controlling terminal-side behavior: line buffering (ICANON), echoing (ECHO), signal generation (ISIG), and extended input (IEXTEN).",
        hasPersonalNote: true,
    },
    c_cc: {
        id: "c_cc",
        title: "c_cc[NCCS]",
        category: "posix",
        summary:
            "Control-characters byte array inside struct termios that configures special control keys and noncanonical read() timing thresholds (VMIN, VTIME).",
        hasPersonalNote: true,
    },
    ECHO: {
        id: "ECHO",
        title: "ECHO",
        category: "posix",
        summary:
            "Local mode flag causing the terminal to automatically print every typed character back onto the screen.",
        codeExample: {
            label: "Bitmask clearing (4th bit = 00001000₂)",
            code: "ECHO   = 00000000 00000000 00000000 00001000\n~ECHO  = 11111111 11111111 11111111 11110111\nflag  &= ~ECHO  // forces bit 3 to 0, keeps all others",
        },
        note: "A text editor renders its own buffer and UI, so automatic terminal echo must be turned off.",
        hasPersonalNote: true,
    },
    ICANON: {
        id: "ICANON",
        title: "ICANON",
        category: "posix",
        summary:
            "Canonical (cooked) mode flag. Disabling it switches the terminal to raw byte-by-byte input instead of waiting for Enter.",
        note: "With ICANON off, read() receives each keypress immediately (including Backspace and Ctrl keys) rather than a whole line at a time.",
        hasPersonalNote: true,
    },
    ISIG: {
        id: "ISIG",
        title: "ISIG",
        category: "posix",
        summary:
            "Enables terminal signal generation. Clearing ISIG stops Ctrl-C (SIGINT) from terminating the editor and Ctrl-Z (SIGTSTP) from suspending it.",
        note: "Allows Ctrl-C and Ctrl-Z to arrive as ordinary bytes (3 and 26) so the editor can handle them safely without corrupting terminal state.",
        hasPersonalNote: true,
    },
    IEXTEN: {
        id: "IEXTEN",
        title: "IEXTEN",
        category: "posix",
        summary:
            "Enables implementation-defined input processing such as Ctrl-V (quote next character literally) and macOS Ctrl-O discard behavior.",
        details: [
            {
                label: "Ctrl-V quoting",
                text: "With IEXTEN on, pressing Ctrl-V followed by Ctrl-C sends a literal byte 3 instead of triggering SIGINT.",
            },
            {
                label: "macOS quirk",
                text: "On macOS, the terminal driver discards Ctrl-O unless IEXTEN is cleared.",
            },
            {
                label: "Naming trap",
                text: "Despite starting with 'I', IEXTEN belongs to c_lflag (not c_iflag).",
            },
        ],
        hasPersonalNote: true,
    },
    IXON: {
        id: "IXON",
        title: "IXON",
        category: "posix",
        summary:
            "Input flag enabling software flow control (XOFF/XON): Ctrl-S pauses terminal output transmission and Ctrl-Q resumes it.",
        details: [
            {
                label: "Naming",
                text: "'I' stands for input flag (c_iflag); XON/XOFF are the two flow-control characters produced by Ctrl-Q and Ctrl-S.",
            },
            {
                label: "Observed check",
                text: "Checking orig_termios.c_iflag & IXON showed IXON was already OFF by default on this terminal, but clearing it explicitly ensures portability.",
            },
        ],
        note: "Clearing IXON prevents Ctrl-S from freezing the terminal and frees Ctrl-Q to act as our quit shortcut.",
        hasPersonalNote: true,
    },
    ICRNL: {
        id: "ICRNL",
        title: "ICRNL",
        category: "posix",
        summary:
            "Input flag (Input Carriage Return to NewLine) that translates incoming '\\r' (13) bytes into '\\n' (10).",
        details: [
            {
                label: "Why both exist",
                text: "Terminals inherited '\\r' (CR, 13, Ctrl-M) and '\\n' (LF, 10, Ctrl-J). Pressing Enter sends '\\r', which ICRNL silently turns into '\\n'.",
            },
            {
                label: "Control bytes",
                text: "Ctrl-A = 1 (SOH), Ctrl-B = 2 (STX), Ctrl-C = 3 (ETX), ..., Ctrl-J = 10 (LF), Ctrl-M = 13 (CR).",
            },
        ],
        note: "Disabling ICRNL ensures the editor receives the true pressed key (13 for Enter/Ctrl-M, 10 for Ctrl-J) without conversion.",
        hasPersonalNote: true,
    },
    OPOST: {
        id: "OPOST",
        title: "OPOST",
        category: "posix",
        summary:
            "Output processing flag that automatically translates each '\\n' written by the program into '\\r\\n'.",
        details: [
            {
                label: "Why \\r\\n is needed",
                text: "Terminals need '\\r' to return the cursor to column 0 of the current line and '\\n' to move down one line (scrolling if needed).",
            },
        ],
        note: "With OPOST cleared, the editor takes full control of output and writes explicit \"\\r\\n\" wherever a newline is required.",
        hasPersonalNote: true,
    },
    BRKINT: {
        id: "BRKINT",
        title: "BRKINT",
        category: "posix",
        summary:
            "Legacy input flag: when set, a serial break condition causes a SIGINT signal to be sent to the process (like pressing Ctrl-C).",
        note: "Cleared alongside INPCK, ISTRIP, and CS8 as part of the standard POSIX cfmakeraw() raw-mode flag set.",
    },
    INPCK: {
        id: "INPCK",
        title: "INPCK",
        category: "posix",
        summary:
            "Legacy input flag enabling parity checking on incoming bytes. Cleared for clean raw mode.",
    },
    "INPCK-lflag": {
        id: "INPCK-lflag",
        title: "INPCK (in c_lflag)",
        category: "posix",
        summary:
            "INPCK is technically an input flag (c_iflag) for parity checking, duplicated here inside the c_lflag mask.",
        note: "Subtle C bitmask gotcha: because flag constants are raw bit integers rather than strongly typed enums, C won't warn if an input-flag constant is masked against c_lflag — and depending on the OS bit layout, its value could overlap another local bit.",
    },
    ISTRIP: {
        id: "ISTRIP",
        title: "ISTRIP",
        category: "posix",
        summary:
            "Legacy input flag that strips the 8th (high) bit off every incoming byte, forcing bytes into 7-bit ASCII.",
        note: "Cleared so 8-bit characters and UTF-8 byte sequences pass through intact.",
    },
    CS8: {
        id: "CS8",
        title: "CS8",
        category: "posix",
        summary:
            "Control-mode bitmask (c_cflag) setting character size to 8 bits per byte.",
        note: "Applied with bitwise OR (|=) rather than &= ~ because CS8 sets bits in a multi-bit field rather than clearing a single toggle bit.",
    },
    VMIN: {
        id: "VMIN",
        title: "VMIN",
        category: "posix",
        summary:
            "Index into c_cc[] specifying the minimum number of bytes that must be available before read() returns in noncanonical mode.",
        details: [
            {
                label: "VMIN = 0",
                text: "read() does not block indefinitely waiting for a byte — it can return 0 bytes once VTIME expires.",
            },
        ],
        hasPersonalNote: true,
    },
    VTIME: {
        id: "VTIME",
        title: "VTIME",
        category: "posix",
        summary:
            "Index into c_cc[] specifying the maximum read() timeout in units of 100ms (0.1 seconds).",
        details: [
            {
                label: "VTIME = 1 (100ms)",
                text: "If no key is pressed within 0.1s, read() times out and returns 0 without modifying c (leaving '\\0', so 0 prints). If you type fast, read() returns immediately on every keypress without waiting for the 0.1s window.",
            },
        ],
        hasPersonalNote: true,
    },
    "read-fn": {
        id: "read-fn",
        title: "read(fd, buf, count)",
        category: "posix",
        summary:
            "POSIX unbuffered syscall reading up to count raw bytes from fd into memory. Returns bytes read, 0 on EOF/timeout, or -1 on error.",
        note: "Because VMIN=0 and VTIME=1, read() returns 0 on idle timeout — and -1 with errno == EAGAIN on some platforms like Cygwin.",
    },
    "write-fn": {
        id: "write-fn",
        title: "write(fd, buf, count)",
        category: "posix",
        summary:
            "POSIX unbuffered syscall writing exactly count bytes to fd directly, bypassing stdio buffering.",
        note: "Taking an explicit byte count makes write() binary-safe and deterministic — and later lets us flush the entire frame buffer in one atomic syscall to eliminate flicker.",
    },
    errno: {
        id: "errno",
        title: "errno",
        category: "posix",
        summary:
            "Global (thread-local) integer updated by POSIX syscalls and libc functions when they fail (typically returning -1).",
        note: "Only valid immediately after an error return; perror() reads this value to print a human-readable message.",
    },
    EAGAIN: {
        id: "EAGAIN",
        title: "EAGAIN",
        category: "posix",
        summary:
            "POSIX error code meaning 'Resource temporarily unavailable' — returned by timed-out non-blocking read() on certain platforms (such as Cygwin).",
        note: "Checking errno != EAGAIN prevents treating a normal read timeout as a fatal I/O crash.",
    },
    ioctl: {
        id: "ioctl",
        title: "ioctl(fd, request, ...)",
        category: "posix",
        summary:
            "Input/Output Control — a variadic POSIX syscall for device-specific operations on file descriptors that don't fit ordinary read() or write().",
        details: [
            { label: "fd", text: "Target file descriptor (STDOUT_FILENO for our terminal)." },
            { label: "request", text: "Operation code (TIOCGWINSZ to query window size)." },
            { label: "...", text: "Additional argument pointer required by that request (&ws)." },
        ],
        note: "Not guaranteed to succeed on every terminal or pseudo-TTY, which is why Step 5 adds the VT100 cursor-query fallback.",
        hasPersonalNote: true,
    },
    TIOCGWINSZ: {
        id: "TIOCGWINSZ",
        title: "TIOCGWINSZ",
        category: "posix",
        summary:
            "Terminal I/O Get Window Size — ioctl() request asking the kernel driver for the terminal's current character rows and columns.",
        hasPersonalNote: true,
    },
    "struct-winsize": {
        id: "struct-winsize",
        title: "struct winsize",
        category: "posix",
        summary:
            "Kernel structure filled by TIOCGWINSZ with the terminal's text grid dimensions and pixel dimensions.",
        codeExample: {
            label: "Fields in <sys/ioctl.h>",
            code: "struct winsize {\n  unsigned short ws_row;\n  unsigned short ws_col;\n  unsigned short ws_xpixel;\n  unsigned short ws_ypixel;\n};",
        },
        hasPersonalNote: true,
    },
    ws_col: {
        id: "ws_col",
        title: "ws.ws_col",
        category: "posix",
        summary:
            "Terminal width in character columns. Checking ws.ws_col == 0 catches platforms where ioctl() succeeds technically but returns bogus zero dimensions.",
    },
    ws_row: {
        id: "ws_row",
        title: "ws.ws_row",
        category: "posix",
        summary:
            "Terminal height in character rows returned by TIOCGWINSZ.",
    },

    // =========================================================================
    // VT100 / ANSI ESCAPE SEQUENCES
    // =========================================================================
    "esc-clear-screen": {
        id: "esc-clear-screen",
        title: '"\\x1b[2J"',
        category: "vt100",
        summary:
            "VT100 Erase in Display sequence: \\x1b (ESC = 27) + '[' (CSI) + argument '2' + command 'J' clears the entire terminal screen.",
        details: [
            { label: "\\x1b[2J", text: "Clears the entire screen (leaves cursor where it was)." },
            { label: "\\x1b[1J", text: "Clears from the top of the screen up to the cursor." },
            { label: "\\x1b[0J / \\x1b[J", text: "Clears from the cursor to the end of the screen (0 is default)." },
        ],
        note: "Used in die() and Ctrl-Q so the editor doesn't leave stale UI behind on exit; later replaced during frame redraws by per-line \\x1b[K to reduce flicker.",
        hasPersonalNote: true,
    },
    "esc-cursor-home": {
        id: "esc-cursor-home",
        title: '"\\x1b[H"',
        category: "vt100",
        summary:
            "3-byte VT100 Cursor Position (H) command with omitted arguments, which default to row 1, column 1 (top-left corner).",
        details: [
            { label: "Full syntax", text: "\\x1b[<row>;<col>H (1-indexed, e.g. \\x1b[12;40H centers on an 80×24 screen)." },
            { label: "Why after 2J", text: "\\x1b[2J clears the screen without moving the cursor, so \\x1b[H brings the cursor back to (1,1)." },
        ],
        hasPersonalNote: true,
    },
    "esc-bottom-right": {
        id: "esc-bottom-right",
        title: '"\\x1b[999C\\x1b[999B"',
        category: "vt100",
        summary:
            "Fallback trick to push the cursor to the bottom-right corner by chaining Cursor Forward (999C) and Cursor Down (999B).",
        note: "VT100 docs explicitly guarantee C (CUF) and B (CUD) clamp at screen edges, whereas \\x1b[999;999H behavior off-screen is unspecified.",
        hasPersonalNote: true,
    },
    "esc-dsr-cursor": {
        id: "esc-dsr-cursor",
        title: '"\\x1b[6n"',
        category: "vt100",
        summary:
            "VT100 Device Status Report (DSR) command 'n' with argument 6, asking the terminal to report the cursor's current row and column.",
        note: "Unlike display commands, the terminal answers back over STDIN_FILENO as an escape sequence like \\x1b[52;82R.",
        hasPersonalNote: true,
    },
    "esc-erase-line": {
        id: "esc-erase-line",
        title: '"\\x1b[K"',
        category: "vt100",
        summary:
            "VT100 Erase in Line (K) sequence clearing from the cursor to the end of the current line (argument 0 is the default).",
        details: [
            { label: "\\x1b[2K", text: "Erases the entire current line." },
            { label: "\\x1b[1K", text: "Erases from start of line to the cursor." },
            { label: "\\x1b[0K / \\x1b[K", text: "Erases from cursor to end of line — avoids full-screen \\x1b[2J flashing." },
        ],
        hasPersonalNote: true,
    },
    "esc-hide-cursor": {
        id: "esc-hide-cursor",
        title: '"\\x1b[?25l"',
        category: "vt100",
        summary:
            "VT100 Reset Mode (l) for private mode ?25 (DECTCEM), hiding the terminal cursor right before redrawing.",
        note: "Prevents the user from ever seeing the cursor briefly flash in the middle of the screen while rows are painted.",
        hasPersonalNote: true,
    },
    "esc-show-cursor": {
        id: "esc-show-cursor",
        title: '"\\x1b[?25h"',
        category: "vt100",
        summary:
            "VT100 Set Mode (h) for private mode ?25 (DECTCEM), making the cursor visible again at its final updated coordinates.",
        hasPersonalNote: true,
    },
    "esc-move-cursor": {
        id: "esc-move-cursor",
        title: '"\\x1b[%d;%dH"',
        category: "vt100",
        summary:
            "Formatted VT100 Cursor Position command moving the cursor to the exact 1-indexed (row;col) coordinates tracked by E.cy and E.cx.",
    },
    "esc-char": {
        id: "esc-char",
        title: "'\\x1b' (ESC = 27)",
        category: "vt100",
        summary:
            "ASCII Escape character (decimal 27, hex 0x1b). Every terminal special key (arrows, Page Up/Down, Home/End, Delete) begins with this byte.",
        note: "When editorReadKey() sees '\\x1b', it probes subsequent bytes with the VTIME=1 timeout: if no sequence follows, the user actually pressed the Escape key.",
    },
    "crlf-string": {
        id: "crlf-string",
        title: '"\\r\\n"',
        category: "vt100",
        summary:
            "Explicit Carriage Return + Line Feed required on every newline because raw mode disabled OPOST automatic translation.",
        hasPersonalNote: true,
    },
    "tilde-crlf-string": {
        id: "tilde-crlf-string",
        title: '"~\\r\\n"',
        category: "vt100",
        summary:
            "Draws a Vim-style empty-line tilde followed by CR+LF — which unintentionally pushes the cursor off the last row (fixed in Step 8).",
        hasPersonalNote: true,
    },

    // =========================================================================
    // INTERMEDIATE & ADVANCED C CONCEPTS
    // =========================================================================
    "struct-termios-copy": {
        id: "struct-termios-copy",
        title: "struct termios raw = orig_termios",
        category: "c-lang",
        summary:
            "Struct assignment in C copies the entire structure by value — performing a shallow copy.",
        codeExample: {
            label: "Shallow copy behavior in C",
            code: "struct Data { int *ptr; };\nint x = 10;\nstruct Data b = { &x };\nstruct Data c = b;  // b and c are separate structs,\n                    // but b.ptr and c.ptr share &x",
        },
        note: "Because struct termios holds flat scalar flags and an inline c_cc array (no heap pointers), shallow struct assignment safely duplicates all terminal settings.",
        hasPersonalNote: true,
    },
    "bitwise-clear": {
        id: "bitwise-clear",
        title: "&= ~(FLAGS)",
        category: "c-lang",
        summary:
            "Idiomatic C bit-clearing pattern: bitwise OR combines target flags, bitwise NOT (~) inverts every bit, and &= clears only those bits to 0 while preserving all others.",
        hasPersonalNote: true,
    },
    "bitwise-set": {
        id: "bitwise-set",
        title: "|= (CS8)",
        category: "c-lang",
        summary:
            "Bitwise OR-assignment sets specific bits to 1 without disturbing unrelated flags in the bitfield.",
    },
    atexit: {
        id: "atexit",
        title: "atexit(disableRawMode)",
        category: "c-lang",
        summary:
            "Registers a function pointer (void (*)(void)) with the C runtime to execute automatically when main() returns or exit() is called.",
        note: "Guarantees terminal state restoration on normal exits and die() errors (note: signals like SIGKILL still bypass atexit).",
    },
    iscntrl: {
        id: "iscntrl",
        title: "iscntrl(c)",
        category: "c-lang",
        summary:
            "Tests whether a byte is a non-printable ASCII control character (codes 0–31 and 127 DEL), vs printable ASCII (32–126).",
        note: "Intermediate C caveat: <ctype.h> functions expect an unsigned char value (or EOF); passing a negative signed char (>127) is undefined behavior.",
        hasPersonalNote: true,
    },
    "printf-fn": {
        id: "printf-fn",
        title: "printf(...)",
        category: "c-lang",
        summary:
            "Formatted stdout print used during early raw-input and cursor-query experiments; outputs explicit '\\r\\n' because OPOST is disabled.",
        note: "Prints decimal byte values and printable glyphs (or ASCII numbers for control characters) so we can inspect raw terminal bytes.",
    },
    perror: {
        id: "perror",
        title: "perror(s)",
        category: "c-lang",
        summary:
            "Prints the prefix string s followed by ': ' and the OS error message corresponding to the current errno value to stderr.",
    },
    exit: {
        id: "exit",
        title: "exit(status)",
        category: "c-lang",
        summary:
            "Terminates the process immediately, flushing stdio streams and running all functions registered via atexit() (restoring raw mode).",
    },
    "init-char-nul": {
        id: "init-char-nul",
        title: "char c = '\\0'",
        category: "c-lang",
        summary:
            "Explicitly zero-initializes c on each loop iteration. Without this, when read() times out (returns 0), c would keep stale/uninitialized stack data.",
        hasPersonalNote: true,
    },
    "const-char-ptr": {
        id: "const-char-ptr",
        title: "const char *",
        category: "c-lang",
        summary:
            "Pointer-to-const contract: the function can read the pointed bytes (and reassign the local pointer) without mutating the caller's string data.",
    },
    "ctrl-key-macro": {
        id: "ctrl-key-macro",
        title: "((k) & 0x1f)",
        category: "c-lang",
        summary:
            "Bitmask mapping any ASCII letter to its Ctrl-key code (1–26) by clearing the upper 3 bits and preserving the lower 5 bits.",
        codeExample: {
            label: "Why 0x1f (31 = 00011111₂) works",
            code: "'q'    = 113 = 01110001\n0x1f   =  31 = 00011111\n'q' & 0x1f   = 00010001 = 17 (Ctrl-Q)\n// Lower 5 bits match across Ctrl-A..Z (1..26) & a..z (97..122)",
        },
        note: "Parenthesizing both (k) and the whole macro prevents operator-precedence surprises during preprocessor text substitution.",
        hasPersonalNote: true,
    },
    CTRL_KEY: {
        id: "CTRL_KEY",
        title: "CTRL_KEY(k)",
        category: "editor",
        summary:
            "Function-like macro converting a letter like 'q' into its terminal Ctrl control byte (e.g. Ctrl-Q = 17).",
        hasPersonalNote: true,
    },
    "ctrl-key-call": {
        id: "ctrl-key-call",
        title: "CTRL_KEY('q')",
        category: "editor",
        summary:
            "Evaluates at compile time to 17 (Ctrl-Q), cleanly clearing the screen and exiting the editor loop with status 0.",
        hasPersonalNote: true,
    },
    "out-param-rows-cols": {
        id: "out-param-rows-cols",
        title: "int *rows, int *cols",
        category: "c-lang",
        summary:
            "Pointer out-parameters: because C functions return only one value, returning int status (0 / -1) while writing dimensions via pointers lets callers handle errors cleanly.",
    },
    "forced-fallback-branch": {
        id: "forced-fallback-branch",
        title: "1 || ioctl",
        category: "editor",
        summary:
            "Temporary short-circuit `1 || ...` added during development to force the fallback branch so we can test VT100 cursor-based sizing on macOS/Linux where ioctl() normally succeeds.",
        hasPersonalNote: true,
    },
    "pause-read-key": {
        id: "pause-read-key",
        title: "editorReadKey()",
        category: "editor",
        summary:
            "Temporary pause before returning -1 so you can visually verify the cursor moved to the bottom-right corner before die() clears the screen.",
        hasPersonalNote: true,
    },
    "sizeof-buf-minus-one": {
        id: "sizeof-buf-minus-one",
        title: "sizeof(buf) - 1",
        category: "c-lang",
        summary:
            "Reserves 1 byte at the end of the 32-byte stack buffer for the mandatory NUL terminator ('\\0').",
        note: "Important C rule: sizeof(buf) gives the full array byte size (32) here only because buf is a local array in scope — if passed to a function, it would decay to a pointer (8 bytes on 64-bit).",
    },
    "nul-terminate-buf": {
        id: "nul-terminate-buf",
        title: "buf[i] = '\\0'",
        category: "c-lang",
        summary:
            "Appends the NUL terminator byte (0) required by all C string functions (printf, sscanf, strlen) to know where the string ends.",
        hasPersonalNote: true,
    },
    "debug-print-buf": {
        id: "debug-print-buf",
        title: "&buf[1]",
        category: "c-lang",
        summary:
            "Address-of index 1: passes a char * starting one byte past '\\x1b' so printf displays '[52;82R' literally instead of letting the terminal swallow '\\x1b[' as an invisible escape code.",
        hasPersonalNote: true,
    },
    "sscanf-offset": {
        id: "sscanf-offset",
        title: "&buf[2]",
        category: "c-lang",
        summary:
            "Pointer arithmetic slicing past the validated 2-byte prefix (\"\\x1b[\") so sscanf() starts directly at the digits \"<rows>;<cols>\".",
    },
    sscanf: {
        id: "sscanf",
        title: "sscanf(str, fmt, ...)",
        category: "c-lang",
        summary:
            "Parses formatted data from a string already in memory (unlike scanf which reads stdin). Returns the number of successfully matched items (must equal 2 here).",
        details: [
            {
                label: "Why rows, cols (no &)",
                text: "rows and cols in getCursorPosition() are already int * pointers passed from the caller, so we pass them directly without &.",
            },
            {
                label: "printf family",
                text: "printf (stdout), fprintf (FILE * stream), sprintf (char * buffer), snprintf (bounded buffer).",
            },
            {
                label: "scanf family",
                text: "scanf (stdin), fscanf (FILE * stream), sscanf (in-memory string).",
            },
            {
                label: "FILE * vs fd",
                text: "FILE * fp = fopen(...) is a buffered stdio stream (fread/fwrite/fgets/fputs/feof/ferror), distinct from unbuffered POSIX integer file descriptors.",
            },
            {
                label: "string.h memory/str",
                text: "strlen, strcmp, strncmp, strcpy, strncpy, strcat, strchr, strstr, strtok, memcpy, memmove, memset, memcmp.",
            },
        ],
        hasPersonalNote: true,
    },
    "last-row-newline-guard": {
        id: "last-row-newline-guard",
        title: "y < E.screenrows - 1",
        category: "editor",
        summary:
            "Skips writing \"\\r\\n\" on the final screen row so the terminal doesn't scroll down by one line and leave the bottom row without a tilde.",
        hasPersonalNote: true,
    },
    "struct-abuf": {
        id: "struct-abuf",
        title: "struct abuf",
        category: "editor",
        summary:
            "Custom growable string buffer (pointer + explicit byte length) built because C has no native dynamic string type.",
        note: "Batching all terminal output into one abuf and calling write() once per frame eliminates screen flicker caused by pauses between many small write() calls.",
        hasPersonalNote: true,
    },
    ABUF_INIT: {
        id: "ABUF_INIT",
        title: "ABUF_INIT",
        category: "c-lang",
        summary:
            "Compound initializer macro `{NULL, 0}` serving as the constructor for an empty struct abuf.",
        note: "Initializing ab.b to NULL is essential: realloc(NULL, size) behaves identically to malloc(size) on the first append.",
    },
    "abuf-fields": {
        id: "abuf-fields",
        title: "ab->b / ab->len",
        category: "c-lang",
        summary:
            "Arrow operator dereferencing fields of the struct abuf pointer passed into abAppend/abFree, mutating the caller's buffer descriptor in place.",
    },
    realloc: {
        id: "realloc",
        title: "realloc(ptr, new_size)",
        category: "c-lang",
        summary:
            "Resizes an existing heap block (or allocates a fresh block if ptr is NULL), preserving old contents up to the smaller size and freeing the old block if relocated.",
        note: "Always assign realloc() to a temporary pointer (`new`) before checking `new == NULL` — assigning directly back to `ab->b` would leak the original pointer if allocation fails.",
    },
    memcpy: {
        id: "memcpy",
        title: "memcpy(dest, src, n)",
        category: "c-lang",
        summary:
            "Copies n raw bytes from src to dest without stopping at NUL bytes. Signature: void *memcpy(void *dest, const void *src, size_t n).",
        codeExample: {
            label: "Example byte copy",
            code: "char src[] = \"Hello\";\nchar dest[6];\nmemcpy(dest, src, 6); // copies H e l l o \\0",
        },
        note: "Requires non-overlapping memory regions (use memmove() when source and destination ranges may overlap).",
        hasPersonalNote: true,
    },
    "memcpy-append-dest": {
        id: "memcpy-append-dest",
        title: "&new[ab->len]",
        category: "c-lang",
        summary:
            "Pointer to the byte immediately after the existing buffer contents, so the incoming string s is appended right where the previous data ended.",
        hasPersonalNote: true,
    },
    free: {
        id: "free",
        title: "free(ab->b)",
        category: "c-lang",
        summary:
            "Releases the heap allocation created by realloc() at the end of every refresh cycle to avoid a memory leak per keypress.",
    },
    strlen: {
        id: "strlen",
        title: "strlen(buf)",
        category: "c-lang",
        summary:
            "Scans forward from buf until the first '\\0' byte to compute the byte length of the formatted cursor escape sequence.",
    },
    "sizeof-op": {
        id: "sizeof-op",
        title: "sizeof(...)",
        category: "c-lang",
        summary:
            "Compile-time operator yielding the byte size of an array or type. Safe for local arrays (`welcome[80]`, `buf[32]`), unlike decayed pointers.",
    },
    "unsigned-int-sizeof": {
        id: "unsigned-int-sizeof",
        title: "unsigned int i",
        category: "c-lang",
        summary:
            "Matches the unsigned type returned by sizeof(buf) (size_t) so `i < sizeof(buf) - 1` avoids signed/unsigned comparison warnings.",
    },
    "seq-buffer": {
        id: "seq-buffer",
        title: "char seq[3]",
        category: "editor",
        summary:
            "Small 3-byte lookahead buffer for multi-byte CSI/SS3 escape sequences (like \\x1b[A or \\x1b[5~) read after detecting an initial '\\x1b' byte.",
    },
    EDITOR_VERSION: {
        id: "EDITOR_VERSION",
        title: "EDITOR_VERSION",
        category: "editor",
        summary:
            "Compile-time string literal constant interpolated into the centered startup welcome banner.",
    },
    snprintf: {
        id: "snprintf",
        title: "snprintf(buf, size, fmt, ...)",
        category: "c-lang",
        summary:
            "Bounds-checked string formatting that writes at most size - 1 characters plus '\\0', preventing stack buffer overflows.",
        note: "Returns the length the formatted string would have been (excluding '\\0') — clamped against E.screencols so narrow terminals never overrun.",
    },
    "post-decrement-loop": {
        id: "post-decrement-loop",
        title: "padding-- / times--",
        category: "c-lang",
        summary:
            "Post-decrement loop idiom: evaluates the current counter before decrementing it, running exactly N iterations and exiting when the value reaches 0.",
    },
    "one-indexed-cursor": {
        id: "one-indexed-cursor",
        title: "E.cy + 1, E.cx + 1",
        category: "editor",
        summary:
            "Converts 0-indexed editor coordinates (E.cy, E.cx) to 1-indexed VT100 terminal coordinates — note row (cy) comes before column (cx) in CSI H.",
        hasPersonalNote: true,
    },
    "enum-editorKey": {
        id: "enum-editorKey",
        title: "enum editorKey",
        category: "c-lang",
        summary:
            "Assigns symbolic integer constants starting at 1000 (auto-incrementing 1001, 1002, ...) so virtual navigation keys lie safely outside the 0–255 char range and never collide with ASCII keys.",
        note: "Requires editorReadKey() and editorProcessKeypress() to use `int` instead of `char`, because values >= 1000 overflow an 8-bit char.",
        hasPersonalNote: true,
    },
    ARROW_KEYS: {
        id: "ARROW_KEYS",
        title: "ARROW_* (1000–1003)",
        category: "editor",
        summary:
            "Virtual key codes produced when editorReadKey() decodes the 3-byte VT100 arrow escape sequences \\x1b[A (Up), \\x1b[B (Down), \\x1b[C (Right), \\x1b[D (Left).",
    },
    PAGE_KEYS: {
        id: "PAGE_KEYS",
        title: "PAGE_UP / PAGE_DOWN",
        category: "editor",
        summary:
            "Virtual key codes decoded from 4-byte CSI tilde sequences: \\x1b[5~ (Page Up) and \\x1b[6~ (Page Down).",
        hasPersonalNote: true,
    },
    HOME_END_KEYS: {
        id: "HOME_END_KEYS",
        title: "HOME_KEY / END_KEY",
        category: "editor",
        summary:
            "Virtual key codes normalized across terminal emulators: Home sends \\x1b[1~, \\x1b[7~, \\x1b[H, or \\x1bOH; End sends \\x1b[4~, \\x1b[8~, \\x1b[F, or \\x1bOF.",
    },
    DEL_KEY: {
        id: "DEL_KEY",
        title: "DEL_KEY",
        category: "editor",
        summary:
            "Virtual key code for the Forward Delete key (\\x1b[3~). Decoded now so it doesn't leak stray escape characters into the editor; editing behavior will be wired up later.",
        hasPersonalNote: true,
    },
    "switch-block-scope": {
        id: "switch-block-scope",
        title: "{ int times = ...; }",
        category: "c-lang",
        summary:
            "C scoping rule: declaring a variable directly under a switch `case` label requires wrapping the branch in a `{ ... }` block so the declaration is a statement inside its own lexical scope.",
    },
    "seq0-zero-vs-O": {
        id: "seq0-zero-vs-O",
        title: "seq[0] == '0'",
        category: "editor",
        summary:
            "Attempted SS3 Home/End branch (for sequences starting with ESC O). Note: terminals actually send uppercase letter `'O'` (\\x1bOH / \\x1bOF), not digit `'0'`.",
        note: "Kept exactly as written in this tutorial step for faithful progression — swapping `'0'` -> `'O'` enables SS3 Home/End support.",
    },
    "end-key-row-bug": {
        id: "end-key-row-bug",
        title: "E.cx = E.screenrows - 1",
        category: "editor",
        summary:
            "Moves cursor toward the right edge on End. Note: this currently uses `E.screenrows - 1` instead of `E.screencols - 1`.",
        note: "Kept as written in this step; changing `screenrows` to `screencols` makes End jump to the true rightmost column.",
    },

    // =========================================================================
    // EDITOR STATE & FUNCTIONS
    // =========================================================================
    "struct-editorConfig": {
        id: "struct-editorConfig",
        title: "struct editorConfig",
        category: "editor",
        summary:
            "Central state structure holding cursor coordinates (cx, cy), terminal dimensions (screenrows, screencols), and the saved original termios struct.",
        hasPersonalNote: true,
    },
    "editor-state-E": {
        id: "editor-state-E",
        title: "E (global editorConfig)",
        category: "editor",
        summary:
            "Global instance of struct editorConfig holding the entire live state of the editor across input, rendering, and cleanup.",
        hasPersonalNote: true,
    },
    "cursor-cx-cy": {
        id: "cursor-cx-cy",
        title: "cx / cy",
        category: "editor",
        summary:
            "0-indexed horizontal column (cx) and vertical row (cy) of the cursor inside the terminal viewport, initialized to (0, 0) top-left.",
        hasPersonalNote: true,
    },
    "screen-dims": {
        id: "screen-dims",
        title: "screenrows / screencols",
        category: "editor",
        summary:
            "Detected height (rows) and width (columns) of the terminal window, populated once at startup in initEditor().",
    },
    "enableRawMode-v1": {
        id: "enableRawMode-v1",
        title: "enableRawMode()",
        category: "editor",
        summary:
            "First step toward raw mode: reads current terminal attributes via tcgetattr(), disables only ECHO via c_lflag &= ~(ECHO), and applies them with tcsetattr(..., TCSAFLUSH, ...).",
        note: "Input is still canonical (line-buffered until Enter) here — ICANON and the rest of the raw flags are cleared in Step 2.",
        hasPersonalNote: true,
    },
    enableRawMode: {
        id: "enableRawMode",
        title: "enableRawMode()",
        category: "editor",
        summary:
            "Saves original terminal attributes, registers disableRawMode() with atexit(), clears canonical/echo/signal/translation flags, and enables 100ms timed raw reads (VMIN=0, VTIME=1).",
        hasPersonalNote: true,
    },
    disableRawMode: {
        id: "disableRawMode",
        title: "disableRawMode()",
        category: "editor",
        summary:
            "Exit handler registered via atexit() that restores the saved orig_termios attributes when the editor terminates.",
    },
    die: {
        id: "die",
        title: "die(const char *s)",
        category: "editor",
        summary:
            "Fatal error handler: clears the screen, homes the cursor so the message isn't buried in editor UI, prints the errno reason via perror(), and exits with code 1.",
    },
    "editorReadKey-char": {
        id: "editorReadKey-char",
        title: "editorReadKey()",
        category: "editor",
        summary:
            "Blocking raw-key loop: keeps polling 1-byte read() across 100ms timeouts (ignoring EAGAIN) until a single character arrives.",
    },
    "editorReadKey-arrows": {
        id: "editorReadKey-arrows",
        title: "editorReadKey() -> int",
        category: "editor",
        summary:
            "Upgraded key decoder returning int instead of char so multi-byte VT100 escape sequences (\\x1b[A..D) map to enum values >= 1000 without colliding with ASCII.",
        note: "Reads up to 2 extra bytes after '\\x1b'; if either read times out (VTIME=1), it safely returns '\\x1b' (the Escape key itself).",
    },
    "editorReadKey-page": {
        id: "editorReadKey-page",
        title: "editorReadKey() (CSI digit~)",
        category: "editor",
        summary:
            "Extends the escape-sequence state machine to detect digit codes after '\\x1b[' followed by '~', decoding \\x1b[5~ (PAGE_UP) and \\x1b[6~ (PAGE_DOWN).",
        hasPersonalNote: true,
    },
    "editorReadKey-home-end": {
        id: "editorReadKey-home-end",
        title: "editorReadKey() (Home/End)",
        category: "editor",
        summary:
            "Handles terminal-emulator fragmentation by mapping all common Home (\\x1b[1~, \\x1b[7~, \\x1b[H, \\x1bOH) and End (\\x1b[4~, \\x1b[8~, \\x1b[F, \\x1bOF) sequences.",
    },
    "editorReadKey-del": {
        id: "editorReadKey-del",
        title: "editorReadKey() (+ DEL_KEY)",
        category: "editor",
        summary:
            "Complete Step-15 navigation input decoder handling ASCII keys, arrows, Page Up/Down, Home/End, and Delete (\\x1b[3~).",
    },
    "getCursorPosition-debug": {
        id: "getCursorPosition-debug",
        title: "getCursorPosition()",
        category: "editor",
        summary:
            "Sends VT100 DSR (\\x1b[6n) to query cursor coordinates and prints each raw byte returned on stdin so we can observe the \\x1b[rows;colsR response format before parsing it.",
        hasPersonalNote: true,
    },
    "getCursorPosition-buffer": {
        id: "getCursorPosition-buffer",
        title: "getCursorPosition()",
        category: "editor",
        summary:
            "Captures the \\x1b[rows;colsR reply byte-by-byte into a 32-byte buffer up to 'R', NUL-terminates it, and prints &buf[1] to verify the buffered string.",
        hasPersonalNote: true,
    },
    "getCursorPosition-parse": {
        id: "getCursorPosition-parse",
        title: "getCursorPosition(rows, cols)",
        category: "editor",
        summary:
            "Queries the terminal via \\x1b[6n, buffers the reply until 'R', verifies the '\\x1b[' prefix, and extracts integer row/col dimensions via sscanf().",
    },
    "getWindowSize-ioctl": {
        id: "getWindowSize-ioctl",
        title: "getWindowSize(rows, cols)",
        category: "editor",
        summary:
            "Queries terminal dimensions using ioctl(STDOUT_FILENO, TIOCGWINSZ, &ws), checking both error return (-1) and invalid zero width.",
    },
    "getWindowSize-fallback": {
        id: "getWindowSize-fallback",
        title: "getWindowSize(rows, cols)",
        category: "editor",
        summary:
            "Two-tier window sizing: tries fast ioctl(TIOCGWINSZ) first, and falls back to moving the cursor to the bottom-right corner (\\x1b[999C\\x1b[999B) and querying getCursorPosition().",
        hasPersonalNote: true,
    },
    abAppend: {
        id: "abAppend",
        title: "abAppend(ab, s, len)",
        category: "editor",
        summary:
            "Appends len bytes from s onto the dynamic append buffer using realloc() + memcpy(&new[ab->len], ...), updating pointer and length.",
        hasPersonalNote: true,
    },
    abFree: {
        id: "abFree",
        title: "abFree(ab)",
        category: "editor",
        summary:
            "Deallocates the append buffer's heap memory after each frame has been written to STDOUT_FILENO.",
    },
    "editorDrawRows-naive": {
        id: "editorDrawRows-naive",
        title: "editorDrawRows()",
        category: "editor",
        summary:
            "Draws E.screenrows rows of \"~\\r\\n\" directly via individual write() calls. Leaves the bottom row without a tilde because the final \\r\\n scrolls the screen.",
        hasPersonalNote: true,
    },
    "editorDrawRows-fixed": {
        id: "editorDrawRows-fixed",
        title: "editorDrawRows()",
        category: "editor",
        summary:
            "Fixes the missing bottom-row tilde by writing \"\\r\\n\" only when y < E.screenrows - 1.",
        hasPersonalNote: true,
    },
    "editorDrawRows-abuf": {
        id: "editorDrawRows-abuf",
        title: "editorDrawRows(&ab)",
        category: "editor",
        summary:
            "Appends each row's tilde, per-line erase (\\x1b[K), and line break into struct abuf instead of calling write() repeatedly inside the loop.",
    },
    "editorDrawRows-welcome": {
        id: "editorDrawRows-welcome",
        title: "editorDrawRows(&ab)",
        category: "editor",
        summary:
            "Renders tildes across all rows and centers the formatted version banner at y == E.screenrows / 3, truncating gracefully on narrow terminals.",
    },
    "editorRefreshScreen-direct": {
        id: "editorRefreshScreen-direct",
        title: "editorRefreshScreen()",
        category: "editor",
        summary:
            "Clears the whole screen (\\x1b[2J), homes the cursor (\\x1b[H), draws tildes, and returns the cursor to top-left using direct write() calls.",
    },
    "editorRefreshScreen-abuf": {
        id: "editorRefreshScreen-abuf",
        title: "editorRefreshScreen()",
        category: "editor",
        summary:
            "Flicker-free frame pipeline: initializes abuf, hides cursor (\\x1b[?25l), redraws rows with per-line \\x1b[K, restores cursor, flushes in one write(), and frees memory.",
        hasPersonalNote: true,
    },
    "editorRefreshScreen-cursor": {
        id: "editorRefreshScreen-cursor",
        title: "editorRefreshScreen()",
        category: "editor",
        summary:
            "Flicker-free buffered render that finishes by positioning the visible cursor at 1-indexed (E.cy + 1, E.cx + 1) via \\x1b[%d;%dH.",
    },
    "editorMoveCursor-wasd": {
        id: "editorMoveCursor-wasd",
        title: "editorMoveCursor(char key)",
        category: "editor",
        summary:
            "Early cursor-movement prototype mutating E.cx / E.cy on 'w', 'a', 's', 'd' before arrow-key decoding and screen-edge bounds are added.",
        hasPersonalNote: true,
    },
    "editorMoveCursor-bounded": {
        id: "editorMoveCursor-bounded",
        title: "editorMoveCursor(int key)",
        category: "editor",
        summary:
            "Moves E.cx / E.cy for ARROW_* virtual keys while clamping within [0, screencols - 1] and [0, screenrows - 1] so the cursor never leaves the screen.",
    },
    editorProcessKeypress: {
        id: "editorProcessKeypress",
        title: "editorProcessKeypress()",
        category: "editor",
        summary:
            "Top-level input dispatcher: fetches the next decoded keypress via editorReadKey() and executes editor actions (quit, cursor navigation, paging, edges).",
    },
    initEditor: {
        id: "initEditor",
        title: "initEditor()",
        category: "editor",
        summary:
            "Initializes editor state fields (starting cursor coordinates and terminal dimensions via getWindowSize()) before entering the main event loop.",
    },
};
