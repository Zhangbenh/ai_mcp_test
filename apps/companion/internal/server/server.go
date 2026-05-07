package server

import (
	"encoding/json"
	"net/http"
	"time"
)

type response map[string]any

func New() http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("/healthz", func(writer http.ResponseWriter, request *http.Request) {
		writeJSON(writer, http.StatusOK, response{
			"status":  "ok",
			"service": "companion",
		})
	})

	mux.HandleFunc("/local/health", func(writer http.ResponseWriter, request *http.Request) {
		writeJSON(writer, http.StatusOK, response{
			"service":         "companion-local-api",
			"status":          "ok",
			"version":         "0.1.0",
			"checkedAt":       time.Now().UTC().Format(time.RFC3339),
			"runtimeReady":    false,
			"supportedRoutes": []string{"/local/health", "/local/devices"},
		})
	})

	mux.HandleFunc("/local/devices", func(writer http.ResponseWriter, request *http.Request) {
		writeJSON(writer, http.StatusOK, response{
			"devices":    []response{},
			"scanStatus": "placeholder",
		})
	})

	return mux
}

func writeJSON(writer http.ResponseWriter, statusCode int, payload any) {
	writer.Header().Set("Content-Type", "application/json")
	writer.WriteHeader(statusCode)
	_ = json.NewEncoder(writer).Encode(payload)
}
