import React from "react";
import { getIntegrationStatuses } from "@/lib/env";
import { AppShell } from "@/components/ultron/AppShell";
import { UltronProvider } from "@/components/ultron/UltronProvider";

export default function AppGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialIntegrations = getIntegrationStatuses();

  return (
    <UltronProvider initialIntegrations={initialIntegrations}>
      <AppShell>{children}</AppShell>
    </UltronProvider>
  );
}
