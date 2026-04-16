"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import DotPattern from "@/components/ui/dot-pattern";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

export default function RegisterPage() {
    const router = useRouter();
    const { register } = useAuth();
    const [formData, setFormData] = useState({
        username: "",
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        confirmPassword: "",
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");

        if (formData.password !== formData.confirmPassword) {
            setError("Les mots de passe ne correspondent pas");
            setIsLoading(false);
            return;
        }

        if (formData.password.length < 6) {
            setError("Le mot de passe doit contenir au moins 6 caractères");
            setIsLoading(false);
            return;
        }

        const result = await register(formData);

        if (result.success) {
            router.push("/home");
        } else {
            setError(result.error);
        }

        setIsLoading(false);
    };

    return (
        <div className="relative min-h-screen bg-black flex items-center justify-center p-4">
            <DotPattern
                className={cn(
                    "[mask-image:radial-gradient(800px_circle_at_center,white,transparent)]",
                    "inset-0 h-full w-full opacity-40"
                )}
            />

            <Card className="w-full max-w-lg bg-gray-900/80 border-gray-800 backdrop-blur-sm">
                <CardHeader className="space-y-1">
                    <CardTitle className="text-2xl font-bold text-center text-white">
                        Inscription
                    </CardTitle>
                    <CardDescription className="text-center text-gray-400">
                        Créez votre compte LayerOne
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {error && (
                        <div
                            role="alert"
                            aria-live="assertive"
                            className="bg-red-900/20 border border-red-800 rounded-lg p-3 mb-6"
                        >
                            <p className="text-red-400 text-sm">{error}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="username" className="text-gray-300">
                                Nom d'utilisateur
                            </Label>
                            <Input
                                id="username"
                                name="username"
                                type="text"
                                value={formData.username}
                                onChange={handleInputChange}
                                className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 focus:border-gray-600"
                                placeholder="votre_username"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label
                                    htmlFor="firstName"
                                    className="text-gray-300"
                                >
                                    Prénom
                                </Label>
                                <Input
                                    id="firstName"
                                    name="firstName"
                                    type="text"
                                    value={formData.firstName}
                                    onChange={handleInputChange}
                                    className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 focus:border-gray-600"
                                    placeholder="John"
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <Label
                                    htmlFor="lastName"
                                    className="text-gray-300"
                                >
                                    Nom
                                </Label>
                                <Input
                                    id="lastName"
                                    name="lastName"
                                    type="text"
                                    value={formData.lastName}
                                    onChange={handleInputChange}
                                    className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 focus:border-gray-600"
                                    placeholder="Doe"
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="email" className="text-gray-300">
                                Email
                            </Label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                value={formData.email}
                                onChange={handleInputChange}
                                className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 focus:border-gray-600"
                                placeholder="votre@email.com"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="password" className="text-gray-300">
                                Mot de passe
                            </Label>
                            <Input
                                id="password"
                                name="password"
                                type="password"
                                value={formData.password}
                                onChange={handleInputChange}
                                className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 focus:border-gray-600"
                                placeholder="••••••••"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label
                                htmlFor="confirmPassword"
                                className="text-gray-300"
                            >
                                Confirmer le mot de passe
                            </Label>
                            <Input
                                id="confirmPassword"
                                name="confirmPassword"
                                type="password"
                                value={formData.confirmPassword}
                                onChange={handleInputChange}
                                className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 focus:border-gray-600"
                                placeholder="••••••••"
                                required
                            />
                        </div>

                        <Button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-red-600 hover:bg-red-700 text-white font-medium mt-6"
                        >
                            {isLoading ? "Inscription..." : "S'inscrire"}
                        </Button>
                    </form>

                    <div className="mt-6 text-center">
                        <p className="text-gray-400">
                            Déjà un compte ?{" "}
                            <Link
                                href="/login"
                                className="text-red-400 hover:text-red-300 transition-colors font-medium"
                            >
                                Se connecter
                            </Link>
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
