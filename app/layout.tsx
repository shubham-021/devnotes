import type { Metadata } from "next";
import { DM_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { ThemeProvider } from "@/lib/theme-context";
import { FontProvider } from "@/lib/font-context";
import { ViewProvider } from "@/lib/view-context";
import { NavProvider } from "@/lib/nav-context";
import { AmbienceBackdrop } from "@/components/ambience-backdrop";
import { TopNav } from "@/components/top-nav";
import "./globals.css";

const dmMono = DM_Mono({
    subsets: ["latin"],
    variable: "--font-mono",
    weight: ["300", "400", "500"],
});

export const metadata: Metadata = {
    title: "DevNotes",
    description: "A personal reference for programming concepts and patterns",
};

const initScript = `(function(){try{var r=document.documentElement;var isMobile=window.matchMedia("(max-width: 767px)").matches;var a=localStorage.getItem("devnotes-ambience");if(!a){var lt=localStorage.getItem("devnotes-theme");a=lt==="light"||lt==="dark"?lt:"system";}var sysDark=window.matchMedia("(prefers-color-scheme: dark)").matches;var ra=a==="system"?(sysDark?"dark":"light"):a;var pol=(ra==="light"||ra==="sunny"||ra==="rainy")?"light":"dark";if(isMobile){ra=pol;}r.setAttribute("data-ambience",ra);r.setAttribute("data-theme",pol);r.classList.remove("light","dark");r.classList.add(pol);var m=localStorage.getItem("devnotes-modules-expanded");if(m==="false"){r.classList.add("preload-modules-collapsed");}if(!isMobile){var vs=localStorage.getItem("devnotes-view-settings");if(vs){var p=JSON.parse(vs);var wm={standard:"48rem",wide:"60rem","extra-wide":"75rem"};var lm={compact:"1.6",default:"1.75",relaxed:"1.9"};if(p.readingWidth&&wm[p.readingWidth])r.style.setProperty("--content-max-width",wm[p.readingWidth]);if(p.fontSize)r.style.setProperty("--doc-font-size",p.fontSize+"px");if(p.lineHeight&&lm[p.lineHeight])r.style.setProperty("--doc-line-height",lm[p.lineHeight]);}}}catch(e){}})();`;

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className={dmMono.variable} suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: initScript }} />
            </head>
            <body className="font-mono antialiased min-h-screen transition-colors duration-300">
                <ThemeProvider>
                    <FontProvider>
                        <ViewProvider>
                            <NavProvider>
                                <AmbienceBackdrop />
                                <TopNav />
                                <main className="relative z-10 min-w-0">{children}</main>
                            </NavProvider>
                        </ViewProvider>
                    </FontProvider>
                </ThemeProvider>
                <Analytics />
            </body>
        </html>
    );
}
