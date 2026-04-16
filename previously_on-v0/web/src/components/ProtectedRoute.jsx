"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import DotPattern from "@/components/ui/dot-pattern";
import { cn } from "@/lib/utils";

export default function ProtectedRoute({ children }) {
    const { user, loading } = useAuth();
    const [isChecking, setIsChecking] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const checkAuth = () => {
            if (loading) return;

            if (!user) {
                router.push("/login");
                return;
            }

            setIsChecking(false);
        };

        checkAuth();
    }, [user, loading, router]);

    if (loading || isChecking) {
        return (
            <div className="relative min-h-screen bg-black flex items-center justify-center">
                <DotPattern
                    className={cn(
                        "[mask-image:radial-gradient(800px_circle_at_center,white,transparent)]",
                        "inset-0 h-full w-full opacity-40"
                    )}
                />
                <div className="relative z-10 bg-gray-800/50 backdrop-blur-md p-8 rounded-xl border border-gray-700 text-center">
                    <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-white">
                        Vérification de l'authentification...
                    </p>
                </div>
            </div>
        );
    }

    if (!user) {
        return null;
    }

    return children;
}
