package server

import (
	"time"

	"github.com/gorilla/websocket"
)

type webSocketCloudDialer struct {
	dialer *websocket.Dialer
}

type webSocketCloudSocket struct {
	conn *websocket.Conn
}

func newWebSocketCloudDialer() cloudDialer {
	return &webSocketCloudDialer{
		dialer: websocket.DefaultDialer,
	}
}

func (dialer *webSocketCloudDialer) dial(url string) (cloudSocket, error) {
	conn, _, err := dialer.dialer.Dial(url, nil)
	if err != nil {
		return nil, err
	}

	return &webSocketCloudSocket{conn: conn}, nil
}

func (socket *webSocketCloudSocket) writeJSON(payload map[string]any) error {
	_ = socket.conn.SetWriteDeadline(time.Now().Add(5 * time.Second))
	return socket.conn.WriteJSON(payload)
}

func (socket *webSocketCloudSocket) close() error {
	return socket.conn.Close()
}
