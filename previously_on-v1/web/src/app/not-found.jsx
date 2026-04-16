import FuzzyText from "@/components/FuzzyText";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen gap-4 px-4 text-center">
            <h1 className="sr-only">Page non trouvee</h1>
            <FuzzyText
                baseIntensity={0.08}
                hoverIntensity={0.5}
                enableHover={true}
            >
                404
            </FuzzyText>
            <FuzzyText
                baseIntensity={0.08}
                hoverIntensity={0.5}
                enableHover={true}
                fontSize="24px"
            >
                Oups ! Cette page n'existe pas.
            </FuzzyText>
            <Link href="/">
                <Button type="button">Retour a l'accueil</Button>
            </Link>
        </div>
    );
}
