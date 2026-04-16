const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api/v1";

export const watchedApi = {
    markAsWatched: async (item, itemType) => {
        const token = localStorage.getItem("auth_token");

        if (!token) {
            throw new Error("Not authenticated");
        }

        const requestData = {
            item_id: item.id.toString(),
            item_type: itemType,
            title: itemType === "movie" ? item.title : item.name || item.title,
            poster: item.poster_path || "",
            release_date:
                itemType === "movie" ? item.release_date : item.first_air_date,
            overview: item.overview || "",
            vote_average: item.vote_average || 0,
            genres: item.genres
                ? item.genres.map((g) => (typeof g === "object" ? g.name : g))
                : [],
            item_data: item,
        };

        const response = await fetch(`${API_BASE_URL}/watched/mark`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(requestData),
        });

        if (!response.ok) {
            if (response.status === 401) {
                localStorage.removeItem("auth_token");
                localStorage.removeItem("auth_user");
                throw new Error("Session expired, please login again");
            }

            const errorData = await response.text();
            throw new Error(`Failed to mark as watched: ${errorData}`);
        }

        return response.json();
    },

    getWatchedItems: async () => {
        const token = localStorage.getItem("auth_token");

        if (!token) {
            throw new Error("Not authenticated");
        }

        const response = await fetch(`${API_BASE_URL}/watched`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            if (response.status === 401) {
                localStorage.removeItem("auth_token");
                localStorage.removeItem("auth_user");
                throw new Error("Session expired, please login again");
            }
            throw new Error("Failed to fetch watched items");
        }

        return response.json();
    },

    removeFromWatched: async (itemId) => {
        const token = localStorage.getItem("auth_token");

        if (!token) {
            throw new Error("Not authenticated");
        }

        const response = await fetch(`${API_BASE_URL}/watched/${itemId}`, {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            if (response.status === 401) {
                localStorage.removeItem("auth_token");
                localStorage.removeItem("auth_user");
                throw new Error("Session expired, please login again");
            }
            throw new Error("Failed to remove from watched");
        }

        return response.json();
    },
};
