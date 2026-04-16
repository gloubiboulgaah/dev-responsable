"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { TMDB_CONFIG } from "@/lib/tmdb";
import PortraitMovieCard, {
    PortraitSerieCard,
    PortraitMovieCardSkeleton,
} from "@/components/PortraitMovieCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

const parseSearchQuery = (searchTerm) => {
    const trimmed = searchTerm.trim();
    const yearRegex = /^(.+?)\s+(19[0-9]{2}|20[0-9]{2})$/;
    const match = trimmed.match(yearRegex);

    if (!match) {
        return { title: trimmed, year: null };
    }

    return {
        title: match[1].trim(),
        year: parseInt(match[2], 10),
    };
};

const calculateRelevanceScore = (item, searchQuery) => {
    const title = (item.title || item.name || "").toLowerCase();
    const query = searchQuery.toLowerCase();

    if (title === query) return 1000;
    if (title.startsWith(query)) return 500;
    if (title.includes(query)) return 250;

    let relevanceScore = 0;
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

    return relevanceScore;
};

const calculateScore = (item, searchQuery, searchYear = null) => {
    const relevanceScore = calculateRelevanceScore(item, searchQuery);
    if (relevanceScore === 0) return -1000;

    let score = 0;

    if (searchYear) {
        const releaseDate = item.release_date || item.first_air_date;
        if (releaseDate) {
            const itemYear = new Date(releaseDate).getFullYear();
            if (itemYear === searchYear) {
                score += 200;
            }
        }
    }

    const releaseDate = item.release_date || item.first_air_date;
    if (releaseDate) {
        const releaseYear = new Date(releaseDate).getFullYear();
        const currentYear = new Date().getFullYear();
        const yearsAgo = Math.max(0, currentYear - releaseYear);

        if (yearsAgo <= 1) score += 80;
        else if (yearsAgo <= 3) score += 55;
        else if (yearsAgo <= 5) score += 50;
        else if (yearsAgo <= 10) score += 45;
        else if (yearsAgo <= 20) score += 40;
        else score += 35;
    } else {
        score += 1;
    }

    const popularity = item.popularity || 0;
    if (popularity >= 50) score += 150;
    else if (popularity >= 20) score += 80;
    else if (popularity >= 10) score += 30;
    else if (popularity >= 5) score += 5;
    else score -= 20;

    const rating = item.vote_average || 0;
    const voteCount = item.vote_count || 0;

    if (voteCount >= 100) {
        if (rating >= 8) score += 30;
        else if (rating >= 7) score += 20;
        else if (rating >= 6) score += 10;
        else if (rating < 5) score -= 10;
    } else if (voteCount < 50) {
        score -= 15;
    }

    const hasDescription = item.overview && item.overview.length > 50;
    const hasPoster = !!item.poster_path;
    const hasBackdrop = !!item.backdrop_path;

    if (!hasDescription) score -= 10;
    if (!hasPoster) score -= 10;
    if (!hasBackdrop) score -= 5;
    if (popularity < 5 && (!hasDescription || !hasPoster)) score -= 30;

    if (item.media_type === "movie") score += 5;

    return score + relevanceScore / 10;
};

