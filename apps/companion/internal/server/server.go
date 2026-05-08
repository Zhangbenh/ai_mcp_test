package server

import (
	"encoding/json"
	"net/http"
)

type response map[string]any

func New() http.Handler {
	runtime := newLocalRuntime(localRuntimeOptions{})
	return newHandler(runtime)
}

func newHandler(runtime *localRuntime) http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("/healthz", func(writer http.ResponseWriter, request *http.Request) {
		writeJSON(writer, http.StatusOK, response{
			"status":  "ok",
			"service": "companion",
		})
	})

	mux.HandleFunc("/local/health", func(writer http.ResponseWriter, request *http.Request) {
		if request.Method != http.MethodGet {
			writeMethodNotAllowed(writer, http.MethodGet)
			return
		}

		writeJSON(writer, http.StatusOK, runtime.healthSnapshot())
	})

	mux.HandleFunc("/local/devices", func(writer http.ResponseWriter, request *http.Request) {
		if request.Method != http.MethodGet {
			writeMethodNotAllowed(writer, http.MethodGet)
			return
		}

		writeJSON(writer, http.StatusOK, runtime.deviceSnapshot())
	})

	mux.HandleFunc("/local/pairing/session", func(writer http.ResponseWriter, request *http.Request) {
		if request.Method != http.MethodPost {
			writeMethodNotAllowed(writer, http.MethodPost)
			return
		}

		var input pairingSessionInput
		if err := json.NewDecoder(request.Body).Decode(&input); err != nil {
			writeJSON(writer, http.StatusBadRequest, response{
				"code":    "INVALID_JSON_BODY",
				"message": "request body must be valid JSON",
			})
			return
		}

		writeJSON(writer, http.StatusCreated, runtime.createPairingSession(input))
	})

	mux.HandleFunc("/local/pairing/session/confirm", func(writer http.ResponseWriter, request *http.Request) {
		if request.Method != http.MethodPost {
			writeMethodNotAllowed(writer, http.MethodPost)
			return
		}

		var input pairingConfirmInput
		if err := json.NewDecoder(request.Body).Decode(&input); err != nil {
			writeJSON(writer, http.StatusBadRequest, response{
				"code":    "INVALID_JSON_BODY",
				"message": "request body must be valid JSON",
			})
			return
		}

		statusCode, payload := runtime.confirmPairingSession(input)
		writeJSON(writer, statusCode, payload)
	})

	return withCORS(mux)
}

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		writer.Header().Set("Access-Control-Allow-Origin", "*")
		writer.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		writer.Header().Set("Access-Control-Allow-Headers", "Content-Type")

		if request.Method == http.MethodOptions {
			writer.WriteHeader(http.StatusNoContent)
			return
		}

		next.ServeHTTP(writer, request)
	})
}

func cloneResponse(input response) response {
	output := make(response, len(input))
	for key, value := range input {
		output[key] = value
	}
	return output
}

func writeMethodNotAllowed(writer http.ResponseWriter, allowedMethod string) {
	writer.Header().Set("Allow", allowedMethod)
	writeJSON(writer, http.StatusMethodNotAllowed, response{
		"code":    "METHOD_NOT_ALLOWED",
		"message": "unsupported method for local api route",
	})
}

func writeJSON(writer http.ResponseWriter, statusCode int, payload any) {
	writer.Header().Set("Content-Type", "application/json")
	writer.WriteHeader(statusCode)
	_ = json.NewEncoder(writer).Encode(payload)
}
