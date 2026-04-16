import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import DotPattern from "@/components/ui/dot-pattern";
import { AuthProvider } from "@/contexts/AuthContext";
import { WatchlistProvider } from "@/contexts/WatchlistContext";
import { WatchedProvider } from "@/contexts/WatchedContext";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata = {
    metadataBase: new URL(siteUrl),
    title: {
        default: "LayerOne",
        template: "%s | LayerOne",
    },
    description:
        "Découvrez, suivez et organisez vos films et séries préférés avec LayerOne.",
    applicationName: "LayerOne",
    keywords: [
        "films",
        "series",
        "watchlist",
        "cinema",
        "streaming",
        "LayerOne",
    ],
    authors: [{ name: "LayerOne" }],
    creator: "LayerOne",
    publisher: "LayerOne",
    alternates: {
        canonical: "/",
    },
    openGraph: {
        type: "website",
        locale: "fr_FR",
        url: "/",
        siteName: "LayerOne",
        title: "LayerOne",
        description:
            "Découvrez, suivez et organisez vos films et séries préférés avec LayerOne.",
    },
    twitter: {
        card: "summary_large_image",
        title: "LayerOne",
        description:
            "Découvrez, suivez et organisez vos films et séries préférés avec LayerOne.",
    },
    robots: {
        index: true,
        follow: true,
    },
};

export default function RootLayout({ children }) {
    return (
        <html lang="fr" className="dark">
            <body
                className={`${geistSans.variable} ${geistMono.variable} antialiased relative`}
            >
                <a
                    href="#main-content"
                    className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:bg-white focus:text-black focus:px-4 focus:py-2 focus:rounded"
                >
                    Aller au contenu principal
                </a>
                <DotPattern />
                <div className="relative z-10">
                    <AuthProvider>
                        <WatchlistProvider>
                            <WatchedProvider>
                                <main id="main-content">{children}</main>
                            </WatchedProvider>
                        </WatchlistProvider>
                    </AuthProvider>
                </div>
            </body>
        </html>
    );
}
