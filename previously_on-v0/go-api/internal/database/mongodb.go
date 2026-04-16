package database

import (
	"context"
	"fmt"
	"log"
	"time"

	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type MongoDB struct {
	Client   *mongo.Client
	Database *mongo.Database
}

// init mongodb
func NewMongoDB(uri, dbName string) (*MongoDB, error) {
	clientOptions := options.Client().ApplyURI(uri)
	deadline := time.Now().Add(45 * time.Second)
	var lastErr error

	for attempt := 1; ; attempt++ {
		ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		client, err := mongo.Connect(ctx, clientOptions)
		if err == nil {
			err = client.Ping(ctx, nil)
		}
		cancel()

		if err == nil {
			log.Println("Connected to MongoDB!")
			return &MongoDB{
				Client:   client,
				Database: client.Database(dbName),
			}, nil
		}

		// Ensure no leaked client on failed attempt.
		if client != nil {
			discCtx, discCancel := context.WithTimeout(context.Background(), 5*time.Second)
			_ = client.Disconnect(discCtx)
			discCancel()
		}

		lastErr = err
		if time.Now().After(deadline) {
			break
		}

		log.Printf("MongoDB not ready (attempt %d): %v. Retrying...", attempt, err)
		time.Sleep(2 * time.Second)
	}

	return nil, fmt.Errorf("failed to connect to MongoDB after retries: %w", lastErr)
}

// close mongodb
func (m *MongoDB) Close() error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	return m.Client.Disconnect(ctx)
}

// renvoie collection
func (m *MongoDB) GetCollection(name string) *mongo.Collection {
	return m.Database.Collection(name)
}
