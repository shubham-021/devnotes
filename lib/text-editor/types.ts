export type AnnotationCategory = "posix" | "vt100" | "c-lang" | "editor";

export interface AnnotationDetailItem {
    label?: string;
    text: string;
}

export interface CodeAnnotation {
    id: string;
    /** Display token/signature shown in the hover card header */
    title: string;
    category: AnnotationCategory;
    /** 1-2 sentence core explanation of what it is and why it's used here */
    summary: string;
    /** Structured breakdown bullets (flags, options, memory layout, etc.) */
    details?: AnnotationDetailItem[];
    /** Optional compact C / binary example snippet inside the card */
    codeExample?: {
        label?: string;
        code: string;
    };
    /** Optional editor-specific rationale, OS quirk, or intermediate C gotcha */
    note?: string;
    /** Marks insights directly derived from personal study notes */
    hasPersonalNote?: boolean;
}

export interface EditorStep {
    /** Slug suffix e.g. "01-turning-off-echo" */
    slug: string;
    stepNumber: number;
    title: string;
    chapter: string;
    description: string;
    /** Clean C source code for this step (comments stripped) */
    code: string;
    /** Ordered list of annotation IDs newly highlighted as concepts for this step */
    newConceptIds: string[];
    /** Optional note shown on the step bar (e.g., Chapter 3 baseline) */
    stepNote?: string;
}

export type CSyntaxKind =
    | "keyword"
    | "directive"
    | "string"
    | "number"
    | "type"
    | "constant"
    | "function"
    | "plain";

export interface SyntaxToken {
    text: string;
    kind: CSyntaxKind;
}

export interface LineSegment {
    text: string;
    annotationId?: string;
    category?: AnnotationCategory;
    tokens: SyntaxToken[];
}

export interface TokenizedLine {
    lineNumber: number;
    raw: string;
    isChanged: boolean;
    segments: LineSegment[];
}

export interface DiffStats {
    added: number;
    removed: number;
}
