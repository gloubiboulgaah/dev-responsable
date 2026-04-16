import SearchMovieCard, { SearchMovieCardSkeleton } from "./SearchMovieCard";

const SearchSerieCard = ({ serie, ...props }) => {
    return <SearchMovieCard serie={serie} {...props} />;
};

const SearchSerieCardSkeleton = SearchMovieCardSkeleton;

export default SearchSerieCard;
export { SearchSerieCardSkeleton };