function SearchResults() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const [query, setQuery] = useState(searchParams.get("q") || "");
    const [results, setResults] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [totalResults, setTotalResults] = useState(0);
    const [filterType, setFilterType] = useState("all");

    const searchQuery = searchParams.get("q");
    const pageParam = searchParams.get("page");

    useEffect(() => {
        if (!searchQuery) return;

        setQuery(searchQuery);
        const page = parseInt(pageParam || "1", 10) || 1;
        setCurrentPage(page);

        const performSearch = async () => {
            setIsLoading(true);
            try {
                const { title: searchTitle, year: searchYear } =
                    parseSearchQuery(searchQuery);

                let endpoint = "/search/multi";
                if (filterType === "movie") endpoint = "/search/movie";
                if (filterType === "tv") endpoint = "/search/tv";

                const firstPageUrl = `${TMDB_CONFIG.BASE_URL}${endpoint}?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR&query=${encodeURIComponent(searchTitle)}&page=1&include_adult=false`;
                const firstPageResponse = await fetch(firstPageUrl);
                const firstPageData = await firstPageResponse.json();
                const totalApiPages = firstPageData.total_pages || 0;
                const pagesToFetch = Math.min(3, totalApiPages);

                const pagePromises = [];
                for (let i = 1; i <= pagesToFetch; i++) {
                    const url = `${TMDB_CONFIG.BASE_URL}${endpoint}?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR&query=${encodeURIComponent(searchTitle)}&page=${i}&include_adult=false`;
                    pagePromises.push(fetch(url).then((res) => res.json()));
                }

                const responses = await Promise.all(pagePromises);
                const allResults = [];

                responses.forEach((data) => {
                    if (!data.results) return;

                    let filteredResults = data.results;
                    if (filterType === "all") {
                        filteredResults = filteredResults.filter(
                            (item) =>
                                item.media_type === "movie" ||
                                item.media_type === "tv"
                        );
                    }

                    if (searchYear) {
                        filteredResults = filteredResults.filter((item) => {
                            const date = item.release_date || item.first_air_date;
                            if (!date) return false;
                            return new Date(date).getFullYear() === searchYear;
                        });
                    }

                    allResults.push(
                        ...filteredResults.map((item) => ({
                            ...item,
                            media_type:
                                item.media_type ||
                                (endpoint.includes("movie") ? "movie" : "tv"),
                        }))
                    );
                });

                const sortedResults = allResults.sort(
                    (a, b) =>
                        calculateScore(b, searchTitle, searchYear) -
                        calculateScore(a, searchTitle, searchYear)
                );

                const itemsPerPage = 21;
                const startIndex = (page - 1) * itemsPerPage;
                const paginatedResults = sortedResults.slice(
                    startIndex,
                    startIndex + itemsPerPage
                );

                setResults(paginatedResults);
                setTotalPages(Math.ceil(sortedResults.length / itemsPerPage));
                setTotalResults(sortedResults.length);
            } catch {
                setResults([]);
                setTotalPages(0);
                setTotalResults(0);
            } finally {
                setIsLoading(false);
            }
        };

        performSearch();
    }, [searchQuery, pageParam, filterType]);

    const handleSearch = (e) => {
        e.preventDefault();
        if (!query.trim()) return;

        const params = new URLSearchParams();
        params.set("q", query.trim());
        params.set("page", "1");
        router.push(`/search?${params.toString()}`);
    };

    const handlePageChange = (newPage) => {
        const params = new URLSearchParams();
        params.set("q", searchQuery);
        params.set("page", newPage.toString());
        router.push(`/search?${params.toString()}`);
    };

    const handleFilterChange = (newFilter) => {
        setFilterType(newFilter);
        setCurrentPage(1);
    };

    const renderPagination = () => {
        if (totalPages <= 1) return null;

        const maxVisiblePages = 5;
        const startPage = Math.max(
            1,
            currentPage - Math.floor(maxVisiblePages / 2)
        );
        const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

        const pages = [];
        for (let i = startPage; i <= endPage; i++) pages.push(i);

        return (
            <div className="flex items-center justify-center gap-2 mt-8">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                >
                    <ChevronLeft className="h-4 w-4" />
                    Précédent
                </Button>

                {startPage > 1 && (
                    <>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePageChange(1)}
                        >
                            1
                        </Button>
                        {startPage > 2 && <span className="px-2">...</span>}
                    </>
                )}

                {pages.map((page) => (
                    <Button
                        key={page}
                        variant={page === currentPage ? "default" : "outline"}
                        size="sm"
                        onClick={() => handlePageChange(page)}
                    >
                        {page}
                    </Button>
                ))}

                {endPage < totalPages && (
                    <>
                        {endPage < totalPages - 1 && (
                            <span className="px-2">...</span>
                        )}
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePageChange(totalPages)}
                        >
                            {totalPages}
                        </Button>
                    </>
                )}

                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                >
                    Suivant
                    <ChevronRight className="h-4 w-4" />
                </Button>
            </div>
        );
    };

    return (
        <div className="min-h-screen text-white overflow-x-visible">
            <div className="container mx-auto px-4 py-8">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold mb-6">Recherche</h1>

                    <form onSubmit={handleSearch} className="flex gap-4 mb-6">
                        <div className="flex-1 relative">
                            <Input
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Rechercher un film ou une série..."
                                className="pr-12"
                            />
                            <Button
                                type="submit"
                                size="sm"
                                className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                            >
                                <Search className="h-4 w-4" />
                            </Button>
                        </div>
                    </form>

                    <div className="flex gap-2 mb-4">
                        <Button
                            variant={filterType === "all" ? "default" : "outline"}
                            size="sm"
                            onClick={() => handleFilterChange("all")}
                        >
                            Tout
                        </Button>
                        <Button
                            variant={filterType === "movie" ? "default" : "outline"}
                            size="sm"
                            onClick={() => handleFilterChange("movie")}
                        >
                            Films
                        </Button>
                        <Button
                            variant={filterType === "tv" ? "default" : "outline"}
                            size="sm"
                            onClick={() => handleFilterChange("tv")}
                        >
                            Séries
                        </Button>
                    </div>

                    {searchQuery && !isLoading && (
                        <p className="text-gray-400 mb-6">
                            {totalResults > 0
                                ? `${totalResults} résultat${
                                      totalResults > 1 ? "s" : ""
                                  } pour "${searchQuery}"`
                                : `Aucun résultat pour "${searchQuery}"`}
                        </p>
                    )}
                </div>

                {isLoading && (
                    <div className="flex flex-wrap gap-4 items-start justify-center">
                        {Array.from({ length: 12 }).map((_, i) => (
                            <PortraitMovieCardSkeleton key={i} />
                        ))}
                    </div>
                )}

                {!isLoading && results.length > 0 && (
                    <>
                        <div className="flex flex-wrap gap-4 items-start justify-center">
                            {results.map((item) =>
                                item.media_type === "tv" ? (
                                    <PortraitSerieCard
                                        key={`tv-${item.id}`}
                                        serie={item}
                                    />
                                ) : (
                                    <PortraitMovieCard
                                        key={`movie-${item.id}`}
                                        movie={item}
                                    />
                                )
                            )}
                        </div>

                        {renderPagination()}
                    </>
                )}

                {!isLoading && searchQuery && results.length === 0 && (
                    <div className="text-center py-12">
                        <div className="text-6xl mb-4">🔍</div>
                        <h2 className="text-2xl font-bold mb-2">
                            Aucun résultat trouvé
                        </h2>
                        <p className="text-gray-400 mb-6">
                            Essayez avec d'autres mots-clés ou vérifiez
                            l'orthographe
                        </p>
                        <Button onClick={() => router.push("/home")}>Retour à l'accueil</Button>
                    </div>
                )}

                {!searchQuery && !isLoading && (
                    <div className="text-center py-12">
                        <div className="text-6xl mb-4">🎬</div>
                        <h2 className="text-2xl font-bold mb-2">
                            Que recherchez-vous ?
                        </h2>
                        <p className="text-gray-400 mb-6">
                            Tapez le nom d'un film ou d'une série dans la barre
                            de recherche
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function SearchPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-black text-white">
                    <div className="container mx-auto px-4 py-8">
                        <div className="flex flex-wrap gap-2 md:gap-4 items-start justify-center md:justify-start">
                            {Array.from({ length: 10 }).map((_, i) => (
                                <PortraitMovieCardSkeleton key={i} />
                            ))}
                        </div>
                    </div>
                </div>
            }
        >
            <SearchResults />
        </Suspense>
    );
}
