"use client";

import React from "react";
import { confirmPairingSession } from "../../../src/companion-api";
import { formatTimestampLabel } from "../../../src/projects-api";

type PairingConfirmationPanelProps = {
  companionBaseUrl: string;
  expiresAt: string;
  pairingCode: string;
  sessionId: string;
  sessionToken: string;
};

export function PairingConfirmationPanel({
  companionBaseUrl,
  expiresAt,
  pairingCode,
  sessionId,
  sessionToken
}: PairingConfirmationPanelProps) {
  const [confirmedAt, setConfirmedAt] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [isConfirming, startConfirming] = React.useTransition();

  const hasPendingSession =
    sessionId.trim() !== "" && sessionToken.trim() !== "";

  function handleConfirmPairing() {
    if (!hasPendingSession) {
      setError("当前确认页缺少待确认会话参数，请重新发起配对。");
      return;
    }

    startConfirming(() => {
      void confirmPairingSession(companionBaseUrl, {
        sessionId,
        sessionToken
      })
        .then((result) => {
          setConfirmedAt(result.confirmedAt);
          setError(null);
        })
        .catch((nextError) => {
          setError(readErrorMessage(nextError));
        });
    });
  }

  return (
    <section className="feature-card pairing-confirmation-card">
      <p className="eyebrow">Sprint 4</p>
      <h1>配对确认</h1>
      <p className="hero-copy">
        在本机完成一次性校验后，Companion 会把当前状态切换为已配对。
      </p>

      <div className="detail-card pairing-card">
        <p className="eyebrow">Pairing Code</p>
        <h2>本次确认码</h2>
        <p className="pairing-code">{pairingCode || "待生成"}</p>
        <p>
          会话 {sessionId ? sessionId.slice(0, 12) : "--"} · 过期时间{" "}
          {expiresAt ? formatTimestampLabel(expiresAt) : "未提供"}
        </p>
      </div>

      {confirmedAt ? (
        <p className="status-copy success-copy">
          已于 {formatTimestampLabel(confirmedAt)} 完成一次性确认。
        </p>
      ) : (
        <p className="status-copy">
          当前 token 只允许成功确认一次；确认成功后，再次提交会被 Companion
          拒绝。
        </p>
      )}

      {error ? <p className="status-copy error-copy">{error}</p> : null}

      <div className="confirmation-actions">
        <button
          className="primary-button"
          disabled={isConfirming || confirmedAt !== null || !hasPendingSession}
          onClick={handleConfirmPairing}
          type="button"
        >
          {confirmedAt
            ? "配对已确认"
            : isConfirming
              ? "正在确认..."
              : "确认本机配对"}
        </button>
        <a className="secondary-button button-link" href="/">
          返回首页
        </a>
      </div>
    </section>
  );
}

function readErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return "确认失败，请重新发起配对。";
}
