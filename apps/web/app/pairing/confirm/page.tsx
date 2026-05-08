import React from "react";
import { getCompanionApiBaseUrl } from "../../../src/companion-api";
import { PairingConfirmationPanel } from "./pairing-confirmation-panel";

type PairingConfirmPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function PairingConfirmPage({
  searchParams = Promise.resolve({})
}: PairingConfirmPageProps) {
  const companionBaseUrl = getCompanionApiBaseUrl();
  const resolvedSearchParams = await searchParams;

  return (
    <main className="page-shell">
      <PairingConfirmationPanel
        companionBaseUrl={companionBaseUrl}
        expiresAt={readSearchParam(resolvedSearchParams.expiresAt)}
        pairingCode={readSearchParam(resolvedSearchParams.pairingCode)}
        sessionId={readSearchParam(resolvedSearchParams.sessionId)}
        sessionToken={readSearchParam(resolvedSearchParams.sessionToken)}
      />
    </main>
  );
}

function readSearchParam(value: string | string[] | undefined) {
  if (typeof value === "string") {
    return value;
  }

  return Array.isArray(value) ? (value[0] ?? "") : "";
}
