package main

import (
	"log"
	"net/http"
	"os"

	"github.com/mcu-ai-platform/companion/internal/server"
)

func main() {
	port := os.Getenv("COMPANION_PORT")
	if port == "" {
		port = "4400"
	}

	handler := server.New()
	addr := ":" + port

	log.Printf("Companion placeholder listening on http://localhost%s", addr)
	if err := http.ListenAndServe(addr, handler); err != nil {
		log.Fatalf("companion server stopped: %v", err)
	}
}
