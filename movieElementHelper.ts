import type { MovieSearchResult } from "../interfaces/ApiResponseInterfaces";

const posterProxyUrl = "http://localhost:3002/poster";

export function listMovieResults(
    movies: MovieSearchResult[],
    htmlMovieList: HTMLElement,
): void {
    htmlMovieList.innerHTML = "";

    movies.forEach((movie) => {
        const movieTitle = document.createElement("h2");
        movieTitle.textContent =<string> movie.Title;

        const moviePoster = document.createElement("img");
        const posterParams = new URLSearchParams({
            url: movie.Poster === "N/A" ? "" : movie.Poster,
            title: movie.Title,
            year: movie.Year,
        });
        const fallbackPosterUrl = `${posterProxyUrl}?${posterParams.toString()}`;
        if (movie.Poster && movie.Poster !== "N/A") {
            moviePoster.src = movie.Poster;
            moviePoster.addEventListener("error", () => {
                moviePoster.src = fallbackPosterUrl;
            }, { once: true });
        } else {
            moviePoster.src = fallbackPosterUrl;
        }
        moviePoster.alt = `Poster za film ${movie.Title}`;

        const movieHolder = document.createElement("div");
        movieHolder.append(movieTitle, moviePoster);
        htmlMovieList.append(movieHolder);
    });
}
