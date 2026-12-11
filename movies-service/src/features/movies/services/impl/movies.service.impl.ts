// Archivo: src/features/movies/services/impl/movies.service.impl.ts
import axios from 'axios';
import { IMoviesService, GenreDTO, MovieDetailsDTO } from '../movies.service';
import { MovieDTO } from '../../dto/movie.dto';
import { MoviesMapper } from '../../mappers/movies.mapper';

export class MoviesServiceImpl implements IMoviesService {
    private apiKey = process.env.TMDB_API_KEY;
    private baseUrl = process.env.TMDB_BASE_URL;

    private static readonly ALLOWED_SORTS = [
        'popularity.desc',
        'vote_average.desc',
        'release_date.desc',
        'title.asc'
    ];

    private static sortLocally(movies: any[], sortBy: string): any[] {
        const list = [...movies];
        switch (sortBy) {
            case 'vote_average.desc':
                return list.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
            case 'release_date.desc':
                return list.sort((a, b) => (b.release_date || '').localeCompare(a.release_date || ''));
            case 'title.asc':
                return list.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'es'));
            default:
                return list.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
        }
    }

    private validateConfig() {
        if (!this.apiKey) throw new Error("API Key de TMDB no configurada en el .env");
        if (!this.baseUrl) throw new Error("TMDB_BASE_URL no configurada en el .env");
    }

    async getPopularMovies(params?: {
        page?: number;
        genreId?: number;
        searchQuery?: string;
        sortBy?: string;
        minRating?: number;
    }): Promise<{ data: MovieDTO[]; totalPages: number; totalResults: number }> {
        this.validateConfig();
        
        console.log('[MoviesService] API Key:', this.apiKey ? 'CONFIGURADA' : 'FALTANTE');
        console.log('[MoviesService] Base URL:', this.baseUrl);
        console.log('[MoviesService] Params:', params);

        try {
            // /movie/popular IGNORA with_genres, sort_by y vote_average.gte.
            // Por eso, sin búsqueda usamos /discover/movie, que sí soporta filtros.
            const isSearch = !!params?.searchQuery && params.searchQuery.trim().length > 0;
            const url = isSearch
                ? `${this.baseUrl}/search/movie`
                : `${this.baseUrl}/discover/movie`;

            console.log('[MoviesService] Llamando a:', url);

            const sortBy = MoviesServiceImpl.ALLOWED_SORTS.includes(params?.sortBy || '')
                ? params!.sortBy!
                : 'popularity.desc';
            const minRating = params?.minRating && params.minRating > 0 ? params.minRating : 0;

            const requestParams: any = {
                api_key: this.apiKey,
                language: 'es-MX',
                page: params?.page || 1,
                include_adult: false
            };

            if (isSearch) {
                requestParams.query = params!.searchQuery!.trim();
            } else {
                requestParams.include_video = false;
                if (params?.genreId) requestParams.with_genres = params.genreId;

                if (sortBy === 'release_date.desc') {
                    // Sólo películas ya estrenadas (si no, salen estrenos de 2030 sin datos)
                    requestParams.sort_by = 'primary_release_date.desc';
                    requestParams['primary_release_date.lte'] = new Date().toISOString().slice(0, 10);
                    requestParams['vote_count.gte'] = 50;
                } else if (sortBy === 'title.asc') {
                    requestParams.sort_by = 'title.asc';
                    requestParams['vote_count.gte'] = 100;
                } else {
                    requestParams.sort_by = sortBy;
                }

                if (sortBy === 'vote_average.desc') {
                    // Evita películas con 1 voto de 10/10
                    requestParams['vote_count.gte'] = 300;
                }

                if (minRating > 0) {
                    requestParams['vote_average.gte'] = minRating;
                    // Un rating sólo es fiable con un mínimo de votos
                    requestParams['vote_count.gte'] = Math.max(requestParams['vote_count.gte'] || 0, 50);
                }
            }

            const response = await axios.get(url, { params: requestParams });

            console.log('[MoviesService] Respuesta TMDB status:', response.status);
            console.log('[MoviesService] Películas recibidas:', response.data.results?.length || 0);

            let rawMovies: any[] = response.data.results || [];

            // /search/movie no acepta filtros: los aplicamos sobre la página de resultados
            if (isSearch) {
                if (params?.genreId) {
                    rawMovies = rawMovies.filter(m => (m.genre_ids || []).includes(params.genreId));
                }
                if (minRating > 0) {
                    rawMovies = rawMovies.filter(m => (m.vote_average || 0) >= minRating);
                }
                rawMovies = MoviesServiceImpl.sortLocally(rawMovies, sortBy);
            }

            const mappedMovies = rawMovies.map((movie: any) => MoviesMapper.toDTO(movie));
            const filteredLocally = isSearch && (!!params?.genreId || minRating > 0);

            return {
                data: mappedMovies,
                // TMDB no permite pasar de la página 500
                totalPages: Math.min(response.data.total_pages || 1, 500),
                totalResults: filteredLocally
                    ? mappedMovies.length
                    : (response.data.total_results ?? rawMovies.length)
            };
            
        } catch (error: any) {
            console.error('[MoviesService] ERROR DETALLADO:');
            console.error('  - Message:', error.message);
            console.error('  - Code:', error.code);
            console.error('  - Status:', error.response?.status);
            console.error('  - StatusText:', error.response?.statusText);
            console.error('  - Response Data:', JSON.stringify(error.response?.data, null, 2));
            console.error('  - Config URL:', error.config?.url);
            console.error('  - Config Params:', error.config?.params);
            throw new Error("No se pudieron obtener las películas.");
        }
    }

    async getGenres(): Promise<GenreDTO[]> {
        this.validateConfig();

        try {
            const response = await axios.get(`${this.baseUrl}/genre/movie/list`, {
                params: {
                    api_key: this.apiKey,
                    language: 'es-MX'
                }
            });

            return response.data.genres || [];
        } catch (error: any) {
            console.error('[MoviesService] Error getting genres:', error.message);
            return [];
        }
    }

    async getMovieDetails(id: number): Promise<MovieDetailsDTO | null> {
        this.validateConfig();

        try {
            const response = await axios.get(`${this.baseUrl}/movie/${id}`, {
                params: {
                    api_key: this.apiKey,
                    language: 'es-MX',
                    append_to_response: 'credits,videos,images,recommendations,watch/providers',
                    // Sin esto TMDB sólo devuelve videos/imágenes en es-MX (casi siempre 0 o 1)
                    include_video_language: 'es,en',
                    include_image_language: 'es,en,null'
                }
            });

            const movie = response.data;

            // Map genres
            const genres = (movie.genres || []).map((g: any) => ({
                id: g.id,
                name: g.name
            }));

            // Map cast
            const cast = (movie.credits?.cast || []).slice(0, 20).map((c: any) => ({
                id: c.id,
                name: c.name,
                character: c.character,
                profilePath: c.profile_path ? `https://image.tmdb.org/t/p/w185${c.profile_path}` : null,
                order: c.order
            }));

            // Map crew
            const crew = (movie.credits?.crew || []).map((c: any) => ({
                id: c.id,
                name: c.name,
                job: c.job,
                department: c.department,
                profilePath: c.profile_path ? `https://image.tmdb.org/t/p/w185${c.profile_path}` : null
            }));

            // Map videos
            const videos = (movie.videos?.results || []).map((v: any) => ({
                id: v.id,
                key: v.key,
                name: v.name,
                site: v.site,
                type: v.type,
                official: v.official,
                publishedAt: v.published_at
            }));

            // Map images
            const images = {
                backdrops: (movie.images?.backdrops || []).map((b: any) => ({
                    filePath: b.file_path,
                    width: b.width,
                    height: b.height
                })),
                posters: (movie.images?.posters || []).map((p: any) => ({
                    filePath: p.file_path,
                    width: p.width,
                    height: p.height
                }))
            };

            // Map recommendations
            const recommendations = (movie.recommendations?.results || []).slice(0, 12).map((r: any) => ({
                id: r.id,
                title: r.title || r.original_title,
                overview: r.overview || '',
                releaseDate: r.release_date || '',
                posterPath: r.poster_path ? `https://image.tmdb.org/t/p/w500${r.poster_path}` : null,
                voteAverage: r.vote_average ?? 0
            }));

            // Map watch providers
            const watchProviders: Record<string, any> = {};
            if (movie['watch/providers']?.results) {
                Object.entries(movie['watch/providers'].results).forEach(([country, data]: [string, any]) => {
                    if (data.flatrate) {
                        watchProviders[country] = {
                            link: data.link,
                            flatrate: data.flatrate.map((p: any) => ({
                                providerName: p.provider_name,
                                logoPath: p.logo_path ? `https://image.tmdb.org/t/p/w45${p.logo_path}` : null
                            }))
                        };
                    }
                });
            }

            return {
                id: movie.id,
                title: movie.title,
                overview: movie.overview,
                posterPath: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : '',
                releaseDate: movie.release_date,
                rating: movie.vote_average,
                runtime: movie.runtime,
                budget: movie.budget,
                revenue: movie.revenue,
                originalLanguage: movie.original_language,
                genres,
                credits: { cast, crew },
                videos,
                images,
                recommendations,
                watchProviders
            };

        } catch (error: any) {
            console.error('[MoviesService] Error getting movie details:', error.message);
            return null;
        }
    }

    async getMovieById(id: number): Promise<MovieDTO | null> {
        const details = await this.getMovieDetails(id);
        if (!details) return null;
        
        return MoviesMapper.toDTO({
            id: details.id,
            title: details.title,
            overview: details.overview,
            poster_path: details.posterPath.replace('https://image.tmdb.org/t/p/w500', ''),
            release_date: details.releaseDate,
            vote_average: details.rating
        });
    }
}