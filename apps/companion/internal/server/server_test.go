package server

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"
)

func TestLocalHealthIncludesPairingAndCloudState(t *testing.T) {
	runtime := newLocalRuntime(localRuntimeOptions{
		serialPortScanner: func() ([]string, error) {
			return []string{"/dev/cu.usbmodem1101"}, nil
		},
	})
	t.Cleanup(runtime.stop)

	response := performRequestWithRuntime(t, runtime, http.MethodGet, "/local/health", "")

	if response.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d", response.Code)
	}

	var payload map[string]any
	decodeBody(t, response, &payload)

	pairing, ok := payload["pairing"].(map[string]any)
	if !ok {
		t.Fatalf("expected pairing object in health payload, got %#v", payload["pairing"])
	}

	if pairing["status"] != "unpaired" {
		t.Fatalf("expected pairing.status to be unpaired, got %#v", pairing["status"])
	}

	cloud, ok := payload["cloud"].(map[string]any)
	if !ok {
		t.Fatalf("expected cloud object in health payload, got %#v", payload["cloud"])
	}

	if cloud["status"] != "disconnected" {
		t.Fatalf("expected cloud.status to be disconnected, got %#v", cloud["status"])
	}

	if _, ok := cloud["heartbeatAt"].(string); !ok {
		t.Fatalf("expected cloud.heartbeatAt string, got %#v", cloud["heartbeatAt"])
	}
	if _, ok := payload["runtimeReady"].(bool); !ok {
		t.Fatalf("expected runtimeReady bool, got %#v", payload["runtimeReady"])
	}
}

func TestCreatePairingSessionReturnsSessionPayload(t *testing.T) {
	runtime := newLocalRuntime(localRuntimeOptions{
		serialPortScanner: func() ([]string, error) {
			return []string{"/dev/cu.usbmodem1101"}, nil
		},
	})
	t.Cleanup(runtime.stop)

	response := performRequestWithRuntime(
		t,
		runtime,
		http.MethodPost,
		"/local/pairing/session",
		`{"requestedBy":"web","deviceLabel":"MacBook Air"}`,
	)

	if response.Code != http.StatusCreated {
		t.Fatalf("expected status 201, got %d", response.Code)
	}
	if response.Header().Get("Access-Control-Allow-Origin") != "*" {
		t.Fatalf("expected Access-Control-Allow-Origin *, got %q", response.Header().Get("Access-Control-Allow-Origin"))
	}

	var payload map[string]any
	decodeBody(t, response, &payload)

	if payload["status"] != "pending_confirmation" {
		t.Fatalf("expected status pending_confirmation, got %#v", payload["status"])
	}
	if _, ok := payload["sessionId"].(string); !ok {
		t.Fatalf("expected sessionId string, got %#v", payload["sessionId"])
	}
	if _, ok := payload["sessionToken"].(string); !ok {
		t.Fatalf("expected sessionToken string, got %#v", payload["sessionToken"])
	}
	if _, ok := payload["expiresAt"].(string); !ok {
		t.Fatalf("expected expiresAt string, got %#v", payload["expiresAt"])
	}
	if _, ok := payload["pairingCode"].(string); !ok {
		t.Fatalf("expected pairingCode string, got %#v", payload["pairingCode"])
	}
	if payload["requestedBy"] != "web" {
		t.Fatalf("expected requestedBy web, got %#v", payload["requestedBy"])
	}

	healthResponse := performRequestWithRuntime(t, runtime, http.MethodGet, "/local/health", "")
	var healthPayload map[string]any
	decodeBody(t, healthResponse, &healthPayload)

	pairing, ok := healthPayload["pairing"].(map[string]any)
	if !ok {
		t.Fatalf("expected pairing object in health payload, got %#v", healthPayload["pairing"])
	}
	if pairing["status"] != "pending_confirmation" {
		t.Fatalf("expected pairing.status pending_confirmation, got %#v", pairing["status"])
	}
}

func TestPairingSessionSupportsCorsPreflight(t *testing.T) {
	runtime := newLocalRuntime(localRuntimeOptions{})
	t.Cleanup(runtime.stop)

	request := httptest.NewRequest(http.MethodOptions, "/local/pairing/session", nil)
	request.Header.Set("Origin", "http://localhost:3000")
	request.Header.Set("Access-Control-Request-Method", http.MethodPost)
	request.Header.Set("Access-Control-Request-Headers", "content-type")

	response := httptest.NewRecorder()
	newHandler(runtime).ServeHTTP(response, request)

	if response.Code != http.StatusNoContent {
		t.Fatalf("expected status 204, got %d", response.Code)
	}
	if response.Header().Get("Access-Control-Allow-Origin") != "*" {
		t.Fatalf("expected Access-Control-Allow-Origin *, got %q", response.Header().Get("Access-Control-Allow-Origin"))
	}
	if response.Header().Get("Access-Control-Allow-Methods") != "GET, POST, OPTIONS" {
		t.Fatalf("expected allow methods header, got %q", response.Header().Get("Access-Control-Allow-Methods"))
	}
	if response.Header().Get("Access-Control-Allow-Headers") != "Content-Type" {
		t.Fatalf("expected allow headers header, got %q", response.Header().Get("Access-Control-Allow-Headers"))
	}
}

