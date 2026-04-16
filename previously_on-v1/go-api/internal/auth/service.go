package auth

import (
	"context"
	"errors"
	"time"

	"example.com/api/internal/database"
	"example.com/api/internal/models"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"golang.org/x/crypto/bcrypt"
)

type AuthService struct {
	db *database.MongoDB
}

func NewAuthService(db *database.MongoDB) *AuthService {
	return &AuthService{db: db}
}

// HashPassword hashes a password using bcrypt
func (s *AuthService) HashPassword(password string) (string, error) {
	hashedBytes, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return "", err
	}
	return string(hashedBytes), nil
}

// VerifyPassword verifies a password against a hash
func (s *AuthService) VerifyPassword(hashedPassword, password string) error {
	return bcrypt.CompareHashAndPassword([]byte(hashedPassword), []byte(password))
}

// RegisterUser creates a new user account
func (s *AuthService) RegisterUser(req *models.RegisterRequest) (*models.User, error) {
	// Check if user already exists
	existingUser, err := s.GetUserByEmail(req.Email)
	if err == nil && existingUser != nil {
		return nil, errors.New("user with this email already exists")
	}

	// Check if username is taken
	existingUser, err = s.GetUserByUsername(req.Username)
	if err == nil && existingUser != nil {
		return nil, errors.New("username is already taken")
	}

	// Hash password
	hashedPassword, err := s.HashPassword(req.Password)
	if err != nil {
		return nil, err
	}

	// Create new user
	user := &models.User{
		ID:        primitive.NewObjectID(),
		Username:  req.Username,
		FirstName: req.FirstName,
		LastName:  req.LastName,
		Email:     req.Email,
		Password:  hashedPassword,
		CreatedAt: time.Now(),
		UpdatedAt: time.Now(),
	}

	// Insert user into database
	collection := s.db.Database.Collection("users")
	_, err = collection.InsertOne(context.Background(), user)
	if err != nil {
		return nil, err
	}

	// Return user without password
	user.Password = ""
	return user, nil
}

// LoginUser authenticates a user
func (s *AuthService) LoginUser(req *models.LoginRequest) (*models.User, error) {
	user, err := s.GetUserByEmail(req.Email)
	if err != nil {
		return nil, errors.New("invalid email or password")
	}

	// Verify password
	err = s.VerifyPassword(user.Password, req.Password)
	if err != nil {
		return nil, errors.New("invalid email or password")
	}

	// Clear password before returning
	user.Password = ""
	return user, nil
}

// GetUserByEmail retrieves a user by email
func (s *AuthService) GetUserByEmail(email string) (*models.User, error) {
	collection := s.db.Database.Collection("users")
	var user models.User

	err := collection.FindOne(context.Background(), bson.M{"email": email}).Decode(&user)
	if err != nil {
		if err == mongo.ErrNoDocuments {
			return nil, errors.New("user not found")
		}
		return nil, err
	}

	return &user, nil
}

// GetUserByUsername retrieves a user by username
func (s *AuthService) GetUserByUsername(username string) (*models.User, error) {
	collection := s.db.Database.Collection("users")
	var user models.User

	err := collection.FindOne(context.Background(), bson.M{"username": username}).Decode(&user)
	if err != nil {
		if err == mongo.ErrNoDocuments {
			return nil, errors.New("user not found")
		}
		return nil, err
	}

	return &user, nil
}

// GetUserByID retrieves a user by ID
func (s *AuthService) GetUserByID(userID primitive.ObjectID) (*models.User, error) {
	collection := s.db.Database.Collection("users")
	var user models.User

	err := collection.FindOne(context.Background(), bson.M{"_id": userID}).Decode(&user)
	if err != nil {
		if err == mongo.ErrNoDocuments {
			return nil, errors.New("user not found")
		}
		return nil, err
	}

	// Clear password
	user.Password = ""
	return &user, nil
}

// GetUserStats retrieves statistics for a user
func (s *AuthService) GetUserStats(userID primitive.ObjectID) (*models.UserStats, error) {
	ctx := context.Background()

	// Count watched movies from watched_items collection
	watchedItemsCollection := s.db.Database.Collection("watched_items")
	moviesWatched, err := watchedItemsCollection.CountDocuments(ctx, bson.M{
		"user_id":   userID,
		"item_type": "movie",
	})
	if err != nil {
		return nil, err
	}

	// Count watched series from watched_items collection
	seriesWatched, err := watchedItemsCollection.CountDocuments(ctx, bson.M{
		"user_id": userID,
		"$or": []bson.M{
			{"item_type": "serie"},
			{"item_type": "tv"},
		},
	})
	if err != nil {
		return nil, err
	}

	// Count watchlist items
	watchlistCollection := s.db.Database.Collection("watchlist")
	watchlistSize, err := watchlistCollection.CountDocuments(ctx, bson.M{"user_id": userID})
	if err != nil {
		return nil, err
	}

	return &models.UserStats{
		MoviesWatched: int(moviesWatched),
		SeriesWatched: int(seriesWatched),
		WatchlistSize: int(watchlistSize),
	}, nil
}
