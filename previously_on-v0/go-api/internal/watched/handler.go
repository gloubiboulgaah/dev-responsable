package watched

import (
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"example.com/api/internal/auth"
	"example.com/api/internal/database"
	"example.com/api/internal/models"
	"github.com/go-chi/chi/v5"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

func Routes(db *database.MongoDB, authHandlers *auth.AuthHandlers) http.Handler {
	r := chi.NewRouter()

	r.Post("/mark", func(w http.ResponseWriter, r *http.Request) {
		authHeader := r.Header.Get("Authorization")
		if authHeader == "" {
			http.Error(w, "Missing authorization header", http.StatusUnauthorized)
			return
		}

		token := strings.TrimPrefix(authHeader, "Bearer ")
		if token == authHeader {
			http.Error(w, "Invalid authorization header format", http.StatusUnauthorized)
			return
		}

		user, err := authHandlers.GetUserByToken(token)
		if err != nil {
			http.Error(w, "Invalid token", http.StatusUnauthorized)
			return
		}

		var req models.MarkAsWatchedRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, "Invalid JSON", http.StatusBadRequest)
			return
		}

		if req.ItemID == "" || req.ItemType == "" || req.Title == "" {
			http.Error(w, "Missing required fields: item_id, item_type, title", http.StatusBadRequest)
			return
		}

		if req.ItemType != "movie" && req.ItemType != "serie" {
			http.Error(w, "Invalid item_type, must be 'movie' or 'serie'", http.StatusBadRequest)
			return
		}

		collection := db.GetCollection("watched_items")
		existingCount, err := collection.CountDocuments(r.Context(), bson.M{
			"user_id":   user.ID,
			"item_id":   req.ItemID,
			"item_type": req.ItemType,
		})
		if err != nil {
			http.Error(w, "Database error", http.StatusInternalServerError)
			return
		}

		if existingCount > 0 {
			http.Error(w, "Item already marked as watched", http.StatusConflict)
			return
		}

		// Créer l'élément watched (sans BetaSeries)
		watchedItem := models.WatchedItem{
			ID:          primitive.NewObjectID(),
			UserID:      user.ID,
			ItemID:      req.ItemID,
			ItemType:    req.ItemType,
			Title:       req.Title,
			Poster:      req.Poster,
			ReleaseDate: req.ReleaseDate,
			Overview:    req.Overview,
			VoteAverage: req.VoteAverage,
			Genres:      req.Genres,
			ItemData:    req.ItemData,
			WatchedAt:   time.Now(),
			CreatedAt:   time.Now(),
		}

		_, err = collection.InsertOne(r.Context(), watchedItem)
		if err != nil {
			http.Error(w, "Failed to save watched item", http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{
			"message": "Item marked as watched successfully",
			"item":    watchedItem,
		})
	})

	r.Get("/", func(w http.ResponseWriter, r *http.Request) {
		authHeader := r.Header.Get("Authorization")
		if authHeader == "" {
			http.Error(w, "Missing authorization header", http.StatusUnauthorized)
			return
		}

		token := strings.TrimPrefix(authHeader, "Bearer ")
		if token == authHeader {
			http.Error(w, "Invalid authorization header format", http.StatusUnauthorized)
			return
		}

		user, err := authHandlers.GetUserByToken(token)
		if err != nil {
			http.Error(w, "Invalid token", http.StatusUnauthorized)
			return
		}

		collection := db.GetCollection("watched_items")
		cursor, err := collection.Find(r.Context(), bson.M{"user_id": user.ID})
		if err != nil {
			http.Error(w, "Database error", http.StatusInternalServerError)
			return
		}
		defer cursor.Close(r.Context())

		var watchedItems []models.WatchedItem
		if err := cursor.All(r.Context(), &watchedItems); err != nil {
			http.Error(w, "Failed to decode watched items", http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(watchedItems)
	})

	r.Delete("/{itemId}", func(w http.ResponseWriter, r *http.Request) {
		authHeader := r.Header.Get("Authorization")
		if authHeader == "" {
			http.Error(w, "Missing authorization header", http.StatusUnauthorized)
			return
		}

		token := strings.TrimPrefix(authHeader, "Bearer ")
		if token == authHeader {
			http.Error(w, "Invalid authorization header format", http.StatusUnauthorized)
			return
		}

		user, err := authHandlers.GetUserByToken(token)
		if err != nil {
			http.Error(w, "Invalid token", http.StatusUnauthorized)
			return
		}

		itemID := chi.URLParam(r, "itemId")
		if itemID == "" {
			http.Error(w, "Missing item ID", http.StatusBadRequest)
			return
		}

		collection := db.GetCollection("watched_items")
		result, err := collection.DeleteOne(r.Context(), bson.M{
			"user_id": user.ID,
			"item_id": itemID,
		})

		if err != nil {
			http.Error(w, "Database error", http.StatusInternalServerError)
			return
		}

		if result.DeletedCount == 0 {
			http.Error(w, "Item not found in watched list", http.StatusNotFound)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]string{
			"message": "Item removed from watched list",
		})
	})

	return r
}
