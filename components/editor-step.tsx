import { ANNOTATIONS } from "@/lib/text-editor/annotations";
import { tokenizeStepCode } from "@/lib/text-editor/c-tokenizer";
import {
    getEditorStepBySlug,
    getStepNeighbors,
} from "@/lib/text-editor/steps";
import type { CodeAnnotation } from "@/lib/text-editor/types";
import { InteractiveCodeViewer } from "./interactive-code-viewer";

interface EditorStepProps {
    id: string;
}

export function EditorStep({ id }: EditorStepProps) {
    const step = getEditorStepBySlug(id);
    if (!step) {
        return (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
                Missing editor step definition for: <code>{id}</code>
            </div>
        );
    }

    const { prev, next } = getStepNeighbors(step.stepNumber);
    const { lines, usedAnnotationIds } = tokenizeStepCode(
        step.code,
        prev?.code ?? null,
        step.stepNumber,
        ANNOTATIONS
    );

    const stepAnnotations: Record<string, CodeAnnotation> = {};
    for (const annId of usedAnnotationIds) {
        if (ANNOTATIONS[annId]) {
            stepAnnotations[annId] = ANNOTATIONS[annId];
        }
    }

    return (
        <InteractiveCodeViewer
            code={step.code}
            lines={lines}
            annotations={stepAnnotations}
            prevStep={prev ? { slug: prev.slug, title: prev.title } : null}
            nextStep={next ? { slug: next.slug, title: next.title } : null}
        />
    );
}
