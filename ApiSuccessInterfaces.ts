
import type { SingleMovieInterface } from "./singleMovieInterface";

export interface ApiSuccessInterfaces {
    Response: "True";
    Search: SingleMovieInterface[];
    totalResults: string;
}
