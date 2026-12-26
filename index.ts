import { callOMDBApi } from "./services/omdbApiService";
import { generateYears } from "./helpers/yearGenerateHelper";
import { listMovieResults } from "./helpers/movieElementHelper";
import type { MovieSearchResult } from "./interfaces/ApiResponseInterfaces";

const movieList = document.getElementById("movieList") as HTMLDivElement;
const yearSelect = document.getElementById("movieYears") as HTMLSelectElement;
const searchMovieElement = document.getElementById("searchMovie");
const movieNameElement = document.getElementById("movieName") as HTMLInputElement;
generateYears(1960, yearSelect, null);

if (searchMovieElement) {
    searchMovieElement.addEventListener("click", async (event) => {
        event.preventDefault();
        movieList.innerHTML = "";

        if (!movieNameElement.value.trim()) {
            alert("Please enter a valid movie");
            return;
        }

        try {
            const response = await callOMDBApi([
                { key: "s", value: movieNameElement.value.trim() },
                { key: "y", value: yearSelect.value },
            ]);

            if (response.Response === "False") {
                const errorMessage = document.createElement("h2")as HTMLHeadingElement;
                errorMessage.textContent = response.Error ?? "Filmovi nisu pronađeni.";

                movieList.append(errorMessage);

                return;
            }
            const movies: MovieSearchResult[] = response.Search ?? [];
            if (movies.length === 0) {
                movieList.textContent = response.Error ?? "Filmovi nisu pronađeni.";
                return;
            }

            listMovieResults(movies, movieList);
        } catch (error) {
            console.error("OMDb API poziv nije uspeo:", error);
            movieList.textContent = "Pretraga nije uspela. Pokušaj ponovo.";
        }
    });
}
