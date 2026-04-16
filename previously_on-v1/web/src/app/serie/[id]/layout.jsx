export async function generateMetadata({ params }) {
    const resolvedParams = await params;
    return {
        title: "Details Serie",
        description:
            "Consultez les details d'une serie: synopsis, saisons, casting et informations.",
        alternates: {
            canonical: `/serie/${resolvedParams.id}`,
        },
    };
}

export default function SerieDetailsLayout({ children }) {
    return children;
}
