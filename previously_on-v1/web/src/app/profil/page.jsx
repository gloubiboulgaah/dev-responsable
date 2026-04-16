"use client";

import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import Header from "@/components/Header";
import { useAuth } from "@/contexts/AuthContext";
import { useWatchlist } from "@/contexts/WatchlistContext";
import { useWatched } from "@/contexts/WatchedContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProfilPage() {
    const { user, logout, getUserStats } = useAuth();
    const { movies, series } = useWatchlist();
    const { watchedItems, isLoading: watchedLoading } = useWatched();
    const [stats, setStats] = useState(null);
    const [statsLoading, setStatsLoading] = useState(true);
    const [statsError, setStatsError] = useState(null);

    const displayName =
        user?.username ||
        user?.name ||
        user?.email?.split("@")[0] ||
        "Utilisateur";

    const watchlistCount = movies.length + series.length;

    // Calculer les statistiques locales depuis le contexte WatchedContext
    const localStats = {
        movies_watched: watchedItems.filter(
            (item) => item.item_type === "movie"
        ).length,
        series_watched: watchedItems.filter(
            (item) => item.item_type === "serie" || item.item_type === "tv"
        ).length,
        watchlist_size: watchlistCount,
    };

    console.log("Éléments vus:", watchedItems);
    console.log("Statistiques locales:", localStats);

    useEffect(() => {
        const fetchStats = async () => {
            if (!user) {
                setStatsLoading(false);
                return;
            }

            try {
                setStatsLoading(true);
                setStatsError(null);
                const userStats = await getUserStats();
                setStats(userStats);
            } catch (err) {
                console.error("Error fetching user stats:", err);
                setStatsError(err.message);
            } finally {
                setStatsLoading(false);
            }
        };

        fetchStats();
    }, [user, getUserStats]);

    return (
        <ProtectedRoute>
            <div className="min-h-screen">
                <Header />
                <div className="p-4">
                    <div className="max-w-4xl mx-auto pt-8">
                        <div className="mb-8">
                            <h1 className="text-3xl font-bold text-white mb-2">
                                Mon Profil
                            </h1>
                            <p className="text-gray-400">
                                Gérez vos informations personnelles
                            </p>
                        </div>

                        <div className="grid gap-6">
                            <Card className="bg-gray-900 border-gray-800">
                                <CardHeader>
                                    <CardTitle className="text-white">
                                        Informations du compte
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div>
                                        <label className="text-sm font-medium text-gray-400">
                                            Nom d'utilisateur
                                        </label>
                                        <p className="text-white mt-1">
                                            {displayName}
                                        </p>
                                    </div>
                                    {user?.email && (
                                        <div>
                                            <label className="text-sm font-medium text-gray-400">
                                                Email
                                            </label>
                                            <p className="text-white mt-1">
                                                {user.email}
                                            </p>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            <Card className="bg-gray-900 border-gray-800">
                                <CardHeader>
                                    <CardTitle className="text-white">
                                        Mes statistiques
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {statsLoading || watchedLoading ? (
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            {[1, 2, 3].map((i) => (
                                                <div
                                                    key={i}
                                                    className="text-center p-4 bg-red-500/10 rounded-lg"
                                                >
                                                    <Skeleton className="h-8 w-12 mx-auto mb-2" />
                                                    <Skeleton className="h-4 w-20 mx-auto" />
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <div className="text-center p-4 bg-red-500/10 rounded-lg">
                                                <div className="text-2xl font-bold text-red-400">
                                                    {localStats.movies_watched}
                                                </div>
                                                <div className="text-sm text-gray-400">
                                                    Films vus
                                                </div>
                                            </div>
                                            <div className="text-center p-4 bg-blue-500/10 rounded-lg">
                                                <div className="text-2xl font-bold text-blue-400">
                                                    {localStats.series_watched}
                                                </div>
                                                <div className="text-sm text-gray-400">
                                                    Séries vues
                                                </div>
                                            </div>
                                            <div className="text-center p-4 bg-green-500/10 rounded-lg">
                                                <div className="text-2xl font-bold text-green-400">
                                                    {localStats.watchlist_size}
                                                </div>
                                                <div className="text-sm text-gray-400">
                                                    En watchlist
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    {statsError && (
                                        <div className="mt-4 p-3 bg-yellow-500/10 rounded-lg">
                                            <p className="text-yellow-400 text-sm">
                                                ⚠️ Impossible de récupérer les
                                                statistiques.
                                                {user
                                                    ? " Vérifiez votre connexion."
                                                    : " Connectez-vous."}
                                            </p>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            <Card className="bg-gray-900 border-gray-800">
                                <CardHeader>
                                    <CardTitle className="text-white">
                                        Actions du compte
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <Button
                                        onClick={logout}
                                        variant="destructive"
                                        className="bg-red-600 hover:bg-red-700 text-white"
                                    >
                                        Se déconnecter
                                    </Button>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    );
}
