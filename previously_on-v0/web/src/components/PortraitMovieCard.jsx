"use client";

import { tmdbApi } from "@/lib/tmdb";
import { useRouter } from "next/navigation";
import { Star, Bookmark, BookmarkCheck, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useEffect } from "react";
import { useWatchlist } from "@/contexts/WatchlistContext";
import { useWatched } from "@/contexts/WatchedContext";

const PortraitMovieCard = ({ movie, serie, type, onRemove }) => {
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
    const [isClicked, setIsClicked] = useState(false);

    if (!item) {
        return <PortraitMovieCardSkeleton />;
    }

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (isClicked && !event.target.closest(".portrait-movie-card")) {
                setIsClicked(false);
            }
        };
        document.addEventListener("click", handleClickOutside);
        return () => document.removeEventListener("click", handleClickOutside);
    }, [isClicked]);

    const handleClick = () => {
        setIsClicked(!isClicked);
    };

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

    // Durée pour les films ou nombre de saisons pour les séries
    const duration =
        itemType === "movie"
            ? item.runtime
                ? `${item.runtime} min`
                : ""
            : item.number_of_seasons
            ? `${item.number_of_seasons} saison${
                  item.number_of_seasons > 1 ? "s" : ""
              }`
            : "";

    const detailsUrl =
        itemType === "movie" ? `/movie/${item.id}` : `/serie/${item.id}`;

    const isWatched = isItemWatched(item.id);

    return (
        <div className="portrait-movie-card relative group cursor-pointer w-[160px] flex-shrink-0">
            {/* Image principale */}
            <div
                className="relative aspect-[2/3] overflow-hidden rounded-lg bg-gray-800"
                onClick={handleClick}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
            >
                {item.poster_path ? (
                    <img
                        src={tmdbApi.getImageUrl(item.poster_path)}
                        alt={title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                ) : (
                    <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                        <Image className="h-12 w-12 text-gray-500" />
                    </div>
                )}

                {/* Badge de notation */}
                {item.vote_average && (
                    <div className="absolute top-2 right-2">
                        <Badge
                            variant="secondary"
                            className={`${badgeColor} text-white font-semibold flex items-center gap-1 px-2 py-1 text-xs`}
                        >
                            <Star className="h-3 w-3 fill-current" />
                            {rating.toFixed(1)}
                        </Badge>
                    </div>
                )}

                {/* Overlay avec boutons au hover/clic */}
                <div
                    className={`
                        absolute inset-0 bg-black/60 transition-opacity duration-300
                        ${isHovered || isClicked ? "opacity-100" : "opacity-0"}
                    `}
                >
                    <div className="absolute bottom-4 left-4 right-4 flex flex-col gap-2">
                        <Button
                            variant="default"
                            size="sm"
                            className={`${
                                isWatched
                                    ? "bg-green-600 hover:bg-green-700"
                                    : "bg-blue-600 hover:bg-blue-700"
                            } text-white text-xs`}
                            onClick={handleMarkAsWatched}
                            disabled={watchedLoading}
                        >
                            {isWatched ? "Vu ✓" : "Évaluer"}
                        </Button>

                        {!onRemove && (
                            <Button
                                variant="default"
                                size="sm"
                                className="bg-red-600 hover:bg-red-700 text-white text-xs"
                                onClick={handleWatchlistToggle}
                            >
                                {isInWatchlist ? "Retirer" : "Watchlist"}
                            </Button>
                        )}

                        {onRemove && (
                            <Button
                                variant="default"
                                size="sm"
                                className="bg-red-600 hover:bg-red-700 text-white text-xs"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onRemove(item.id);
                                }}
                            >
                                Supprimer
                            </Button>
                        )}

                        <Button
                            variant="default"
                            size="sm"
                            className="bg-gray-600 hover:bg-gray-700 text-white text-xs"
                            onClick={(e) => {
                                e.stopPropagation();
                                router.push(detailsUrl);
                            }}
                        >
                            Détails
                        </Button>
                    </div>
                </div>
            </div>

            {/* Informations sous l'image */}
            <div className="mt-2 px-1">
                <h3 className="font-semibold text-white text-sm line-clamp-2 leading-tight mb-1">
                    {title}
                </h3>
                <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>{duration}</span>
                    <span>{releaseYear}</span>
                </div>
            </div>
        </div>
    );
};

const PortraitMovieCardSkeleton = () => {
    return (
        <div className="w-[160px] flex-shrink-0">
            <div className="aspect-[2/3] overflow-hidden rounded-lg bg-gray-800">
                <Skeleton className="h-full w-full" />
            </div>
            <div className="mt-2 px-1">
                <Skeleton className="h-4 w-full mb-1" />
                <Skeleton className="h-3 w-3/4" />
            </div>
        </div>
    );
};

const PortraitSerieCard = PortraitMovieCard;
const PortraitSerieCardSkeleton = PortraitMovieCardSkeleton;

export default PortraitMovieCard;
export {
    PortraitMovieCardSkeleton,
    PortraitSerieCard,
    PortraitSerieCardSkeleton,
};
