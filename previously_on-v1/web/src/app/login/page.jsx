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

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const router = useRouter();
    const { login } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");

        const result = await login(email, password);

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

            <Card className="w-full max-w-md bg-gray-900/80 border-gray-800 backdrop-blur-sm">
                <CardHeader className="space-y-1">
                    <CardTitle className="text-2xl font-bold text-center text-white">
                        Connexion
                    </CardTitle>
                    <CardDescription className="text-center text-gray-400">
                        Connectez-vous à votre compte LayerOne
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
                            <Label htmlFor="email" className="text-gray-300">
                                Email
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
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
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 focus:border-gray-600"
                                placeholder="••••••••"
                                required
                            />
                        </div>

                        <Button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-red-600 hover:bg-red-700 text-white font-medium"
                        >
                            {isLoading ? "Connexion..." : "Se connecter"}
                        </Button>
                    </form>

                    <div className="mt-6 text-center">
                        <p className="text-gray-400">
                            Pas encore de compte ?{" "}
                            <Link
                                href="/register"
                                className="text-red-400 hover:text-red-300 transition-colors font-medium"
                            >
                                S'inscrire
                            </Link>
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
