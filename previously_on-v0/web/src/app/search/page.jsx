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

function SearchResults() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const [query, setQuery] = useState(searchParams.get("q") || "");
    const [results, setResults] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [totalResults, setTotalResults] = useState(0);
    const [filterType, setFilterType] = useState("all"); // all, movie, tv
    const [allSortedResults, setAllSortedResults] = useState([]); // Stocker tous les résultats triés
    const [maxPagesLoaded, setMaxPagesLoaded] = useState(5); // Nombre de pages chargées

    const searchQuery = searchParams.get("q");
    const pageParam = searchParams.get("page");

    useEffect(() => {
        if (searchQuery) {
            setQuery(searchQuery);
            const page = parseInt(pageParam) || 1;
            setCurrentPage(page);
            performSearch(searchQuery, page, filterType);
        }
    }, [searchQuery, pageParam, filterType]);

    // Fonction pour extraire une date de la requête de recherche
    const parseSearchQuery = (searchTerm) => {
        const trimmed = searchTerm.trim();

        // Regex pour détecter une année à 4 chiffres à la fin de la requête
        const yearRegex = /^(.+?)\s+(19[0-9]{2}|20[0-9]{2})$/;
        const match = trimmed.match(yearRegex);

        if (match) {
            const title = match[1].trim();
            const year = parseInt(match[2]);
            console.log(`Recherche avec année détectée: "${title}" (${year})`);
            return { title, year };
        }

        return { title: trimmed, year: null };
    };

    const performSearch = async (
        searchTerm,
        requestedPage = 1,
        type = "all"
    ) => {
        if (!searchTerm.trim()) return;

        setIsLoading(true);
        try {
            // Parser la requête pour extraire titre et année
            const { title: searchTitle, year: searchYear } =
                parseSearchQuery(searchTerm);

            let endpoint = "/search/multi";
            if (type === "movie") endpoint = "/search/movie";
            if (type === "tv") endpoint = "/search/tv";

            // Récupérer plus de pages pour avoir un tri global plus complet
            // On récupère les 5 premières pages (100 résultats) pour avoir une base solide
            const maxPagesToFetch = 5;
            const allResults = [];
            let totalPages = 0;
            let totalResults = 0;

            // D'abord, récupérer la première page pour connaître le nombre total de pages
            const firstPageUrl = `${TMDB_CONFIG.BASE_URL}${endpoint}?api_key=${
                TMDB_CONFIG.API_KEY
            }&language=fr-FR&query=${encodeURIComponent(
                searchTitle.trim()
            )}&page=1&include_adult=false`;

            const firstPageResponse = await fetch(firstPageUrl);
            const firstPageData = await firstPageResponse.json();

            totalPages = firstPageData.total_pages || 0;
            totalResults = firstPageData.total_results || 0;

            console.log(
                `Recherche "${searchTitle}"${
                    searchYear ? ` (${searchYear})` : ""
                }: ${totalResults} résultats sur ${totalPages} pages`
            );

            // Déterminer combien de pages récupérer (max 5 ou le total si moins)
            const pagesToFetch = Math.min(maxPagesToFetch, totalPages);

            // Récupérer toutes les pages en parallèle (y compris la première à nouveau)
            const pagePromises = [];
            for (let i = 1; i <= pagesToFetch; i++) {
                const url = `${TMDB_CONFIG.BASE_URL}${endpoint}?api_key=${
                    TMDB_CONFIG.API_KEY
                }&language=fr-FR&query=${encodeURIComponent(
                    searchTitle.trim()
                )}&page=${i}&include_adult=false`;

                pagePromises.push(fetch(url).then((res) => res.json()));
            }

            const responses = await Promise.all(pagePromises);

            console.log(`Pages récupérées: ${responses.length}`);

            // Combiner tous les résultats
            responses.forEach((data, index) => {
                if (data.results) {
                    let filteredResults = data.results;

                    // Filtrer les résultats pour n'avoir que les films et séries
                    if (type === "all") {
                        filteredResults = filteredResults.filter(
                            (item) =>
                                item.media_type === "movie" ||
                                item.media_type === "tv"
                        );
                    }

                    // Filtrer par année si spécifiée dans la recherche
                    if (searchYear) {
                        filteredResults = filteredResults.filter((item) => {
                            const releaseDate =
                                item.release_date || item.first_air_date;
                            if (releaseDate) {
                                const itemYear = new Date(
                                    releaseDate
                                ).getFullYear();
                                return itemYear === searchYear;
                            }
                            return false; // Exclure les éléments sans date
                        });

                        console.log(
                            `Page ${index + 1}: ${
                                filteredResults.length
                            } résultats pour l'année ${searchYear}`
                        );
                    } else {
                        console.log(
                            `Page ${index + 1}: ${
                                filteredResults.length
                            } résultats ajoutés`
                        );
                    }

                    allResults.push(...filteredResults);
                }
            });

            console.log(`Total résultats combinés: ${allResults.length}`);

            // Convertir tous les résultats au format approprié et enrichir avec les détails
            const formattedResults = await Promise.all(
                allResults.map(async (item) => {
                    const mediaType =
                        item.media_type ||
                        (endpoint.includes("movie") ? "movie" : "tv");

                    // Pour les films, récupérer la durée
                    if (mediaType === "movie") {
                        try {
                            const detailsResponse = await fetch(
                                `${TMDB_CONFIG.BASE_URL}/movie/${item.id}?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR`
                            );
                            if (detailsResponse.ok) {
                                const details = await detailsResponse.json();
                                return {
                                    ...item,
                                    media_type: mediaType,
                                    runtime: details.runtime,
                                };
                            }
                        } catch (error) {
                            console.error(
                                "Erreur lors de la récupération des détails du film:",
                                error
                            );
                        }
                    }

                    // Pour les séries, récupérer le nombre de saisons
                    if (mediaType === "tv") {
                        try {
                            const detailsResponse = await fetch(
                                `${TMDB_CONFIG.BASE_URL}/tv/${item.id}?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR`
                            );
                            if (detailsResponse.ok) {
                                const details = await detailsResponse.json();
                                return {
                                    ...item,
                                    media_type: mediaType,
                                    number_of_seasons:
                                        details.number_of_seasons,
                                };
                            }
                        } catch (error) {
                            console.error(
                                "Erreur lors de la récupération des détails de la série:",
                                error
                            );
                        }
                    }

                    return {
                        ...item,
                        media_type: mediaType,
                    };
                })
            );

            // Fonction pour calculer la proximité avec le texte de recherche
            const calculateRelevanceScore = (item, searchQuery) => {
                const title = (item.title || item.name || "").toLowerCase();
                const query = searchQuery.toLowerCase();

                // Score de proximité (plus élevé = plus pertinent)
                let relevanceScore = 0;

                // Correspondance exacte (score maximum)
                if (title === query) {
                    relevanceScore += 1000;
                }
                // Commence par le terme de recherche
                else if (title.startsWith(query)) {
                    relevanceScore += 500;
                }
                // Contient le terme de recherche
                else if (title.includes(query)) {
                    relevanceScore += 250;
                }
                // Correspondance partielle des mots
                else {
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

            // Nouvel algorithme de tri basé sur les critères demandés
            const calculateScore = (item, searchQuery, searchYear = null) => {
                const relevanceScore = calculateRelevanceScore(
                    item,
                    searchQuery
                );

                // Si pas de pertinence, score très bas
                if (relevanceScore === 0) return -1000;

                let score = 0;

                // Bonus énorme pour correspondance exacte d'année si spécifiée
                if (searchYear) {
                    const releaseDate =
                        item.release_date || item.first_air_date;
                    if (releaseDate) {
                        const itemYear = new Date(releaseDate).getFullYear();
                        if (itemYear === searchYear) {
                            score += 200; // GROS BONUS pour correspondance d'année exacte
                        }
                    }
                }

                // 1. Date de sortie (critère principal)
                const releaseDate = item.release_date || item.first_air_date;
                if (releaseDate) {
                    const releaseYear = new Date(releaseDate).getFullYear();
                    const currentYear = new Date().getFullYear();

                    // Score basé sur la récence (0-100 points)
                    const yearsAgo = Math.max(0, currentYear - releaseYear);
                    if (yearsAgo <= 1) {
                        score += 80; // 2024-2025
                    } else if (yearsAgo <= 3) {
                        score += 55; // 2022-2023
                    } else if (yearsAgo <= 5) {
                        score += 50; // 2020-2021
                    } else if (yearsAgo <= 10) {
                        score += 45; // 2015-2019
                    } else if (yearsAgo <= 20) {
                        score += 40; // 2005-2014
                    } else {
                        score += 35; // Avant 2005
                    }
                } else {
                    score += 1; // Pas de date = très pénalisé
                }

                // 2. Popularité (second critère)
                const popularity = item.popularity || 0;
                if (popularity >= 50) {
                    score += 150; // Très populaire
                } else if (popularity >= 20) {
                    score += 80; // Populaire
                } else if (popularity >= 10) {
                    score += 30; // Moyennement populaire
                } else if (popularity >= 5) {
                    score += 5; // Peu populaire
                } else {
                    score -= 20; // PÉNALITÉ: Très peu populaire
                }

                // 3. Note (troisième critère)
                const rating = item.vote_average || 0;
                const voteCount = item.vote_count || 0;

                if (voteCount >= 100) {
                    // Assez de votes pour être fiable
                    if (rating >= 8) {
                        score += 30; // Excellente note
                    } else if (rating >= 7) {
                        score += 20; // Bonne note
                    } else if (rating >= 6) {
                        score += 10; // Note correcte
                    } else if (rating >= 5) {
                        score += 0; // Note moyenne
                    } else {
                        score -= 10; // PÉNALITÉ: Mauvaise note
                    }
                } else if (voteCount < 50) {
                    score -= 15; // PÉNALITÉ: Pas assez de votes
                }

                // 4. PÉNALITÉS pour contenu de mauvaise qualité
                // Manque d'informations
                const hasDescription =
                    item.overview && item.overview.length > 50;
                const hasPoster = !!item.poster_path;
                const hasBackdrop = !!item.backdrop_path;

                if (!hasDescription) score -= 10;
                if (!hasPoster) score -= 10;
                if (!hasBackdrop) score -= 5;

                // Combinaison fatale: peu populaire + peu d'infos
                if (popularity < 5 && (!hasDescription || !hasPoster)) {
                    score -= 30; // GROSSE PÉNALITÉ
                }

                // 5. PÉNALITÉ pour les films courts (moins de 50 minutes)
                if (item.media_type === "movie" && item.runtime) {
                    if (item.runtime < 50) {
                        score -= 50; // GROSSE PÉNALITÉ pour films très courts
                        console.log(
                            `Film court pénalisé: ${item.title || item.name} (${
                                item.runtime
                            }min) - Pénalité: -50`
                        );
                    } else if (item.runtime < 70) {
                        score -= 15; // Pénalité modérée pour films courts
                    }
                    // Bonus léger pour les films de durée normale
                    else if (item.runtime >= 90 && item.runtime <= 180) {
                        score += 5; // Durée idéale
                    }
                }

                // Bonus léger pour les films (après tous les autres critères)
                if (item.media_type === "movie") {
                    score += 5;
                }

                // Ajouter le score de pertinence (mais pondéré plus faiblement)
                score += relevanceScore / 10;

                return score;
            };

            // Tri des résultats selon le nouveau score
            const sortedResults = formattedResults.sort((a, b) => {
                const scoreA = calculateScore(a, searchTitle, searchYear);
                const scoreB = calculateScore(b, searchTitle, searchYear);

                // Debug: afficher les scores pour les 5 premiers résultats
                if (formattedResults.indexOf(a) < 5) {
                    const releaseYear =
                        new Date(
                            a.release_date || a.first_air_date
                        ).getFullYear() || "N/A";
                    const duration =
                        a.media_type === "movie" && a.runtime
                            ? ` ${a.runtime}min`
                            : "";
                    console.log(
                        `${a.title || a.name} (${
                            a.media_type
                        }, ${releaseYear}${duration}): Score=${scoreA.toFixed(
                            1
                        )}, Pop=${a.popularity}, Note=${
                            a.vote_average
                        }, Votes=${a.vote_count}`
                    );
                }

                return scoreB - scoreA; // Ordre décroissant (meilleur score en premier)
            });

            // Pagination côté client pour les résultats triés
            const itemsPerPage = 21;
            const startIndex = (requestedPage - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage;
            const paginatedResults = sortedResults.slice(startIndex, endIndex);

            // Stocker tous les résultats triés pour la pagination
            setAllSortedResults(sortedResults);
            setResults(paginatedResults);
            setTotalPages(Math.ceil(sortedResults.length / itemsPerPage));
            setTotalResults(sortedResults.length);

            console.log(
                `Affichage: ${paginatedResults.length} résultats (page ${requestedPage})`
            );
        } catch (error) {
            console.error("Erreur lors de la recherche:", error);
            setResults([]);
            setTotalPages(0);
            setTotalResults(0);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        if (!query.trim()) return;

        // Mettre à jour l'URL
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
        for (let i = startPage; i <= endPage; i++) {
            pages.push(i);
        }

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
                {/* En-tête de recherche */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold mb-6">Recherche</h1>

                    {/* Barre de recherche */}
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

                    {/* Filtres */}
                    <div className="flex gap-2 mb-4">
                        <Button
                            variant={
                                filterType === "all" ? "default" : "outline"
                            }
                            size="sm"
                            onClick={() => handleFilterChange("all")}
                        >
                            Tout
                        </Button>
                        <Button
                            variant={
                                filterType === "movie" ? "default" : "outline"
                            }
                            size="sm"
                            onClick={() => handleFilterChange("movie")}
                        >
                            Films
                        </Button>
                        <Button
                            variant={
                                filterType === "tv" ? "default" : "outline"
                            }
                            size="sm"
                            onClick={() => handleFilterChange("tv")}
                        >
                            Séries
                        </Button>
                    </div>

                    {/* Informations sur les résultats */}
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

                {/* Chargement */}
                {isLoading && (
                    <div className="flex flex-wrap gap-4 items-start justify-center">
                        {Array.from({ length: 12 }).map((_, i) => (
                            <PortraitMovieCardSkeleton key={i} />
                        ))}
                    </div>
                )}

                {/* Résultats */}
                {!isLoading && results.length > 0 && (
                    <>
                        <div className="flex flex-wrap gap-4 items-start justify-center">
                            {results.map((item) => {
                                if (item.media_type === "tv") {
                                    return (
                                        <PortraitSerieCard
                                            key={`tv-${item.id}`}
                                            serie={item}
                                        />
                                    );
                                } else {
                                    return (
                                        <PortraitMovieCard
                                            key={`movie-${item.id}`}
                                            movie={item}
                                        />
                                    );
                                }
                            })}
                        </div>

                        {renderPagination()}
                    </>
                )}

                {/* Aucun résultat */}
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
                        <Button onClick={() => router.push("/home")}>
                            Retour à l'accueil
                        </Button>
                    </div>
                )}

                {/* Page vide (pas de recherche) */}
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
