import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { navigation, getModuleFirstHref } from "@/lib/navigation";
import { IssueFooter } from "@/components/issue-footer";

const moduleDescriptions: Record<string, string> = {
    "Bubble Tea": "Terminal UIs in Go with the Elm Architecture",
    Go: "Types, pointers, interfaces, generics, and concurrency",
    Rust: "Ownership, borrowing, traits, pattern matching, and smart pointers",
    TypeScript: "Type system, generics, utility types, and Zod validation",
    DevOps: "Git, Docker, and CI/CD pipelines",
    "DSA with C++": "Memory, headers, STL containers, and classic algorithms",
    Monorepo: "Workspace architecture and Turborepo pipelines",
    React: "Rendering model, hooks, state, context, and routing",
    "Next.js": "Rendering strategies, RSC, API routes, and server actions",
    "Node.js": "Event loop, streams, buffers, auth, and CLI tooling",
    "Express.js": "Middleware, router architecture, request and response lifecycles",
    Random: "Linux internals, shells, TTY/PTY, networking, SSH, and WebSockets",
    GenAI: "Transformers, prompting, RAG, LangChain, LangGraph, and MCP",
    "System Design": "Rate limiting, caching, load balancing, and DB concurrency",
    "Text Editor": "Step-by-step C terminal text editor built from scratch",
};

const totalTopics = navigation.reduce((sum, section) => sum + section.items.length, 0);

export default function HomePage() {
    return (
        <div className="max-w-[var(--content-max-width)] mx-auto px-5 sm:px-8 py-10 sm:py-14 transition-[max-width] duration-200">
            <header className="space-y-3">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-widest text-[var(--text-muted)]">
                    <span>Overview</span>
                    <span className="tabular-nums">
                        {navigation.length} modules · {totalTopics} notes
                    </span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)]">
                    DevNotes
                </h1>
                <p className="text-[var(--doc-font-size)] leading-[var(--doc-line-height)] text-[var(--text-muted)] max-w-xl">
                    A personal reference for programming concepts, systems fundamentals, and architectural patterns.
                </p>
            </header>

            <hr className="my-8 border-0 border-t border-[var(--border-hairline)]" />

            <section aria-label="Disclaimer" className="space-y-2">
                <h2 className="text-xs font-mono uppercase tracking-widest text-[var(--text-muted)]">
                    Disclaimer
                </h2>
                <p className="text-[var(--doc-font-size)] leading-[var(--doc-line-height)] text-[var(--text-secondary)]">
                    These notes reflect my personal understanding of the topics covered. While I strive for accuracy, some content may contain errors, oversimplifications, or interpretations that differ from established conventions. Readers are encouraged to verify information against official documentation and authoritative sources.
                </p>
            </section>

            <hr className="my-8 border-0 border-t border-[var(--border-hairline)]" />

            <section aria-label="Modules" className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-xs font-mono uppercase tracking-widest text-[var(--text-muted)]">
                        Modules
                    </h2>
                    <span className="text-[11px] font-mono text-[var(--text-muted)]">
                        Click any module to begin
                    </span>
                </div>

                <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
                    {navigation.map((section) => (
                        <Link
                            key={section.title}
                            href={getModuleFirstHref(section)}
                            prefetch
                            className="group flex items-baseline justify-between gap-4 py-3.5 transition-colors hover:bg-[var(--surface-subtle)] -mx-3 px-3 rounded-md"
                        >
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="text-[14.5px] font-medium text-[var(--text-primary)]">
                                        {section.title}
                                    </span>
                                    <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-0 -translate-x-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-x-0" />
                                </div>
                                {moduleDescriptions[section.title] && (
                                    <p className="mt-0.5 text-[12.5px] text-[var(--text-muted)] truncate">
                                        {moduleDescriptions[section.title]}
                                    </p>
                                )}
                            </div>

                            <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                                {section.items.length}{" "}
                                {section.items.length === 1 ? "note" : "notes"}
                            </span>
                        </Link>
                    ))}
                </div>
            </section>

            <IssueFooter />
        </div>
    );
}
