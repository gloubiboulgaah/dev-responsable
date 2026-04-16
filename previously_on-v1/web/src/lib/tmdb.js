export const TMDB_CONFIG = {
    BASE_URL: "https://api.themoviedb.org/3",
    IMAGE_BASE_URL: "https://image.tmdb.org/t/p",
    API_KEY:
        process.env.NEXT_PUBLIC_TMDB_API_KEY ||
        "66087d1d44193f07bb421a52b3e1ba3e",
    IMAGE_SIZES: {
        poster: "w500",
        backdrop: "w1280",
        profile: "w185",
    },
};

const requestCache = new Map();
const CACHE_TTL = 5 * 60 * 1000;
const genreCache = {
    movie: null,
    tv: null,
};

const fetchJson = async (url, ttlMs = CACHE_TTL) => {
    const now = Date.now();
    const cached = requestCache.get(url);

    if (cached && cached.expiresAt > now) {
        return cached.data;
    }

    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`TMDB request failed: ${response.status}`);
    }

    const data = await response.json();
    requestCache.set(url, {
        data,
        expiresAt: now + ttlMs,
    });

    return data;
};

const getGenresMap = async (type) => {
    if (genreCache[type]) {
        return genreCache[type];
    }

    const data = await fetchJson(
        `${TMDB_CONFIG.BASE_URL}/genre/${type}/list?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR`,
        24 * 60 * 60 * 1000
    );

    const map = (data.genres || []).reduce((acc, genre) => {
        acc[genre.id] = genre.name;
        return acc;
    }, {});

    genreCache[type] = map;
    return map;
};

const withGenreNames = (items, genresMap) =>
    (items || []).map((item) => ({
        ...item,
        genreNames: (item.genre_ids || []).map((id) => genresMap[id]).filter(Boolean),
    }));

export const tmdbApi = {
    enrichMovieWithImages: async (movieId) => {
        try {
            const [details, images] = await Promise.all([
                fetchJson(
                    `${TMDB_CONFIG.BASE_URL}/movie/${movieId}?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR`
                ),
                fetchJson(
                    `${TMDB_CONFIG.BASE_URL}/movie/${movieId}/images?api_key=${TMDB_CONFIG.API_KEY}`
                ),
            ]);

            const logo = images.logos?.find(
                (item) =>
                    item.iso_639_1 === "fr" ||
                    item.iso_639_1 === "en" ||
                    item.iso_639_1 === null
            );

            return {
                backdrop_path: details.backdrop_path,
                logo_path: logo?.file_path || null,
            };
        } catch {
            return {
                backdrop_path: null,
                logo_path: null,
            };
        }
    },

    enrichSerieWithImages: async (serieId) => {
        try {
            const [details, images] = await Promise.all([
                fetchJson(
                    `${TMDB_CONFIG.BASE_URL}/tv/${serieId}?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR`
                ),
                fetchJson(
                    `${TMDB_CONFIG.BASE_URL}/tv/${serieId}/images?api_key=${TMDB_CONFIG.API_KEY}`
                ),
            ]);

            const logo = images.logos?.find(
                (item) =>
                    item.iso_639_1 === "fr" ||
                    item.iso_639_1 === "en" ||
                    item.iso_639_1 === null
            );

            return {
                backdrop_path: details.backdrop_path,
                logo_path: logo?.file_path || null,
            };
        } catch {
            return {
                backdrop_path: null,
                logo_path: null,
            };
        }
    },

    getLatestReleases: async () => {
        try {
            const [data, genresMap] = await Promise.all([
                fetchJson(
                    `${TMDB_CONFIG.BASE_URL}/movie/now_playing?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR&page=1`
                ),
                getGenresMap("movie"),
            ]);

            return { ...data, results: withGenreNames(data.results, genresMap) };
        } catch {
            return { results: [] };
        }
    },

    getTopRated: async (page = 1) => {
        try {
            const [data, genresMap] = await Promise.all([
                fetchJson(
                    `${TMDB_CONFIG.BASE_URL}/movie/top_rated?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR&page=${page}`
                ),
                getGenresMap("movie"),
            ]);

            return { ...data, results: withGenreNames(data.results, genresMap) };
        } catch {
            return { results: [] };
        }
    },

    getTopRatedMovies: async () => {
        try {
            const [data, genresMap] = await Promise.all([
                fetchJson(
                    `${TMDB_CONFIG.BASE_URL}/movie/top_rated?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR&page=1`
                ),
                getGenresMap("movie"),
            ]);

            return {
                results: withGenreNames(data.results, genresMap).slice(0, 30),
            };
        } catch {
            return { results: [] };
        }
    },

    getLatestSeries: async () => {
        try {
            const [data, genresMap] = await Promise.all([
                fetchJson(
                    `${TMDB_CONFIG.BASE_URL}/tv/on_the_air?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR&page=1`
                ),
                getGenresMap("tv"),
            ]);

            return { ...data, results: withGenreNames(data.results, genresMap) };
        } catch {
            return { results: [] };
        }
    },

    getTopRatedSeries: async (page = 1) => {
        try {
            const [data, genresMap] = await Promise.all([
                fetchJson(
                    `${TMDB_CONFIG.BASE_URL}/tv/top_rated?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR&page=${page}`
                ),
                getGenresMap("tv"),
            ]);

            return {
                results: withGenreNames(data.results, genresMap).slice(0, 30),
            };
        } catch {
            return { results: [] };
        }
    },

    getMovieDetails: async (movieId) => {
        const [details, credits, images] = await Promise.all([
            fetchJson(
                `${TMDB_CONFIG.BASE_URL}/movie/${movieId}?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR`
            ),
            fetchJson(
                `${TMDB_CONFIG.BASE_URL}/movie/${movieId}/credits?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR`
            ),
            fetchJson(
                `${TMDB_CONFIG.BASE_URL}/movie/${movieId}/images?api_key=${TMDB_CONFIG.API_KEY}`
            ),
        ]);

        const logo = images.logos?.find(
            (item) =>
                item.iso_639_1 === "fr" ||
                item.iso_639_1 === "en" ||
                item.iso_639_1 === null
        );

        return {
            ...details,
            credits,
            logo_path: logo?.file_path || null,
        };
    },

    getSeriesDetails: async (seriesId) => {
        const [details, credits, images] = await Promise.all([
            fetchJson(
                `${TMDB_CONFIG.BASE_URL}/tv/${seriesId}?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR`
            ),
            fetchJson(
                `${TMDB_CONFIG.BASE_URL}/tv/${seriesId}/credits?api_key=${TMDB_CONFIG.API_KEY}&language=fr-FR`
            ),
            fetchJson(
                `${TMDB_CONFIG.BASE_URL}/tv/${seriesId}/images?api_key=${TMDB_CONFIG.API_KEY}`
            ),
        ]);

        const logo = images.logos?.find(
            (item) =>
                item.iso_639_1 === "fr" ||
                item.iso_639_1 === "en" ||
                item.iso_639_1 === null
        );

        return {
            ...details,
            credits,
            logo_path: logo?.file_path || null,
        };
    },

    getImageUrl: (path, size = "w500") => {
        if (!path) return "/placeholder-movie.jpg";
        return `${TMDB_CONFIG.IMAGE_BASE_URL}/${size}${path}`;
    },
};
