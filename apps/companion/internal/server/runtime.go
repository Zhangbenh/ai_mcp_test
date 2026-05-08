package server

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
)

type localRuntime struct {
	mu                sync.Mutex
	serialPortScanner func() ([]string, error)
	now               func() time.Time
	heartbeatInterval time.Duration
	reconnectInterval time.Duration
	cloudGatewayURL   string
	cloudDialer       cloudDialer
	devices           []response
	issues            []response
	deviceSummary     deviceSnapshotSummary
	pairing           response
	activePairing     *pairingSessionRecord
	cloud             response
	stopOnce          sync.Once
	stopCloudClient   context.CancelFunc
	cloudWaitGroup    sync.WaitGroup
}

type localRuntimeOptions struct {
	serialPortScanner func() ([]string, error)
	cloudGatewayURL   string
	cloudDialer       cloudDialer
	heartbeatInterval time.Duration
	reconnectInterval time.Duration
	now               func() time.Time
}

type deviceSnapshotSummary struct {
	connectedDeviceCount int
	issueCount           int
	scannedAt            string
}

type pairingSessionInput struct {
	RequestedBy string `json:"requestedBy"`
	DeviceLabel string `json:"deviceLabel"`
}

type pairingConfirmInput struct {
	SessionID    string `json:"sessionId"`
	SessionToken string `json:"sessionToken"`
}

type pairingSessionRecord struct {
	sessionID    string
	sessionToken string
	requestedBy  string
	deviceLabel  string
	expiresAt    time.Time
}

type cloudDialer interface {
	dial(url string) (cloudSocket, error)
}

type cloudSocket interface {
	writeJSON(payload map[string]any) error
	close() error
}

func newLocalRuntime(options localRuntimeOptions) *localRuntime {
	serialPortScanner := options.serialPortScanner
	if serialPortScanner == nil {
		serialPortScanner = scanSerialPorts
	}

	now := options.now
	if now == nil {
		now = time.Now
	}

	cloudGatewayURL := options.cloudGatewayURL
	if cloudGatewayURL == "" {
		cloudGatewayURL = os.Getenv("COMPANION_CLOUD_WS_URL")
	}

	heartbeatInterval := options.heartbeatInterval
	if heartbeatInterval <= 0 {
		heartbeatInterval = 15 * time.Second
	}

	reconnectInterval := options.reconnectInterval
	if reconnectInterval <= 0 {
		reconnectInterval = 5 * time.Second
	}

	cloudDialer := options.cloudDialer
	if cloudDialer == nil && cloudGatewayURL != "" {
		cloudDialer = newWebSocketCloudDialer()
	}

	runtime := &localRuntime{
		serialPortScanner: serialPortScanner,
		now:               now,
		heartbeatInterval: heartbeatInterval,
		reconnectInterval: reconnectInterval,
		cloudGatewayURL:   cloudGatewayURL,
		cloudDialer:       cloudDialer,
		pairing: response{
			"status":          "unpaired",
			"activeSessionId": nil,
			"expiresAt":       nil,
			"confirmedAt":     nil,
		},
		cloud: response{
			"status":          "disconnected",
			"gatewayUrl":      cloudGatewayURL,
			"configured":      cloudGatewayURL != "",
			"heartbeatAt":     "",
			"lastConnectedAt": nil,
			"lastError":       "",
		},
	}

	runtime.refreshDeviceSnapshot()
	if cloudGatewayURL != "" && cloudDialer != nil {
		runtime.startCloudClient()
	}

	return runtime
}

func (runtime *localRuntime) stop() {
	runtime.stopOnce.Do(func() {
		if runtime.stopCloudClient != nil {
			runtime.stopCloudClient()
		}
		runtime.cloudWaitGroup.Wait()
	})
}