func TestConfirmPairingSessionMarksRuntimeAsPairedAndRejectsReuse(t *testing.T) {
	runtime := newLocalRuntime(localRuntimeOptions{
		serialPortScanner: func() ([]string, error) {
			return []string{"/dev/cu.usbmodem1101"}, nil
		},
	})
	t.Cleanup(runtime.stop)

	createResponse := performRequestWithRuntime(
		t,
		runtime,
		http.MethodPost,
		"/local/pairing/session",
		`{"requestedBy":"web","deviceLabel":"MacBook Air"}`,
	)

	if createResponse.Code != http.StatusCreated {
		t.Fatalf("expected create status 201, got %d", createResponse.Code)
	}

	var createdPayload map[string]any
	decodeBody(t, createResponse, &createdPayload)

	confirmBody := fmt.Sprintf(
		`{"sessionId":"%s","sessionToken":"%s"}`,
		createdPayload["sessionId"],
		createdPayload["sessionToken"],
	)

	confirmResponse := performRequestWithRuntime(
		t,
		runtime,
		http.MethodPost,
		"/local/pairing/session/confirm",
		confirmBody,
	)

	if confirmResponse.Code != http.StatusOK {
		t.Fatalf("expected confirm status 200, got %d", confirmResponse.Code)
	}

	var confirmedPayload map[string]any
	decodeBody(t, confirmResponse, &confirmedPayload)

	if confirmedPayload["status"] != "paired" {
		t.Fatalf("expected confirmed status paired, got %#v", confirmedPayload["status"])
	}

	healthResponse := performRequestWithRuntime(t, runtime, http.MethodGet, "/local/health", "")
	var healthPayload map[string]any
	decodeBody(t, healthResponse, &healthPayload)

	pairing, ok := healthPayload["pairing"].(map[string]any)
	if !ok {
		t.Fatalf("expected pairing object in health payload, got %#v", healthPayload["pairing"])
	}
	if pairing["status"] != "paired" {
		t.Fatalf("expected pairing.status paired, got %#v", pairing["status"])
	}

	reusedResponse := performRequestWithRuntime(
		t,
		runtime,
		http.MethodPost,
		"/local/pairing/session/confirm",
		confirmBody,
	)

	if reusedResponse.Code != http.StatusConflict {
		t.Fatalf("expected reused confirmation status 409, got %d", reusedResponse.Code)
	}
}

func TestLocalDevicesScansArduinoSerialPorts(t *testing.T) {
	runtime := newLocalRuntime(localRuntimeOptions{
		serialPortScanner: func() ([]string, error) {
			return []string{
				"/dev/cu.Bluetooth-Incoming-Port",
				"/dev/cu.usbmodem1101",
				"/dev/cu.debug-console",
			}, nil
		},
	})
	t.Cleanup(runtime.stop)

	response := performRequestWithRuntime(t, runtime, http.MethodGet, "/local/devices", "")

	if response.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d", response.Code)
	}

	var payload map[string]any
	decodeBody(t, response, &payload)

	if payload["scanStatus"] != "ready" {
		t.Fatalf("expected scanStatus ready, got %#v", payload["scanStatus"])
	}

	devices, ok := payload["devices"].([]any)
	if !ok {
		t.Fatalf("expected devices array, got %#v", payload["devices"])
	}
	if len(devices) != 1 {
		t.Fatalf("expected exactly one scanned device, got %d", len(devices))
	}

	firstDevice, ok := devices[0].(map[string]any)
	if !ok {
		t.Fatalf("expected device object, got %#v", devices[0])
	}
	if firstDevice["connectionState"] != "connected" {
		t.Fatalf("expected device.connectionState connected, got %#v", firstDevice["connectionState"])
	}
	if firstDevice["portPath"] != "/dev/cu.usbmodem1101" {
		t.Fatalf("expected device.portPath /dev/cu.usbmodem1101, got %#v", firstDevice["portPath"])
	}
	if firstDevice["platform"] != "arduino" {
		t.Fatalf("expected device.platform arduino, got %#v", firstDevice["platform"])
	}
	if firstDevice["label"] != "Arduino USB CDC device" {
		t.Fatalf("expected device.label Arduino USB CDC device, got %#v", firstDevice["label"])
	}

	issues, ok := payload["issues"].([]any)
	if !ok {
		t.Fatalf("expected issues array, got %#v", payload["issues"])
	}
	if len(issues) != 0 {
		t.Fatalf("expected no issues for detected Arduino device, got %#v", issues)
	}

	summary := runtime.deviceSnapshotSummary()
	if summary.connectedDeviceCount != 1 {
		t.Fatalf("expected connectedDeviceCount 1, got %d", summary.connectedDeviceCount)
	}
}

