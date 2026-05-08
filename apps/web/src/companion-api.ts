export type CompanionPairingStatus =
  | "unpaired"
  | "pending_confirmation"
  | "paired";

export type CompanionCloudStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "degraded";

export type CompanionDeviceConnectionState = "pending_scan" | "connected";

export type CompanionHealthResponse = {
  service: string;
  status: string;
  version: string;
  checkedAt: string;
  runtimeReady: boolean;
  pairing: {
    status: CompanionPairingStatus;
    activeSessionId: string | null;
    expiresAt: string | null;
    confirmedAt: string | null;
  };
  cloud: {
    status: CompanionCloudStatus;
    gatewayUrl: string;
    configured: boolean;
    heartbeatAt: string;
    lastConnectedAt: string | null;
    lastError: string;
  };
  supportedRoutes: string[];
};

export type CompanionDeviceRecord = {
  id: string;
  label: string;
  platform: string;
  connectionState: CompanionDeviceConnectionState;
  portPath: string;
  transport: string;
  lastSeenAt: string;
};

export type CompanionIssueRecord = {
  code: string;
  severity: string;
  message: string;
};

export type CompanionDevicesResponse = {
  scanStatus: string;
  scannedAt: string;
  devices: CompanionDeviceRecord[];
  issues: CompanionIssueRecord[];
};

export type CreatePairingSessionInput = {
  requestedBy: string;
  deviceLabel: string;
};

export type CompanionPairingSessionResponse = {
  sessionId: string;
  sessionToken: string;
  status: CompanionPairingStatus;
  requestedBy: string;
  deviceLabel: string;
  pairingCode: string;
  expiresAt: string;
};

export type ConfirmPairingSessionInput = {
  sessionId: string;
  sessionToken: string;
};

export type CompanionPairingConfirmationResponse = {
  sessionId: string;
  status: CompanionPairingStatus;
  confirmedAt: string;
  requestedBy: string;
  deviceLabel: string;
};

const defaultCompanionApiBaseUrl = "http://localhost:4400";

export function getCompanionApiBaseUrl() {
  return (
    process.env.NEXT_PUBLIC_COMPANION_BASE_URL ?? defaultCompanionApiBaseUrl
  );
}

export async function fetchCompanionHealth(
  companionBaseUrl: string,
  fetchImpl: typeof fetch = fetch
) {
  const response = await fetchImpl(`${companionBaseUrl}/local/health`, {
    cache: "no-store",
    headers: {
      accept: "application/json"
    }
  });

  return parseResponse<CompanionHealthResponse>(
    response,
    "读取本地 Companion 健康状态失败"
  );
}

export async function fetchCompanionDevices(
  companionBaseUrl: string,
  fetchImpl: typeof fetch = fetch
) {
  const response = await fetchImpl(`${companionBaseUrl}/local/devices`, {
    cache: "no-store",
    headers: {
      accept: "application/json"
    }
  });

  return parseResponse<CompanionDevicesResponse>(
    response,
    "读取本地设备快照失败"
  );
}

export async function createPairingSession(
  companionBaseUrl: string,
  payload: CreatePairingSessionInput,
  fetchImpl: typeof fetch = fetch
) {
  const response = await fetchImpl(
    `${companionBaseUrl}/local/pairing/session`,
    {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json"
      },
      body: JSON.stringify(payload)
    }
  );

  return parseResponse<CompanionPairingSessionResponse>(
    response,
    "创建配对会话失败"
  );
}

export async function confirmPairingSession(
  companionBaseUrl: string,
  payload: ConfirmPairingSessionInput,
  fetchImpl: typeof fetch = fetch
) {
  const response = await fetchImpl(
    `${companionBaseUrl}/local/pairing/session/confirm`,
    {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json"
      },
      body: JSON.stringify(payload)
    }
  );

  return parseResponse<CompanionPairingConfirmationResponse>(
    response,
    "确认配对会话失败"
  );
}

export function formatPairingStatusLabel(status: CompanionPairingStatus) {
  const labels: Record<CompanionPairingStatus, string> = {
    unpaired: "未配对",
    pending_confirmation: "等待确认",
    paired: "已配对"
  };

  return labels[status];
}

export function formatCloudStatusLabel(status: CompanionCloudStatus) {
  const labels: Record<CompanionCloudStatus, string> = {
    disconnected: "未连接",
    connecting: "连接中",
    connected: "已连接",
    degraded: "连接异常"
  };

  return labels[status];
}

export function formatDeviceConnectionStateLabel(
  state: CompanionDeviceConnectionState
) {
  const labels: Record<CompanionDeviceConnectionState, string> = {
    pending_scan: "待扫描",
    connected: "已连接"
  };

  return labels[state];
}

async function parseResponse<T>(response: Response, fallbackMessage: string) {
  const text = await response.text();
  const body =
    text.length > 0 ? (JSON.parse(text) as T | { message?: string }) : null;

  if (!response.ok) {
    if (body && typeof body === "object" && "message" in body) {
      throw new Error(String(body.message ?? fallbackMessage));
    }

    throw new Error(fallbackMessage);
  }

  return body as T;
}
