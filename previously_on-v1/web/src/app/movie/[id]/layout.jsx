export async function generateMetadata({ params }) {
    const resolvedParams = await params;
    return {
        title: "Details Film",
        description: "Consultez les details d'un film: synopsis, casting et informations.",
        alternates: {
            canonical: `/movie/${resolvedParams.id}`,
        },
    };
}

export default function MovieDetailsLayout({ children }) {
    return children;
}