func (runtime *localRuntime) healthSnapshot() response {
	runtime.refreshDeviceSnapshot()

	runtime.mu.Lock()
	defer runtime.mu.Unlock()

	return response{
		"service":      "companion-local-api",
		"status":       "ok",
		"version":      "0.1.0",
		"checkedAt":    runtime.timestamp(),
		"runtimeReady": runtime.deviceSummary.issueCount == 0 || runtime.deviceSummary.connectedDeviceCount > 0,
		"pairing":      cloneResponse(runtime.pairing),
		"cloud":        cloneResponse(runtime.cloud),
		"supportedRoutes": []string{
			"/local/health",
			"/local/devices",
			"/local/pairing/session",
			"/local/pairing/session/confirm",
		},
	}
}

func (runtime *localRuntime) deviceSnapshot() response {
	runtime.refreshDeviceSnapshot()

	runtime.mu.Lock()
	defer runtime.mu.Unlock()

	devices := make([]response, 0, len(runtime.devices))
	for _, device := range runtime.devices {
		devices = append(devices, cloneResponse(device))
	}

	issues := make([]response, 0, len(runtime.issues))
	for _, issue := range runtime.issues {
		issues = append(issues, cloneResponse(issue))
	}

	return response{
		"scanStatus": "ready",
		"scannedAt":  runtime.deviceSummary.scannedAt,
		"devices":    devices,
		"issues":     issues,
	}
}

func (runtime *localRuntime) deviceSnapshotSummary() deviceSnapshotSummary {
	runtime.refreshDeviceSnapshot()

	runtime.mu.Lock()
	defer runtime.mu.Unlock()

	return runtime.deviceSummary
}

func (runtime *localRuntime) createPairingSession(input pairingSessionInput) response {
	runtime.mu.Lock()
	defer runtime.mu.Unlock()

	now := runtime.currentTime()
	sessionID := fmt.Sprintf("pair-%d", now.UnixNano())
	expiresAt := now.Add(10 * time.Minute).Format(time.RFC3339)
	sessionToken := fmt.Sprintf("token-%d", now.UnixNano())
	pairingCode := fmt.Sprintf("CP-%06d", now.UnixNano()%1000000)
	requestedBy := strings.TrimSpace(input.RequestedBy)
	if requestedBy == "" {
		requestedBy = "web"
	}
	deviceLabel := strings.TrimSpace(input.DeviceLabel)
	if deviceLabel == "" {
		deviceLabel = "MCU AI Platform Web"
	}

	runtime.activePairing = &pairingSessionRecord{
		sessionID:    sessionID,
		sessionToken: sessionToken,
		requestedBy:  requestedBy,
		deviceLabel:  deviceLabel,
		expiresAt:    now.Add(10 * time.Minute),
	}

	runtime.pairing = response{
		"status":          "pending_confirmation",
		"activeSessionId": sessionID,
		"expiresAt":       expiresAt,
		"confirmedAt":     nil,
	}

	return response{
		"sessionId":    sessionID,
		"sessionToken": sessionToken,
		"status":       "pending_confirmation",
		"requestedBy":  requestedBy,
		"deviceLabel":  deviceLabel,
		"pairingCode":  pairingCode,
		"expiresAt":    expiresAt,
	}
}

