export interface MovieSearchResult {
    Title: string;
    Year: string;
    imdbID: string;
    Type: string;
    Poster: string;
}

export interface ApiResponseInterface {
    Search?: MovieSearchResult[];
    totalResults?: string;
    Response: "True" | "False";
    Error?: string;
}
