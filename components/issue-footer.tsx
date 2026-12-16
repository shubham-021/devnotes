import { Github } from "lucide-react";
import { cn } from "@/lib/utils";

const ISSUES_URL = "https://github.com/shubham-021/devnotes/issues";

export function IssueFooter({ className }: { className?: string }) {
    return (
        <footer
            className={cn(
                "mt-12 pt-5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2.5 text-[12px] text-[var(--text-muted)]",
                className
            )}
        >
            <span>Found a bug or something explained incorrectly?</span>
            <a
                href={ISSUES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4 decoration-[var(--border-hairline)] hover:decoration-[var(--border-strong)] transition-colors"
            >
                <Github className="w-3.5 h-3.5 shrink-0" />
                <span>Report an issue</span>
            </a>
        </footer>
    );
}
