"use client";

import { tmdbApi } from "@/lib/tmdb";
import { useRouter } from "next/navigation";
import { Star, Bookmark, BookmarkCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useEffect } from "react";
import { useWatchlist } from "@/contexts/WatchlistContext";
import { useWatched } from "@/contexts/WatchedContext";

const SearchMovieCard = ({ movie, serie, type, onRemove }) => {
    const router = useRouter();
    const {
        toggleMovie,
        isMovieInWatchlist,
        toggleSerie,
        isSerieInWatchlist,
        removeMovie,
        removeSerie,
    } = useWatchlist();
    const {
        markAsWatched,
        removeFromWatched,
        isItemWatched,
        isLoading: watchedLoading,
    } = useWatched();

    const item = movie || serie;
    const itemType = type || (movie ? "movie" : "serie");

    const [isHovered, setIsHovered] = useState(false);

    if (!item) {
        return <SearchMovieCardSkeleton />;
    }

    const handleWatchlistToggle = (e) => {
        if (e) e.stopPropagation();
        if (onRemove) {
            onRemove(item.id);
        } else {
            if (itemType === "movie") {
                toggleMovie(item);
            } else {
                toggleSerie(item);
            }
        }
    };

    const handleMarkAsWatched = async (e) => {
        if (e) e.stopPropagation();

        try {
            const isWatched = isItemWatched(item.id);

            if (isWatched) {
                // Retirer de la liste "vu"
                await removeFromWatched(item.id.toString());
            } else {
                // Marquer comme vu
                const watchlistContext = {
                    removeMovie: removeMovie,
                    removeSerie: removeSerie,
                };

                await markAsWatched(item, itemType, watchlistContext);
            }
        } catch (error) {
            console.error("Erreur lors de la gestion du statut 'vu':", error);
        }
    };

    const handleClick = () => {
        const detailsUrl =
            itemType === "movie" ? `/movie/${item.id}` : `/serie/${item.id}`;
        router.push(detailsUrl);
    };

    const posterUrl = item.poster_path
        ? tmdbApi.getImageUrl(item.poster_path)
        : "/placeholder-movie.jpg";

    const rating = item.vote_average || 0;
    let badgeColor;

    if (rating >= 7.5) {
        badgeColor = "bg-green-500/90";
    } else if (rating >= 5.0) {
        badgeColor = "bg-yellow-500/90";
    } else {
        badgeColor = "bg-red-500/90";
    }

    const isInWatchlist =
        itemType === "movie"
            ? isMovieInWatchlist(item.id)
            : isSerieInWatchlist(item.id);

    const isInWatchlistContext = onRemove ? true : isInWatchlist;

    const title =
        itemType === "movie"
            ? item.title
            : item.name || item.title || "Titre inconnu";

    const releaseYear =
        itemType === "movie"
            ? item.release_date
                ? new Date(item.release_date).getFullYear()
                : "Année inconnue"
            : item.first_air_date
            ? new Date(item.first_air_date).getFullYear()
            : "Année inconnue";

    const isWatched = isItemWatched(item.id);

    return (
        <div
            className="relative group cursor-pointer overflow-hidden rounded-lg bg-gray-800 w-[200px] h-[400px] transition-all duration-300 hover:scale-105 hover:shadow-lg hover:z-10"
            onClick={handleClick}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* Image */}
            <div className="absolute inset-0">
                <img
                    src={posterUrl}
                    alt={title}
                    className="w-full h-full object-cover"
                />
            </div>

            {/* Overlay gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

            {/* Contenu */}
            <div className="absolute bottom-0 left-0 right-0 p-4 z-10">
                <h3 className="font-bold text-white mb-1 text-sm line-clamp-2">
                    {title}
                </h3>

                <p className="text-xs text-gray-300 mb-2">{releaseYear}</p>

                {/* Rating et actions */}
                {rating > 0 && (
                    <div className="flex items-center justify-between gap-2">
                        <Badge
                            variant="secondary"
                            className={`${badgeColor} text-white font-semibold flex items-center gap-1 px-2 py-1 text-xs`}
                        >
                            <Star className="h-3 w-3 fill-current" />
                            {rating.toFixed(1)}
                        </Badge>

                        <div className="flex gap-1">
                            <Button
                                variant="default"
                                size="sm"
                                className={`${
                                    isWatched
                                        ? "bg-green-600 hover:bg-green-700"
                                        : "bg-blue-600 hover:bg-blue-700"
                                } text-white h-6 px-2 text-xs`}
                                onClick={handleMarkAsWatched}
                                disabled={watchedLoading}
                            >
                                {isWatched ? "✓ Vu" : "Vue"}
                            </Button>

                            <Button
                                variant="default"
                                size="sm"
                                className="bg-red-600 hover:bg-red-700 text-white h-6 px-2 text-xs"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleWatchlistToggle();
                                }}
                            >
                                {isInWatchlist ? (
                                    <BookmarkCheck className="h-3 w-3" />
                                ) : (
                                    <Bookmark className="h-3 w-3" />
                                )}
                            </Button>
                        </div>
                    </div>
                )}

                {/* Overview au hover */}
                {isHovered && item.overview && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 p-3 bg-black/90 rounded-lg backdrop-blur-sm">
                        <p className="text-xs text-gray-200 line-clamp-3">
                            {item.overview}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

const SearchMovieCardSkeleton = () => {
    return (
        <div className="relative overflow-hidden rounded-lg bg-gray-800 w-[200px] h-[400px]">
            <Skeleton className="h-full w-full" />
        </div>
    );
};

export default SearchMovieCard;
export { SearchMovieCardSkeleton };
