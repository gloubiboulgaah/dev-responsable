"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import Header from "@/components/Header";
import LatestMovies from "@/components/LatestMovies";
import TopRatedMovies from "@/components/TopRatedMovies";
import { useAuth } from "@/contexts/AuthContext";

export default function HomePage() {
    const { user } = useAuth();

    return (
        <ProtectedRoute>
            <div className="min-h-screen">
                <Header />
                <div className="p-4">
                    <div className="max-w-7xl mx-auto pt-8">
                        <div className="mb-8">
                            <h1 className="text-3xl font-bold text-white mb-2">
                                Films
                            </h1>
                            <p className="text-gray-400">
                                Découvrez les dernières sorties cinéma
                            </p>
                        </div>

                        <div className="space-y-12">
                            <LatestMovies />
                            <TopRatedMovies />
                        </div>
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    );
}
