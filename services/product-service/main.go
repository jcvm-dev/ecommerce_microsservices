package main

import (
	"database/sql"
	"fmt"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"
)

type Product struct {
	ID          string  `json:"id"`
	Name        string  `json:"name"`
	Description string  `json:"description"`
	Price       float64 `json:"price"`
	Stock       int     `json:"stock"`
}

var db *sql.DB

func connectDB() {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://user:password@postgres:5432/ecommerce_db?sslmode=disable"
	}

	var err error
	for i := 1; i <= 10; i++ {
		db, err = sql.Open("postgres", dbURL)
		if err == nil {
			if pingErr := db.Ping(); pingErr == nil {
				log.Println("✅ Database connection successful")
				return
			} else {
				err = pingErr
			}
		}
		log.Printf("⏳ DB not ready (attempt %d/10): %v\n", i, err)
		time.Sleep(3 * time.Second)
	}
	log.Fatal("Could not connect to database after multiple retries")
}

func ensureTablesAndSeed() {
	_, err := db.Exec(`
		CREATE TABLE IF NOT EXISTS products (
			id          VARCHAR(10)   PRIMARY KEY,
			name        VARCHAR(255)  NOT NULL,
			description TEXT,
			price       DECIMAL(10,2) NOT NULL,
			stock       INTEGER       NOT NULL DEFAULT 0
		)
	`)
	if err != nil {
		log.Fatalf("Failed to create products table: %v", err)
	}

	var count int
	db.QueryRow("SELECT COUNT(*) FROM products").Scan(&count)
	if count == 0 {
		mock := []Product{
			{"P001", "Laptop Gamer", "Laptop de alta performance para jogos.", 5500.00, 10},
			{"P002", "Mouse Sem Fio", "Mouse ergonômico e sem fio.", 150.00, 50},
			{"P003", "Teclado Mecânico", "Teclado com switches mecânicos.", 400.00, 25},
			{"P004", "Monitor 4K", "Monitor 27 polegadas resolução 4K.", 2200.00, 15},
			{"P005", "Headset Gamer", "Headset com som surround 7.1.", 350.00, 30},
			{"P006", "Webcam HD", "Webcam 1080p com microfone embutido.", 280.00, 20},
		}
		for _, p := range mock {
			db.Exec(
				`INSERT INTO products (id, name, description, price, stock) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
				p.ID, p.Name, p.Description, p.Price, p.Stock,
			)
		}
		log.Println("✅ Mock products seeded")
	}
}

func getProducts(c *gin.Context) {
	rows, err := db.Query("SELECT id, name, description, price, stock FROM products ORDER BY id")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar produtos"})
		return
	}
	defer rows.Close()

	products := []Product{}
	for rows.Next() {
		var p Product
		if err := rows.Scan(&p.ID, &p.Name, &p.Description, &p.Price, &p.Stock); err != nil {
			continue
		}
		products = append(products, p)
	}
	c.JSON(http.StatusOK, products)
}

func getProductByID(c *gin.Context) {
	id := c.Param("id")
	var p Product
	err := db.QueryRow(
		"SELECT id, name, description, price, stock FROM products WHERE id = $1", id,
	).Scan(&p.ID, &p.Name, &p.Description, &p.Price, &p.Stock)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"message": "Produto não encontrado"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Erro: %v", err)})
		return
	}
	c.JSON(http.StatusOK, p)
}

func main() {
	connectDB()
	ensureTablesAndSeed()

	router := gin.Default()

	router.GET("/health", func(c *gin.Context) {
		if err := db.Ping(); err != nil {
			c.JSON(http.StatusServiceUnavailable, gin.H{"status": "unhealthy", "service": "product-service", "database": "unavailable"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"status": "healthy", "service": "product-service", "database": "connected"})
	})

	router.GET("/products", getProducts)
	router.GET("/products/:id", getProductByID)
	router.POST("/products/:id/reserve", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"message": "Estoque reservado com sucesso (simulado)"})
	})

	router.Run(":8080")
}
