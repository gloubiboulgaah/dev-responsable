import { useState, useEffect } from "react";
import { statsApi } from "@/lib/statsApi";
import { useAuth } from "@/contexts/AuthContext";

export const useUserStats = () => {
    const [stats, setStats] = useState({
        movies_watched: 0,
        shows_followed: 0,
        episodes: 0,
        badges_count: 0,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { user } = useAuth();

    const fetchStats = async () => {
        if (!user) {
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError(null);
            const userStats = await statsApi.getUserStats();
            setStats(userStats);
        } catch (err) {
            console.error("Error fetching user stats:", err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
    }, [user]);

    return {
        stats,
        loading,
        error,
        refetch: fetchStats,
    };
};
