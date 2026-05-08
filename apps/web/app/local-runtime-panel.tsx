"use client";

import { useQueryClient } from "@tanstack/react-query";
import React from "react";
import {
  createPairingSession,
  fetchCompanionDevices,
  fetchCompanionHealth,
  formatCloudStatusLabel,
  formatDeviceConnectionStateLabel,
  formatPairingStatusLabel,
  type CompanionDevicesResponse,
  type CompanionHealthResponse,
  type CompanionPairingSessionResponse
} from "../src/companion-api";
import { companionQueryKeys } from "../src/project-query";
import {
  localRuntimeStore,
  useLocalRuntimeStore
} from "../src/local-runtime-store";
import { formatTimestampLabel } from "../src/projects-api";

type LocalRuntimePanelProps = {
  companionBaseUrl: string;
  initialHealth: CompanionHealthResponse | null;
  initialDevices: CompanionDevicesResponse | null;
  loadError: string | null;
};

export function LocalRuntimePanel({
  companionBaseUrl,
  initialHealth,
  initialDevices,
  loadError: initialLoadError
}: LocalRuntimePanelProps) {
  const queryClient = useQueryClient();
  const runtimeState = useLocalRuntimeStore();
  const [pairingSession, setPairingSession] =
    React.useState<CompanionPairingSessionResponse | null>(null);
  const [pairingError, setPairingError] = React.useState<string | null>(null);
  const [isPairing, startPairing] = React.useTransition();

  React.useEffect(() => {
    localRuntimeStore.getState().hydrateSnapshot({
      health: initialHealth,
      devices: initialDevices,
      loadError: initialLoadError
    });
  }, [initialDevices, initialHealth, initialLoadError]);

  function handleCreatePairingSession() {
    startPairing(() => {
      void createPairingSession(companionBaseUrl, {
        requestedBy: "web",
        deviceLabel: "MCU AI Platform Web"
      })
        .then(async (session) => {
          setPairingSession(session);
          setPairingError(null);
          localRuntimeStore.getState().applyEvent({
            type: "load-error",
            message: null
          });

          try {
            const [nextHealth, nextDevices] = await Promise.all([
              fetchCompanionHealth(companionBaseUrl),
              fetchCompanionDevices(companionBaseUrl)
            ]);

            queryClient.setQueryData(
              companionQueryKeys.health(companionBaseUrl),
              nextHealth
            );
            queryClient.setQueryData(
              companionQueryKeys.devices(companionBaseUrl),
              nextDevices
            );
            localRuntimeStore.getState().hydrateSnapshot({
              health: nextHealth,
              devices: nextDevices,
              loadError: null
            });
          } catch (error) {
            setPairingError(readErrorMessage(error));
          }
        })
        .catch((error) => {
          setPairingError(readErrorMessage(error));
        });
    });
  }

  return (
    <section className="local-runtime-shell" aria-label="local runtime">
      <article className="feature-card runtime-card">
        <div className="panel-header compact-header">
          <p className="eyebrow">Sprint 4</p>
          <h2>本地运行时</h2>
          <p>
            Companion 本地 API
            已为健康快照、设备发现、配对码生成和云端心跳入口提供统一面板。
          </p>
        </div>

        {runtimeState.loadError ? (
          <p className="status-copy error-copy">{runtimeState.loadError}</p>
        ) : runtimeState.health ? (
          <>
            <div className="detail-grid runtime-grid">
              <div>
                <span>本地状态</span>
                <strong>
                  {runtimeState.health.status === "ok"
                    ? "Companion 已就绪"
                    : runtimeState.health.status}
                </strong>
              </div>
              <div>
                <span>配对状态</span>
                <strong>
                  {formatPairingStatusLabel(runtimeState.health.pairing.status)}
                </strong>
              </div>
              <div>
                <span>Companion Cloud WS</span>
                <strong>
                  {formatCloudStatusLabel(runtimeState.health.cloud.status)}
                </strong>
              </div>
              <div>
                <span>支持接口</span>
                <strong>{runtimeState.health.supportedRoutes.length} 条</strong>
              </div>
            </div>

            <div className="runtime-actions">
              <button
                className="secondary-button"
                disabled={isPairing}
                onClick={handleCreatePairingSession}
                type="button"
              >
                {isPairing
                  ? "正在生成配对码..."
                  : runtimeState.health.pairing.status === "paired"
                    ? "重新发起配对"
                    : "开始配对"}
              </button>
              <p className="status-copy">
                {runtimeState.health.cloud.lastError
                  ? `最近一次云端连接错误：${runtimeState.health.cloud.lastError}`
                  : runtimeState.health.pairing.status === "paired"
                    ? "本机已完成一次性配对校验，可继续进入后续本地演示。"
                    : pairingSession
                      ? "请在确认页完成一次性校验；同一 token 只允许成功确认一次。"
                      : "当前配对会话会进入独立确认页，并通过一次性 token 完成最终确认。"}
              </p>
            </div>

            {pairingError ? (
              <p className="status-copy error-copy">{pairingError}</p>
            ) : null}

            {runtimeState.health.pairing.confirmedAt ? (
              <p className="status-copy success-copy">
                最近一次确认时间：
                {formatTimestampLabel(runtimeState.health.pairing.confirmedAt)}
              </p>
            ) : null}

            {pairingSession ? (
              <div className="detail-card pairing-card">
                <p className="eyebrow">Pairing Session</p>
                <h3>配对码</h3>
                <p className="pairing-code">{pairingSession.pairingCode}</p>
                <p>
                  会话 {pairingSession.sessionId.slice(0, 12)} · 过期时间{" "}
                  {formatTimestampLabel(pairingSession.expiresAt)}
                </p>
                <div className="runtime-actions inline-actions">
                  <a
                    className="secondary-button button-link"
                    href={buildPairingConfirmHref(pairingSession)}
                  >
                    前往确认页
                  </a>
                </div>
              </div>
            ) : null}
          </>
        ) : null}
      </article>

      <article className="feature-card runtime-card">
        <div className="panel-header compact-header">
          <h2>本地设备快照</h2>
          <p>
            {devices?.devices.length ?? 0} 个设备条目，
            {devices?.issues.length ?? 0}
            条扫描提示。
          </p>
        </div>

        {runtimeState.loadError ? (
          <div className="empty-state">
            <strong>未连接本地 Companion</strong>
            <p>启动本地 Companion 后，这里会展示设备与环境快照。</p>
          </div>
        ) : (
          <div className="runtime-stack">
            <div className="runtime-list">
              {runtimeState.devices?.devices.map((device) => (
                <article className="detail-card runtime-device" key={device.id}>
                  <div className="project-card-row">
                    <strong>{device.label}</strong>
                    <span className="step-badge">
                      {formatDeviceConnectionStateLabel(device.connectionState)}
                    </span>
                  </div>
                  <p>
                    {device.transport.toUpperCase()} · {device.portPath}
                  </p>
                </article>
              ))}
            </div>

            <div className="timeline-list">
              {runtimeState.devices?.issues.map((issue) => (
                <article className="timeline-item" key={issue.code}>
                  <div className="timeline-marker" aria-hidden="true" />
                  <div>
                    <div className="project-card-row">
                      <strong>{issue.code}</strong>
                      <span className="step-badge">{issue.severity}</span>
                    </div>
                    <p>{issue.message}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </article>
    </section>
  );
}

function readErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return "请求失败，请检查本地 Companion 服务是否可访问。";
}

function buildPairingConfirmHref(
  session: CompanionPairingSessionResponse
): string {
  const searchParams = new URLSearchParams({
    sessionId: session.sessionId,
    sessionToken: session.sessionToken,
    pairingCode: session.pairingCode,
    expiresAt: session.expiresAt
  });

  return `/pairing/confirm?${searchParams.toString()}`;
}
