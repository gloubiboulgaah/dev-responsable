"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const AuthContext = createContext({});
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api/v1";

const parseApiResponse = async (response) => {
    const contentType = response.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
        return response.json();
    }

    const text = await response.text();
    return text ? { error: text } : {};
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const initAuth = async () => {
            try {
                const token = localStorage.getItem("auth_token");
                const storedUser = localStorage.getItem("auth_user");

                if (token) {
                    if (storedUser) {
                        try {
                            const userData = JSON.parse(storedUser);
                            setUser(userData);
                        } catch (e) {
                            console.warn("Invalid stored user data");
                        }
                    }

                    try {
                        const response = await fetch(
                            `${API_BASE_URL}/auth/profile`,
                            {
                                headers: {
                                    Authorization: `Bearer ${token}`,
                                },
                            }
                        );

                        if (response.ok) {
                            const userData = await response.json();
                            console.log("DEBUG: Received user data:", userData);
                            setUser(userData);
                            localStorage.setItem(
                                "auth_user",
                                JSON.stringify(userData)
                            );
                        } else {
                            clearAuthData();
                            setUser(null);
                        }
                    } catch (error) {
                        if (!storedUser) {
                            clearAuthData();
                            setUser(null);
                        }
                        console.warn(
                            "Network error during auth check, using cached data"
                        );
                    }
                } else {
                    clearAuthData();
                    setUser(null);
                }
            } catch (error) {
                console.error("Error initializing auth:", error);
                clearAuthData();
                setUser(null);
            }
            setLoading(false);
        };

        const clearAuthData = () => {
            localStorage.removeItem("auth_token");
            localStorage.removeItem("auth_user");
        };

        initAuth();
    }, []);

    const login = async (email, password) => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ email, password }),
            });

            const data = await parseApiResponse(response);

            if (response.ok) {
                setUser(data.user);
                localStorage.setItem("auth_token", data.token);
                localStorage.setItem("auth_user", JSON.stringify(data.user));
                return { success: true };
            } else {
                return { success: false, error: data.error || "Login failed" };
            }
        } catch (error) {
            console.error("Login error:", error);
            return { success: false, error: "Network error" };
        }
    };

    const register = async (userData) => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(userData),
            });

            const data = await parseApiResponse(response);

            if (response.ok) {
                setUser(data.user);
                localStorage.setItem("auth_token", data.token);
                localStorage.setItem("auth_user", JSON.stringify(data.user));
                return { success: true };
            } else {
                return { success: false, error: data.error || "Registration failed" };
            }
        } catch (error) {
            console.error("Registration error:", error);
            return { success: false, error: "Network error" };
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem("auth_token");
        localStorage.removeItem("auth_user");
        router.push("/login");
    };

    const getAuthToken = () => {
        return localStorage.getItem("auth_token");
    };

    const isAuthenticated = () => {
        return !!user && !!getAuthToken();
    };

    const getUserStats = async () => {
        try {
            const token = getAuthToken();
            if (!token) return null;

            const response = await fetch(`${API_BASE_URL}/auth/stats`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (response.ok) {
                return await response.json();
            }
            return null;
        } catch (error) {
            console.error("Error fetching user stats:", error);
            return null;
        }
    };

    const value = {
        user,
        loading,
        login,
        register,
        logout,
        getAuthToken,
        isAuthenticated,
        getUserStats,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
