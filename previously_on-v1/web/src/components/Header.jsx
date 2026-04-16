"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import Searchbar from "@/components/Searchbar";
import ProfileButton from "@/components/ProfileButton";
import ShinyText from "@/components/ShinyText";

export default function Header() {
    const pathname = usePathname();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const navigationItems = [
        { href: "/home", label: "Films", current: pathname === "/home" },
        { href: "/series", label: "Séries", current: pathname === "/series" },
        {
            href: "/watchlist",
            label: "Watchlist",
            current: pathname === "/watchlist",
        },
        {
            href: "/test-torrent",
            label: "Test Torrent",
            current: pathname === "/test-torrent",
        },
        {
            href: "/test-torrent-alt",
            label: "Torrent Alt",
            current: pathname === "/test-torrent-alt",
        },
        {
            href: "/test-torrent-debug",
            label: "Debug",
            current: pathname === "/test-torrent-debug",
        },
    ];

    return (
        <header className="w-full border-b border-gray-800/50 bg-black/50 backdrop-blur-sm sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4 py-4">
                <div className="flex justify-between items-center">
                    <div className="flex items-center">
                        <Link href="/home" className="group">
                            {/* <h1 className=" font-black leading-none bg-gradient-to-r from-red-400 via-red-500 to-red-300 bg-clip-text text-transparent group-hover:from-red-300 group-hover:via-red-400 group-hover:to-red-200 transition-all duration-300">
                                LayerOne
                            </h1> */}
                            <ShinyText
                                text="LayerOne"
                                disabled={false}
                                speed={3}
                                className="title text-2xl md:text-3xl leading-none"
                            />
                        </Link>
                    </div>

                    <nav
                        className="hidden md:flex items-center space-x-8"
                        aria-label="Navigation principale"
                    >
                        {navigationItems.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                aria-current={item.current ? "page" : undefined}
                                className={`text-sm font-medium transition-colors duration-200 hover:text-white ${
                                    item.current
                                        ? "text-white border-b-2 border-red-500 pb-1"
                                        : "text-gray-300 hover:text-white"
                                }`}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="flex items-center space-x-4">
                        <Searchbar />
                        <ProfileButton />
                    </div>

                    <div className="md:hidden">
                        <button
                            type="button"
                            className="text-gray-400 hover:text-white transition-all duration-300 transform hover:scale-110"
                            onClick={() =>
                                setIsMobileMenuOpen(!isMobileMenuOpen)
                            }
                            aria-label="Basculer le menu mobile"
                            aria-expanded={isMobileMenuOpen}
                            aria-controls="mobile-main-nav"
                        >
                            <svg
                                className="w-6 h-6 transition-transform duration-300"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                {isMobileMenuOpen ? (
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M6 18L18 6M6 6l12 12"
                                    />
                                ) : (
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M4 6h16M4 12h16M4 18h16"
                                    />
                                )}
                            </svg>
                        </button>
                    </div>
                </div>

                {isMobileMenuOpen && (
                    <div
                        id="mobile-main-nav"
                        className="md:hidden mt-4 pt-4 border-t border-gray-800/50 animate-in slide-in-from-top-2 duration-300"
                    >
                        <nav
                            className="flex flex-col space-y-2"
                            aria-label="Navigation principale mobile"
                        >
                            {navigationItems.map((item, index) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    aria-current={
                                        item.current ? "page" : undefined
                                    }
                                    className={`text-sm font-medium py-2 px-3 rounded transition-all duration-300 transform hover:translate-x-2 hover:scale-105 ${
                                        item.current
                                            ? "text-white bg-red-500/20 border-l-4 border-red-500 shadow-lg"
                                            : "text-gray-300 hover:text-white hover:bg-gray-800/50 hover:shadow-md"
                                    }`}
                                    style={{
                                        animationDelay: `${index * 50}ms`,
                                        animation: `fadeInUp 0.4s ease-out ${
                                            index * 50
                                        }ms both`,
                                    }}
                                    onClick={() => setIsMobileMenuOpen(false)}
                                >
                                    {item.label}
                                </Link>
                            ))}
                        </nav>
                    </div>
                )}
            </div>
        </header>
    );
}