func (runtime *localRuntime) confirmPairingSession(input pairingConfirmInput) (int, response) {
	runtime.mu.Lock()
	defer runtime.mu.Unlock()

	sessionID := strings.TrimSpace(input.SessionID)
	sessionToken := strings.TrimSpace(input.SessionToken)
	if sessionID == "" || sessionToken == "" {
		return 400, response{
			"code":    "INVALID_PAIRING_CONFIRMATION",
			"message": "sessionId and sessionToken are required",
		}
	}

	if runtime.activePairing == nil {
		if runtime.pairing["status"] == "paired" {
			return 409, response{
				"code":    "PAIRING_ALREADY_CONFIRMED",
				"message": "pairing session already confirmed",
			}
		}

		return 404, response{
			"code":    "PAIRING_SESSION_NOT_FOUND",
			"message": "no pending pairing session found",
		}
	}

	if runtime.currentTime().After(runtime.activePairing.expiresAt) {
		runtime.activePairing = nil
		runtime.pairing = response{
			"status":          "unpaired",
			"activeSessionId": nil,
			"expiresAt":       nil,
			"confirmedAt":     nil,
		}

		return 410, response{
			"code":    "PAIRING_SESSION_EXPIRED",
			"message": "pairing session expired",
		}
	}

	if runtime.activePairing.sessionID != sessionID {
		return 404, response{
			"code":    "PAIRING_SESSION_NOT_FOUND",
			"message": "no pending pairing session found",
		}
	}

	if runtime.activePairing.sessionToken != sessionToken {
		return 401, response{
			"code":    "PAIRING_SESSION_TOKEN_INVALID",
			"message": "pairing confirmation token is invalid",
		}
	}

	confirmedAt := runtime.currentTime().Format(time.RFC3339)
	confirmedSession := runtime.activePairing
	confirmedSessionID := confirmedSession.sessionID
	confirmedRequestedBy := confirmedSession.requestedBy
	confirmedDeviceLabel := confirmedSession.deviceLabel

	runtime.activePairing = nil
	runtime.pairing = response{
		"status":          "paired",
		"activeSessionId": nil,
		"expiresAt":       nil,
		"confirmedAt":     confirmedAt,
	}

	return 200, response{
		"sessionId":   confirmedSessionID,
		"status":      "paired",
		"confirmedAt": confirmedAt,
		"requestedBy": confirmedRequestedBy,
		"deviceLabel": confirmedDeviceLabel,
	}
}

func (runtime *localRuntime) startCloudClient() {
	ctx, cancel := context.WithCancel(context.Background())
	runtime.stopCloudClient = cancel
	runtime.cloudWaitGroup.Add(1)

	go func() {
		defer runtime.cloudWaitGroup.Done()
		runtime.runCloudClient(ctx)
	}()
}

func (runtime *localRuntime) runCloudClient(ctx context.Context) {
	for {
		if ctx.Err() != nil {
			return
		}

		runtime.setCloudState("connecting", "")
		socket, err := runtime.cloudDialer.dial(runtime.cloudGatewayURL)
		if err != nil {
			runtime.setCloudState("degraded", err.Error())
			if !waitForDuration(ctx, runtime.reconnectInterval) {
				return
			}
			continue
		}

		runtime.markCloudConnected()
		err = runtime.publishHeartbeats(ctx, socket)
		_ = socket.close()
		if ctx.Err() != nil {
			return
		}
		if err != nil {
			runtime.setCloudState("degraded", err.Error())
		}
		if !waitForDuration(ctx, runtime.reconnectInterval) {
			return
		}
	}
}

func (runtime *localRuntime) publishHeartbeats(ctx context.Context, socket cloudSocket) error {
	if err := runtime.sendHeartbeat(socket); err != nil {
		return err
	}

	ticker := time.NewTicker(runtime.heartbeatInterval)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return nil
		case <-ticker.C:
			if err := runtime.sendHeartbeat(socket); err != nil {
				return err
			}
		}
	}
}

func (runtime *localRuntime) sendHeartbeat(socket cloudSocket) error {
	summary := runtime.deviceSnapshotSummary()
	timestamp := runtime.timestamp()

	payload := map[string]any{
		"type":          "companion.heartbeat",
		"status":        "online",
		"timestamp":     timestamp,
		"deviceCount":   summary.connectedDeviceCount,
		"pairingStatus": runtime.currentPairingStatus(),
	}

	if err := socket.writeJSON(payload); err != nil {
		return err
	}

	runtime.mu.Lock()
	defer runtime.mu.Unlock()

	runtime.cloud["heartbeatAt"] = timestamp
	runtime.cloud["lastError"] = ""
	return nil
}

func (runtime *localRuntime) refreshDeviceSnapshot() {
	ports, err := runtime.serialPortScanner()
	scannedAt := runtime.timestamp()
	devices, issues := classifyDetectedPorts(ports, err, scannedAt)
	summary := deviceSnapshotSummary{
		connectedDeviceCount: len(devices),
		issueCount:           len(issues),
		scannedAt:            scannedAt,
	}

	runtime.mu.Lock()
	defer runtime.mu.Unlock()

	runtime.devices = devices
	runtime.issues = issues
	runtime.deviceSummary = summary
}