func TestCloudWSClientPublishesHeartbeatAndUpdatesHealth(t *testing.T) {
	socket := &fakeCloudSocket{}
	runtime := newLocalRuntime(localRuntimeOptions{
		serialPortScanner: func() ([]string, error) {
			return []string{"/dev/cu.usbmodem1101"}, nil
		},
		cloudGatewayURL:   "ws://cloud.example/companion",
		cloudDialer:       &fakeCloudDialer{socket: socket},
		heartbeatInterval: 5 * time.Millisecond,
		reconnectInterval: 5 * time.Millisecond,
	})
	t.Cleanup(runtime.stop)

	eventually(t, 250*time.Millisecond, func() bool {
		cloud, ok := runtime.healthSnapshot()["cloud"].(response)
		if !ok {
			return false
		}

		return cloud["status"] == "connected"
	})

	eventually(t, 250*time.Millisecond, func() bool {
		return socket.writeCount() >= 1
	})

	message := socket.lastMessage()
	if message["type"] != "companion.heartbeat" {
		t.Fatalf("expected heartbeat message type, got %#v", message["type"])
	}
	if message["status"] != "online" {
		t.Fatalf("expected heartbeat status online, got %#v", message["status"])
	}
	if message["deviceCount"] != 1 {
		t.Fatalf("expected deviceCount 1, got %#v", message["deviceCount"])
	}

	cloud := runtime.healthSnapshot()["cloud"].(response)
	if cloud["heartbeatAt"] == "" {
		t.Fatal("expected cloud heartbeatAt to be populated")
	}
	if cloud["lastError"] != "" {
		t.Fatalf("expected cloud.lastError empty, got %#v", cloud["lastError"])
	}
}

func TestCloudWSClientExposesDialFailure(t *testing.T) {
	runtime := newLocalRuntime(localRuntimeOptions{
		serialPortScanner: func() ([]string, error) {
			return []string{"/dev/cu.usbmodem1101"}, nil
		},
		cloudGatewayURL:   "ws://cloud.example/companion",
		cloudDialer:       &fakeCloudDialer{err: errors.New("dial failed")},
		heartbeatInterval: 5 * time.Millisecond,
		reconnectInterval: 5 * time.Millisecond,
	})
	t.Cleanup(runtime.stop)

	eventually(t, 250*time.Millisecond, func() bool {
		cloud := runtime.healthSnapshot()["cloud"].(response)
		return cloud["status"] == "degraded"
	})

	cloud := runtime.healthSnapshot()["cloud"].(response)
	if cloud["lastError"] != "dial failed" {
		t.Fatalf("expected cloud.lastError dial failed, got %#v", cloud["lastError"])
	}
}

func performRequest(t *testing.T, method string, path string, body string) *httptest.ResponseRecorder {
	t.Helper()

	runtime := newLocalRuntime(localRuntimeOptions{})
	t.Cleanup(runtime.stop)
	return performRequestWithRuntime(t, runtime, method, path, body)
}

func performRequestWithRuntime(t *testing.T, runtime *localRuntime, method string, path string, body string) *httptest.ResponseRecorder {
	t.Helper()

	request := httptest.NewRequest(method, path, strings.NewReader(body))
	request.Header.Set("Origin", "http://localhost:3000")
	if body != "" {
		request.Header.Set("Content-Type", "application/json")
	}

	response := httptest.NewRecorder()
	newHandler(runtime).ServeHTTP(response, request)
	return response
}

func decodeBody(t *testing.T, response *httptest.ResponseRecorder, target any) {
	t.Helper()

	if err := json.Unmarshal(response.Body.Bytes(), target); err != nil {
		t.Fatalf("failed to decode json body: %v", err)
	}
}

func eventually(t *testing.T, timeout time.Duration, condition func() bool) {
	t.Helper()

	deadline := time.Now().Add(timeout)
	for time.Now().Before(deadline) {
		if condition() {
			return
		}

		time.Sleep(5 * time.Millisecond)
	}

	t.Fatal("condition was not satisfied before timeout")
}

type fakeCloudDialer struct {
	socket *fakeCloudSocket
	err    error
}

func (dialer *fakeCloudDialer) dial(url string) (cloudSocket, error) {
	if dialer.err != nil {
		return nil, dialer.err
	}

	return dialer.socket, nil
}

type fakeCloudSocket struct {
	mu       sync.Mutex
	messages []map[string]any
}

func (socket *fakeCloudSocket) writeJSON(payload map[string]any) error {
	socket.mu.Lock()
	defer socket.mu.Unlock()

	clone := make(map[string]any, len(payload))
	for key, value := range payload {
		clone[key] = value
	}

	socket.messages = append(socket.messages, clone)
	return nil
}

func (socket *fakeCloudSocket) close() error {
	return nil
}

func (socket *fakeCloudSocket) writeCount() int {
	socket.mu.Lock()
	defer socket.mu.Unlock()

	return len(socket.messages)
}

func (socket *fakeCloudSocket) lastMessage() map[string]any {
	socket.mu.Lock()
	defer socket.mu.Unlock()

	if len(socket.messages) == 0 {
		return map[string]any{}
	}

	return socket.messages[len(socket.messages)-1]
}
