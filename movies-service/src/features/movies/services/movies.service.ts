// Archivo: src/features/movies/services/movies.service.ts
import { MovieDTO } from '../dto/movie.dto';

export interface GenreDTO {
    id: number;
    name: string;
}

export interface MovieDetailsDTO {
    id: number;
    title: string;
    overview: string;
    posterPath: string;
    releaseDate: string;
    rating: number;
    runtime?: number;
    budget?: number;
    revenue?: number;
    originalLanguage?: string;
    genres?: GenreDTO[];
    credits?: {
        cast: Array<{ id: number; name: string; character: string; profilePath: string | null; order: number }>;
        crew: Array<{ id: number; name: string; job: string; department: string; profilePath: string | null }>;
    };
    videos?: Array<{ id: string; key: string; name: string; site: string; type: string; official: boolean; publishedAt: string }>;
    images?: {
        backdrops: Array<{ filePath: string; width: number; height: number }>;
        posters: Array<{ filePath: string; width: number; height: number }>;
    };
    recommendations?: Array<{ id: number; title: string; overview: string; releaseDate: string; posterPath: string | null; voteAverage: number }>;
    watchProviders?: Record<string, { link: string; flatrate?: Array<{ providerName: string; logoPath: string }> }>;
}

export interface IMoviesService {
    getPopularMovies(params?: {
        page?: number;
        genreId?: number;
        searchQuery?: string;
        sortBy?: string;
        minRating?: number;
    }): Promise<{ data: MovieDTO[]; totalPages: number; totalResults: number }>;
    getGenres(): Promise<GenreDTO[]>;
    getMovieDetails(id: number): Promise<MovieDetailsDTO | null>;
    getMovieById(id: number): Promise<MovieDTO | null>; 
}