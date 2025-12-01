package main

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

type Product struct {
	ID          string  `json:"id"`
	Name        string  `json:"name"`
	Description string  `json:"description"`
	Price       float64 `json:"price"`
	Stock       int     `json:"stock"`
}

var products = []Product{
	{ID: "P001", Name: "Laptop Gamer", Description: "Laptop de alta performance para jogos.", Price: 5500.00, Stock: 10},
	{ID: "P002", Name: "Mouse Sem Fio", Description: "Mouse ergonômico e sem fio.", Price: 150.00, Stock: 50},
	{ID: "P003", Name: "Teclado Mecânico", Description: "Teclado com switches mecânicos.", Price: 400.00, Stock: 25},
}

func getProducts(c *gin.Context) {
	c.JSON(http.StatusOK, products)
}

func getProductByID(c *gin.Context) {
	id := c.Param("id")
	for _, p := range products {
		if p.ID == id {
			c.JSON(http.StatusOK, p)
			return
		}
	}
	c.JSON(http.StatusNotFound, gin.H{"message": "Produto não encontrado"})
}

func main() {
	router := gin.Default()

	router.GET("/products", getProducts)
	router.GET("/products/:id", getProductByID)

	router.POST("/products/:id/reserve", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"message": "Estoque reservado com sucesso (simulado)"})
	})

	router.Run(":8080")
}
