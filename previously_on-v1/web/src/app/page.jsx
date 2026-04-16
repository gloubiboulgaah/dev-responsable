import Link from "next/link";
import { Button } from "@/components/ui/button";
import DotPattern from "@/components/ui/dot-pattern";
import { cn } from "@/lib/utils";
import ShinyText from "@/components/ShinyText";
import HeroBackground from "@/components/HeroBackground";

export default function Home() {
    return (
        <div className="relative w-full min-h-screen flex items-center justify-center bg-black">
            <DotPattern
                className={cn(
                    "[mask-image:radial-gradient(1200px_circle_at_center,white,transparent)]",
                    "inset-0 h-full w-full opacity-30",
                )}
            />

            <div className="absolute inset-0 z-0">
                <HeroBackground />
            </div>

            <div className="relative z-10 text-center px-6 max-w-6xl mx-auto">
                <div className="mb-12">
                    {/* <h1 className="text-6xl md:text-8xl lg:text-9xl font-black mb-4 leading-none bg-gradient-to-r from-red-400 via-red-500 to-red-300 bg-clip-text text-transparent">
                        LayerOne
                    </h1> */}
                    <ShinyText
                        text="LayerOne"
                        disabled={false}
                        speed={3}
                        className="title text-6xl md:text-8xl lg:text-9xl mb-4"
                    />
                    <p className="text-gray-400 text-lg max-w-md mx-auto mb-8 mt-6">
                        Partagez vos films et séries préférés avec vos amis.
                    </p>
                </div>

                <div
                    className="flex flex-col sm:flex-row items-center justify-center gap-4 transform transition-all duration-1000"
                    style={{ transitionDelay: "1000ms" }}
                >
                    <Link href="/login">
                        <Button className="w-full sm:w-40 bg-white text-black hover:bg-gray-200 font-medium px-6 py-3">
                            Se connecter
                        </Button>
                    </Link>
                    <Link href="/register">
                        <Button
                            variant="outline"
                            className="w-full sm:w-40 bg-transparent border-white text-white hover:bg-white hover:text-black px-6 py-3"
                        >
                            Créer un compte
                        </Button>
                    </Link>
                </div>
            </div>
        </div>
    );
}
