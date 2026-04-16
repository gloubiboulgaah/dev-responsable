"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { TMDB_CONFIG } from "@/lib/tmdb";
import { Search, Image as ImageIcon } from "lucide-react";

const calculateRelevanceScore = (item, searchQuery) => {
    const title = (item.title || item.name || "").toLowerCase();
    const query = searchQuery.toLowerCase();

    let relevanceScore = 0;

    if (title === query) {
        relevanceScore += 1000;
    } else if (title.startsWith(query)) {
        relevanceScore += 500;
    } else if (title.includes(query)) {
        relevanceScore += 250;
    } else {
        const queryWords = query.split(" ");
        const titleWords = title.split(" ");

        queryWords.forEach((queryWord) => {
            titleWords.forEach((titleWord) => {
                if (
                    titleWord.includes(queryWord) ||
                    queryWord.includes(titleWord)
                ) {
                    relevanceScore += 50;
                }
            });
        });
    }

    return relevanceScore;
};

const calculateScore = (item, searchQuery) => {
    const relevanceScore = calculateRelevanceScore(item, searchQuery);

    if (relevanceScore === 0) return -1000;

    let score = 0;

    const releaseDate = item.release_date || item.first_air_date;
    if (releaseDate) {
        const releaseYear = new Date(releaseDate).getFullYear();
        const currentYear = new Date().getFullYear();

        const yearsAgo = Math.max(0, currentYear - releaseYear);
        if (yearsAgo <= 1) {
            score += 100;
        } else if (yearsAgo <= 3) {
            score += 80;
        } else if (yearsAgo <= 5) {
            score += 60;
        } else if (yearsAgo <= 10) {
            score += 40;
        } else if (yearsAgo <= 20) {
            score += 20;
        } else {
            score += 5;
        }
    } else {
        score += 1;
    }

    const popularity = item.popularity || 0;
    if (popularity >= 50) {
        score += 50;
    } else if (popularity >= 20) {
        score += 30;
    } else if (popularity >= 10) {
        score += 15;
    } else if (popularity >= 5) {
        score += 5;
    } else {
        score -= 20;
    }

    const rating = item.vote_average || 0;
    const voteCount = item.vote_count || 0;

    if (voteCount >= 100) {
        if (rating >= 8) {
            score += 30;
        } else if (rating >= 7) {
            score += 20;
        } else if (rating >= 6) {
            score += 10;
        } else if (rating >= 5) {
            score += 0;
        } else {
            score -= 10;
        }
    } else if (voteCount < 50) {
        score -= 15;
    }

    const hasDescription = item.overview && item.overview.length > 50;
    const hasPoster = !!item.poster_path;
    const hasBackdrop = !!item.backdrop_path;

    if (!hasDescription) score -= 10;
    if (!hasPoster) score -= 10;
    if (!hasBackdrop) score -= 5;

    if (popularity < 5 && (!hasDescription || !hasPoster)) {
        score -= 30;
    }

    if (item.media_type === "movie") {
        score += 5;
    }

    score += relevanceScore / 10;

    return score;
};

