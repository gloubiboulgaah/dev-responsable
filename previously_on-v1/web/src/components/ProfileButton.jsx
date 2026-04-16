"use client";

import { User } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useRef, useEffect } from "react";

export default function ProfileButton() {
    const { logout } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const timeoutRef = useRef(null);
    const containerRef = useRef(null);

    const handleMouseEnter = () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
        setIsOpen(true);
    };

    const handleMouseLeave = () => {
        // Délai de 300ms avant de fermer pour laisser le temps de naviguer
        timeoutRef.current = setTimeout(() => {
            setIsOpen(false);
        }, 300);
    };

    // Fermer le menu si on clique ailleurs
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, []);

    return (
        <div
            ref={containerRef}
            className="relative"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        >
            <button className="w-10 h-10 rounded-full overflow-hidden bg-[#000000] border-2 border-solid flex items-center justify-center transition-all duration-200 hover:border-gray-600">
                <User className="w-6 h-6 text-gray-300" />
            </button>

            {/* Zone de transition invisible pour faciliter la navigation */}
            <div className="absolute right-0 top-full w-48 h-2 z-40" />

            <div
                className={`absolute right-0 mt-2 w-48 rounded-md border border-gray-800 bg-black/90 backdrop-blur supports-[backdrop-filter]:bg-black/60 shadow-lg z-50 transition-all duration-200 ${
                    isOpen
                        ? "opacity-100 translate-y-0 pointer-events-auto"
                        : "opacity-0 -translate-y-2 pointer-events-none"
                }`}
            >
                <div className="py-2">
                    <Link
                        href="/profil"
                        className="block px-3 py-2 text-sm text-gray-200 hover:bg-gray-800/70 transition-colors duration-150"
                        onClick={() => setIsOpen(false)}
                    >
                        Mon profil
                    </Link>
                    <button
                        onClick={() => {
                            logout();
                            setIsOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-sm text-red-300 hover:bg-red-500/20 transition-colors duration-150"
                    >
                        Déconnexion
                    </button>
                </div>
            </div>
        </div>
    );
}
