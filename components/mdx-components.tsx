import type { ComponentPropsWithoutRef } from "react";
import Link from "next/link";
import { CodeBlock } from "@/components/code-block";
import { EditorStep } from "@/components/editor-step";
import { cn } from "@/lib/utils";

function Anchor({ href = "", className, children, ...props }: ComponentPropsWithoutRef<"a">) {
    const isExternal = href.startsWith("http://") || href.startsWith("https://");
    const linkClass = cn(
        "underline underline-offset-4 decoration-[var(--border-strong)] text-[var(--text-primary)] hover:decoration-[var(--text-primary)] transition-colors",
        className
    );

    if (isExternal) {
        return (
            <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
                {...props}
            >
                {children}
            </a>
        );
    }

    return (
        <Link href={href} className={linkClass} {...props}>
            {children}
        </Link>
    );
}

export const mdxComponents = {
    h1: ({ className, ...props }: ComponentPropsWithoutRef<"h1">) => (
        <h1
            className={cn(
                "text-[1.65em] sm:text-[1.9em] font-semibold tracking-tight text-[var(--text-primary)] mt-10 mb-4 first:mt-0 scroll-mt-28",
                className
            )}
            {...props}
        />
    ),
    h2: ({ className, ...props }: ComponentPropsWithoutRef<"h2">) => (
        <h2
            className={cn(
                "text-[1.28em] sm:text-[1.42em] font-semibold tracking-tight text-[var(--text-primary)] mt-10 mb-3 pb-2 border-b border-[var(--border-hairline)] scroll-mt-28",
                className
            )}
            {...props}
        />
    ),
    h3: ({ className, ...props }: ComponentPropsWithoutRef<"h3">) => (
        <h3
            className={cn(
                "text-[1.08em] sm:text-[1.16em] font-semibold tracking-tight text-[var(--text-primary)] mt-7 mb-2.5 scroll-mt-28",
                className
            )}
            {...props}
        />
    ),
    h4: ({ className, ...props }: ComponentPropsWithoutRef<"h4">) => (
        <h4
            className={cn(
                "text-[1em] font-semibold text-[var(--text-primary)] mt-5 mb-2 scroll-mt-28",
                className
            )}
            {...props}
        />
    ),
    p: ({ className, ...props }: ComponentPropsWithoutRef<"p">) => (
        <p
            className={cn(
                "text-[1em] leading-[var(--doc-line-height)] text-[var(--text-secondary)] my-4",
                className
            )}
            {...props}
        />
    ),
    a: Anchor,
    strong: ({ className, ...props }: ComponentPropsWithoutRef<"strong">) => (
        <strong
            className={cn("font-semibold text-[var(--text-primary)]", className)}
            {...props}
        />
    ),
    em: ({ className, ...props }: ComponentPropsWithoutRef<"em">) => (
        <em className={cn("italic text-[var(--text-secondary)]", className)} {...props} />
    ),
    ul: ({ className, ...props }: ComponentPropsWithoutRef<"ul">) => (
        <ul
            className={cn(
                "my-4 pl-5 list-disc space-y-1.5 text-[1em] leading-[var(--doc-line-height)] text-[var(--text-secondary)] marker:text-[var(--text-muted)]",
                className
            )}
            {...props}
        />
    ),
    ol: ({ className, ...props }: ComponentPropsWithoutRef<"ol">) => (
        <ol
            className={cn(
                "my-4 pl-5 list-decimal space-y-1.5 text-[1em] leading-[var(--doc-line-height)] text-[var(--text-secondary)] marker:text-[var(--text-muted)]",
                className
            )}
            {...props}
        />
    ),
    li: ({ className, ...props }: ComponentPropsWithoutRef<"li">) => (
        <li className={cn("pl-1", className)} {...props} />
    ),
    blockquote: ({ className, ...props }: ComponentPropsWithoutRef<"blockquote">) => (
        <blockquote
            className={cn(
                "my-5 border-l-2 border-[var(--border-strong)] pl-4 py-0.5 text-[0.96em] text-[var(--text-muted)] [&>p]:my-1.5 [&>p]:text-[var(--text-muted)]",
                className
            )}
            {...props}
        />
    ),
    hr: ({ className, ...props }: ComponentPropsWithoutRef<"hr">) => (
        <hr
            className={cn("my-8 border-0 border-t border-[var(--border-hairline)]", className)}
            {...props}
        />
    ),
    table: ({ className, ...props }: ComponentPropsWithoutRef<"table">) => (
        <div className="my-6 w-full overflow-x-auto rounded-lg border border-[var(--border-hairline)]">
            <table
                className={cn("w-full border-collapse text-left text-[0.88em]", className)}
                {...props}
            />
        </div>
    ),
    thead: ({ className, ...props }: ComponentPropsWithoutRef<"thead">) => (
        <thead
            className={cn("border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]", className)}
            {...props}
        />
    ),
    tbody: ({ className, ...props }: ComponentPropsWithoutRef<"tbody">) => (
        <tbody className={cn("divide-y divide-[var(--border-hairline)]", className)} {...props} />
    ),
    tr: ({ className, ...props }: ComponentPropsWithoutRef<"tr">) => (
        <tr className={cn("transition-colors", className)} {...props} />
    ),
    th: ({ className, ...props }: ComponentPropsWithoutRef<"th">) => (
        <th
            className={cn(
                "px-3.5 py-2.5 font-mono text-[11.5px] uppercase tracking-wider font-medium text-[var(--text-muted)] whitespace-nowrap",
                className
            )}
            {...props}
        />
    ),
    td: ({ className, ...props }: ComponentPropsWithoutRef<"td">) => (
        <td
            className={cn("px-3.5 py-2.5 text-[var(--text-secondary)] align-top", className)}
            {...props}
        />
    ),
    img: ({ className, alt = "", ...props }: ComponentPropsWithoutRef<"img">) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            alt={alt}
            className={cn("my-6 max-w-full h-auto rounded-lg border border-[var(--border-hairline)]", className)}
            {...props}
        />
    ),
    pre: CodeBlock,
    EditorStep,
};
