"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { watchedApi } from "@/lib/watchedApi";
import { useWatchlist } from "@/contexts/WatchlistContext";

const WatchedContext = createContext();

export function WatchedProvider({ children }) {
    const [watchedItems, setWatchedItems] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        const loadWatchedItems = async () => {
            const token = localStorage.getItem("auth_token");
            if (!token) return;

            setIsLoading(true);
            try {
                const items = await watchedApi.getWatchedItems();
                setWatchedItems(items || []);
            } catch (error) {
                console.error(
                    "Erreur lors du chargement des éléments vus:",
                    error
                );
                setWatchedItems([]);
            } finally {
                setIsLoading(false);
            }
        };

        loadWatchedItems();
    }, []);

    const markAsWatched = async (item, itemType, watchlistContext = null) => {
        try {
            setIsLoading(true);
            const result = await watchedApi.markAsWatched(item, itemType);

            if (result.item) {
                setWatchedItems((prev) => [...prev, result.item]);

                if (watchlistContext) {
                    try {
                        if (itemType === "movie") {
                            await watchlistContext.removeMovie(item.id);
                        } else if (itemType === "serie") {
                            await watchlistContext.removeSerie(item.id);
                        }
                    } catch (watchlistError) {
                        console.error(
                            "Erreur lors de la suppression de la watchlist:",
                            watchlistError
                        );
                    }
                }
            }

            return result;
        } catch (error) {
            console.error("Erreur lors du marquage comme vu:", error);
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const removeFromWatched = async (itemId) => {
        try {
            setIsLoading(true);
            await watchedApi.removeFromWatched(itemId);
            setWatchedItems((prev) =>
                prev.filter((item) => item.item_id !== itemId)
            );
        } catch (error) {
            console.error(
                "Erreur lors de la suppression des éléments vus:",
                error
            );
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const isItemWatched = (itemId) => {
        return watchedItems.some((item) => item.item_id === itemId.toString());
    };

    const value = {
        watchedItems,
        isLoading,
        markAsWatched,
        removeFromWatched,
        isItemWatched,
    };

    return (
        <WatchedContext.Provider value={value}>
            {children}
        </WatchedContext.Provider>
    );
}

export function useWatched() {
    const context = useContext(WatchedContext);
    if (!context) {
        throw new Error("useWatched must be used within a WatchedProvider");
    }
    return context;
}