export default function Searchbar({
    placeholder = "Faites vos recherches...",
    onSelect,
}) {
    const [query, setQuery] = useState("");
    const [suggestions, setSuggestions] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const containerRef = useRef(null);
    const abortRef = useRef(null);
    const router = useRouter();
    const suggestionsId = "searchbar-suggestions";

    useEffect(() => {
        if (!query.trim()) {
            setSuggestions([]);
            setIsOpen(false);
            return;
        }

        setIsLoading(true);
        const handle = setTimeout(async () => {
            try {
                if (abortRef.current) abortRef.current.abort();
                abortRef.current = new AbortController();

                const pagePromises = [];
                for (let i = 1; i <= 2; i++) {
                    const url = `${TMDB_CONFIG.BASE_URL}/search/multi?api_key=${
                        TMDB_CONFIG.API_KEY
                    }&language=fr-FR&query=${encodeURIComponent(
                        query.trim()
                    )}&page=${i}&include_adult=false`;

                    pagePromises.push(
                        fetch(url, {
                            signal: abortRef.current.signal,
                        }).then((res) => res.json())
                    );
                }

                const responses = await Promise.all(pagePromises);

                const allResults = [];
                responses.forEach((data) => {
                    if (data?.results) {
                        const filteredResults = data.results.filter(
                            (i) =>
                                i.media_type === "movie" ||
                                i.media_type === "tv"
                        );
                        allResults.push(...filteredResults);
                    }
                });

                const sortedResults = allResults.sort((a, b) => {
                    const scoreA = calculateScore(a, query.trim());
                    const scoreB = calculateScore(b, query.trim());
                    return scoreB - scoreA;
                });

                const items = sortedResults.slice(0, 8).map((i) => ({
                    id: i.id,
                    title: i.title || i.name || "Sans titre",
                    type: i.media_type,
                    year: (i.release_date || i.first_air_date || "").slice(
                        0,
                        4
                    ),
                    poster: i.poster_path,
                    popularity: i.popularity,
                    rating: i.vote_average,
                    score: calculateScore(i, query.trim()),
                }));

                setSuggestions(items);
                setIsOpen(true);
            } catch (e) {
                if (e?.name !== "AbortError") {
                    setSuggestions([]);
                    setIsOpen(false);
                }
            } finally {
                setIsLoading(false);
            }
        }, 300);

        return () => clearTimeout(handle);
    }, [query]);

    useEffect(() => {
        const onClickOutside = (e) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(e.target)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", onClickOutside);
        return () => document.removeEventListener("mousedown", onClickOutside);
    }, []);

    const handleSelect = (item) => {
        setIsOpen(false);
        setQuery("");
        if (onSelect) onSelect(item);
        const path =
            item.type === "movie" ? `/movie/${item.id}` : `/serie/${item.id}`;
        router.push(path);
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            handleFullSearch();
        }
        if (e.key === "Escape") setIsOpen(false);
    };

    const handleFullSearch = () => {
        if (!query.trim()) return;

        setIsOpen(false);
        const searchQuery = encodeURIComponent(query.trim());
        router.push(`/search?q=${searchQuery}&page=1`);
    };

    return (
        <div ref={containerRef} className="relative w-full max-w-xl">
            <div className="flex gap-2" role="search" aria-label="Recherche">
                <div className="relative flex-1">
                    <label htmlFor="header-search-input" className="sr-only">
                        Rechercher un film ou une serie
                    </label>
                    <Input
                        id="header-search-input"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={placeholder}
                        aria-autocomplete="list"
                        aria-expanded={isOpen}
                        aria-controls={suggestionsId}
                        aria-label="Rechercher un film ou une serie"
                        />
                </div>
                <Button
                    type="button"
                    onClick={handleFullSearch}
                    size="sm"
                    className="h-9 w-9 p-0 rounded-md border border-input bg-transparent dark:bg-input/30 shadow-xs transition-[color,box-shadow] text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-100"
                    disabled={!query.trim()}
                    aria-label="Lancer la recherche"
                >
                    <Search className="h-4 w-4" />
                </Button>
            </div>

            {isOpen && (suggestions.length > 0 || isLoading) && (
                <div
                    id={suggestionsId}
                    role="listbox"
                    aria-label="Suggestions de recherche"
                    className="absolute z-50 mt-2 w-full overflow-hidden rounded-md border border-input bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-md"
                >
                    {isLoading && (
                        <div className="px-3 py-2 text-sm text-muted-foreground">
                            Chargement…
                        </div>
                    )}

                    {!isLoading &&
                        suggestions.map((item) => (
                            <button
                                key={`${item.type}-${item.id}`}
                                type="button"
                                onClick={() => handleSelect(item)}
                                role="option"
                                className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-accent focus:bg-accent transition-colors"
                            >
                                <div className="h-10 w-7 shrink-0 rounded bg-muted overflow-hidden flex items-center justify-center">
                                    {item.poster ? (
                                        <Image
                                            alt={item.title}
                                            src={`https://image.tmdb.org/t/p/w92${item.poster}`}
                                            width={28}
                                            height={40}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="h-full w-full bg-gray-800 flex items-center justify-center">
                                            <ImageIcon className="h-4 w-4 text-gray-500" />
                                        </div>
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <div className="truncate text-sm font-medium leading-tight">
                                        {item.title}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                        {item.type === "movie"
                                            ? "Film"
                                            : "Série"}
                                        {item.year ? ` • ${item.year}` : ""}
                                    </div>
                                </div>
                            </button>
                        ))}

                    {!isLoading && suggestions.length === 0 && query.trim() && (
                        <div className="px-3 py-2 text-sm text-muted-foreground">
                            Aucun résultat rapide trouvé
                        </div>
                    )}

                    {query.trim() && !isLoading && (
                        <button
                            type="button"
                            onClick={handleFullSearch}
                            className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-accent focus:bg-accent transition-colors border-t border-border"
                        >
                            <Search className="h-4 w-4 text-blue-500" />
                            <div>
                                <div className="text-sm font-medium text-blue-500">
                                    Voir tous les résultats pour "{query}"
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    Recherche complète avec pagination
                                </div>
                            </div>
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
