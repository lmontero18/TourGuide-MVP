"use client";

import Sidebar from "@/components/layout/Sidebar";
import MobileNav from "@/components/layout/MobileNav";
import MobileTopBar from "@/components/layout/MobileTopBar";
import { usePathname } from "next/navigation";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { ConversationsProvider } from "@/components/providers/ConversationsProvider";
import QueryProvider from "@/components/providers/QueryProvider";
import NewVersionNotice from "@/components/providers/NewVersionNotice";
import { HtmlTheme } from "@/components/layout/ThemeToggle";
import type { AppTheme } from "@/components/layout/theme";
import UsageTracker from "@/components/usage/UsageTracker";
import AttendantPicker from "@/components/team/AttendantPicker";
import { SaleAttendantModal } from "@/components/team/AttendantChoice";
import { activeConversationId } from "@/lib/conversations/path";

interface DashboardShellProps {
  theme: AppTheme;
  children: React.ReactNode;
}

// Shell del panel (client): providers, menu lateral y barra de abajo en el
// celular. El tema y los tokens los pone app/(dashboard)/layout.tsx.
export default function DashboardShell({ theme, children }: DashboardShellProps) {
  // En el celular el chat abierto ocupa toda la pantalla (como WhatsApp): sin
  // barra de abajo, que taparia el campo para escribir.
  const pathname = usePathname();
  const inChat = activeConversationId(pathname) !== null;
  // Conversaciones ocupa toda la altura (bandeja y chat con su propio scroll);
  // el resto de las pantallas scrollea en main.
  const fullHeight = pathname.startsWith("/conversations");

  return (
    <QueryProvider>
    <AuthProvider>
      <ConversationsProvider>
        <HtmlTheme theme={theme} />
        <UsageTracker />
        <div className="flex h-dvh overflow-hidden bg-bg">
          <Sidebar theme={theme} />
          <main
            className={`flex min-w-0 flex-1 flex-col ${fullHeight ? "overflow-hidden" : "overflow-y-auto"} ${inChat ? "" : "tf-main-pad"}`}
          >
            {!inChat && <MobileTopBar />}
            {children}
          </main>
          {!inChat && <MobileNav theme={theme} />}
          <NewVersionNotice />
          {/* Flag attendants: sin el flag no muestra nada. */}
          <AttendantPicker />
          {/* Flag attendantLock: solo sale si la API pide el nombre. */}
          <SaleAttendantModal />
        </div>
      </ConversationsProvider>
    </AuthProvider>
    </QueryProvider>
  );
}
