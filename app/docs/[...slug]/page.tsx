import { notFound, redirect } from "next/navigation";
import { getAllDocs, getDocBySlug } from "@/lib/mdx";
import { getModuleContext } from "@/lib/navigation";
import { DocStage } from "@/components/doc-stage";

interface DocPageProps {
    params: Promise<{ slug: string[] }>;
}

export async function generateStaticParams() {
    const docs = getAllDocs();
    return docs
        .filter((doc) => !(doc.slug.length === 1 && doc.slug[0] === "overview"))
        .map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({ params }: DocPageProps) {
    const { slug } = await params;

    if (slug.length === 1 && slug[0] === "overview") {
        return {
            title: "DevNotes",
            description: "A personal reference for programming concepts and patterns",
        };
    }

    const doc = await getDocBySlug(slug);
    if (!doc) return { title: "Not Found" };

    return {
        title: `${doc.frontmatter.title} | DevNotes`,
        description: doc.frontmatter.description,
    };
}

export default async function DocPage({ params }: DocPageProps) {
    const { slug } = await params;

    if (slug.length === 1 && slug[0] === "overview") {
        redirect("/");
    }

    const moduleContext = getModuleContext(slug);
    if (!moduleContext) {
        notFound();
    }

    const doc = await getDocBySlug(slug);
    if (!doc) {
        notFound();
    }

    return (
        <DocStage
            slugKey={moduleContext.item.slug}
            moduleTitle={moduleContext.section.title}
            itemIndex={moduleContext.itemIndex}
            totalItems={moduleContext.section.items.length}
            title={doc.frontmatter.title}
            description={doc.frontmatter.description}
            prev={
                moduleContext.prev
                    ? {
                          title: moduleContext.prev.title,
                          slug: moduleContext.prev.slug,
                      }
                    : null
            }
            next={
                moduleContext.next
                    ? {
                          title: moduleContext.next.title,
                          slug: moduleContext.next.slug,
                      }
                    : null
            }
        >
            {doc.content}
        </DocStage>
    );
}
