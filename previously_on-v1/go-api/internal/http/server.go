package http

import (
	"net/http"
	"os"
	"strings"

	"example.com/api/internal/auth"
	"example.com/api/internal/database"
	"example.com/api/internal/movies"
	"example.com/api/internal/watched"
	"example.com/api/internal/watchlist"
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
)

func NewRouter(db *database.MongoDB) http.Handler {
	r := chi.NewRouter()

	allowedOrigins := []string{"http://localhost:3000"}
	if origins := os.Getenv("CORS_ALLOWED_ORIGINS"); origins != "" {
		allowedOrigins = strings.Split(origins, ",")
	}

	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   allowedOrigins,
		AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type", "X-CSRF-Token"},
		ExposedHeaders:   []string{"Link"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	r.Use(middleware.Logger, middleware.Recoverer)

	r.Mount("/", movies.Routes(db))

	// Nouveau système d'authentification MongoDB + JWT
	authService := auth.NewAuthService(db)
	jwtService := auth.NewJWTService()
	authHandlers := auth.NewAuthHandlers(authService, jwtService)

	r.Route("/api/v1", func(api chi.Router) {
		api.Get("/health", func(w http.ResponseWriter, _ *http.Request) {
			w.WriteHeader(200)
			w.Write([]byte("🎬 LayerOne API is running!"))
		})

		// Routes d'authentification
		api.Route("/auth", func(auth chi.Router) {
			authHandlers.RegisterRoutes(auth)
		})

		api.Mount("/movies", movies.Routes(db))

		api.Mount("/history", movies.HistoryRoutes(db))

		api.Mount("/watchlist", watchlist.Routes(db, authHandlers))

		api.Mount("/watched", watched.Routes(db, authHandlers))
	})
	return r
}
