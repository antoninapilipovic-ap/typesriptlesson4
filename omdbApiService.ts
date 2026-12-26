import type { ApiParametersInterfaces } from "../interfaces/ApiParametersInterfaces";
import type { ApiResponseInterface } from "../interfaces/ApiResponseInterfaces";
import axios from "axios";

const API_KEY = "dc9d8df9";
const API_URL = "https://www.omdbapi.com/";

export function buildUrl(params: ApiParametersInterfaces[]): string {
    const searchParams = new URLSearchParams();

    for (const { key, value } of params) {
        searchParams.set(key, value);
    }

    searchParams.set("apikey", API_KEY);
    return `${API_URL}?${searchParams.toString()}`;
}

export async function callOMDBApi(
    params: ApiParametersInterfaces[],
): Promise<ApiResponseInterface> {
    const url = buildUrl(params);
    const response = await axios.get<ApiResponseInterface>(url);
    return response.data;
}