func (runtime *localRuntime) currentPairingStatus() string {
	runtime.mu.Lock()
	defer runtime.mu.Unlock()

	status, _ := runtime.pairing["status"].(string)
	return status
}

func (runtime *localRuntime) markCloudConnected() {
	runtime.mu.Lock()
	defer runtime.mu.Unlock()

	timestamp := runtime.timestamp()
	runtime.cloud["status"] = "connected"
	runtime.cloud["configured"] = true
	runtime.cloud["lastConnectedAt"] = timestamp
	runtime.cloud["lastError"] = ""
}

func (runtime *localRuntime) setCloudState(status string, lastError string) {
	runtime.mu.Lock()
	defer runtime.mu.Unlock()

	runtime.cloud["status"] = status
	runtime.cloud["configured"] = runtime.cloudGatewayURL != ""
	runtime.cloud["lastError"] = lastError
	if status == "disconnected" {
		runtime.cloud["lastConnectedAt"] = nil
	}
}

func (runtime *localRuntime) currentTime() time.Time {
	return runtime.now().UTC()
}

func (runtime *localRuntime) timestamp() string {
	return runtime.currentTime().Format(time.RFC3339)
}

func waitForDuration(ctx context.Context, duration time.Duration) bool {
	timer := time.NewTimer(duration)
	defer timer.Stop()

	select {
	case <-ctx.Done():
		return false
	case <-timer.C:
		return true
	}
}

func scanSerialPorts() ([]string, error) {
	ports, err := filepath.Glob("/dev/cu.*")
	if err != nil {
		return nil, err
	}

	sort.Strings(ports)
	return ports, nil
}

func classifyDetectedPorts(paths []string, scanErr error, scannedAt string) ([]response, []response) {
	if scanErr != nil {
		return []response{}, []response{
			{
				"code":     "DEVICE_SCAN_FAILED",
				"severity": "error",
				"message":  scanErr.Error(),
			},
		}
	}

	devices := make([]response, 0)
	for _, path := range paths {
		if isIgnoredSerialPort(path) {
			continue
		}

		devices = append(devices, classifyPort(path, scannedAt))
	}

	if len(devices) == 0 {
		return devices, []response{
			{
				"code":     "NO_LOCAL_DEVICES",
				"severity": "warning",
				"message":  "当前未发现可用于本地执行的串口设备。",
			},
		}
	}

	return devices, []response{}
}

func isIgnoredSerialPort(path string) bool {
	lowerPath := strings.ToLower(path)
	return strings.Contains(lowerPath, "bluetooth") || strings.Contains(lowerPath, "debug-console")
}

func classifyPort(path string, scannedAt string) response {
	lowerPath := strings.ToLower(path)
	label := "USB serial device"
	platform := "unknown"
	transport := "usb-serial"

	switch {
	case strings.Contains(lowerPath, "usbmodem"):
		label = "Arduino USB CDC device"
		platform = "arduino"
	case strings.Contains(lowerPath, "usbserial") || strings.Contains(lowerPath, "wchusbserial") || strings.Contains(lowerPath, "ch340"):
		label = "Arduino USB serial device"
		platform = "arduino"
	case strings.Contains(lowerPath, "slab") || strings.Contains(lowerPath, "cp210"):
		label = "ESP32 USB serial device"
		platform = "esp32"
	case strings.Contains(lowerPath, "stlink"):
		label = "STM32 debug probe"
		platform = "stm32"
	case strings.Contains(lowerPath, "microbit"):
		label = "micro:bit serial device"
		platform = "microbit"
	}

	return response{
		"id":              fmt.Sprintf("device-%s", sanitizeIdentifier(filepath.Base(path))),
		"label":           label,
		"platform":        platform,
		"connectionState": "connected",
		"portPath":        path,
		"transport":       transport,
		"lastSeenAt":      scannedAt,
	}
}

func sanitizeIdentifier(value string) string {
	var builder strings.Builder
	for _, character := range strings.ToLower(value) {
		if (character >= 'a' && character <= 'z') || (character >= '0' && character <= '9') {
			builder.WriteRune(character)
			continue
		}

		builder.WriteRune('-')
	}

	return strings.Trim(builder.String(), "-")
}
