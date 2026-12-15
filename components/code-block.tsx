"use client";

import { useState, useRef, isValidElement, type ReactNode } from "react";
import { Copy, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface CodeBlockProps {
    children: ReactNode;
    className?: string;
}

function extractLanguage(children: ReactNode): string | null {
    if (!isValidElement<{ className?: string }>(children)) return null;
    const cls = children.props.className || "";
    const match = cls.match(/language-([a-zA-Z0-9_-]+)/);
    return match ? match[1] : null;
}

export function CodeBlock({ children, className, ...props }: CodeBlockProps) {
    const [copied, setCopied] = useState(false);
    const preRef = useRef<HTMLPreElement>(null);
    const language = extractLanguage(children);

    const handleCopy = async () => {
        if (!preRef.current) return;
        const codeElement = preRef.current.querySelector("code");
        const text = codeElement?.textContent || preRef.current.textContent || "";

        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch (err) {
            console.error("Failed to copy:", err);
        }
    };

    return (
        <div className="relative group my-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-code)] overflow-hidden">
            <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
                {language && (
                    <span className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded text-[var(--text-muted)] opacity-70 group-hover:opacity-100 transition-opacity select-none">
                        {language}
                    </span>
                )}
                <button
                    type="button"
                    onClick={handleCopy}
                    className={cn(
                        "copy-button p-1.5 rounded-md border transition-all duration-150 cursor-pointer",
                        "border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--text-muted)]",
                        "hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]",
                        "lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100",
                        copied && "opacity-100 text-[var(--text-primary)]"
                    )}
                    aria-label={copied ? "Copied" : "Copy code"}
                >
                    {copied ? (
                        <Check className="w-3.5 h-3.5" />
                    ) : (
                        <Copy className="w-3.5 h-3.5" />
                    )}
                </button>
            </div>
            <pre
                ref={preRef}
                className={cn(
                    "overflow-x-auto p-3.5 sm:p-4 pr-14 text-[12px] sm:text-[13px] leading-[1.6] font-mono m-0",
                    className
                )}
                {...props}
            >
                {children}
            </pre>
        </div>
    );
}
