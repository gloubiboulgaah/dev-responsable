const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api/v1";

export const statsApi = {
    getUserStats: async () => {
        const token = localStorage.getItem("auth_token");
        if (!token) {
            throw new Error("No authentication token found");
        }

        try {
            const response = await fetch(`${API_BASE_URL}/auth/stats`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error("Error fetching user stats:", error);
            throw error;
        }
    },
};
