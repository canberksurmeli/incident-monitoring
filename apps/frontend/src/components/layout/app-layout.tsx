import { Outlet, useLocation } from "react-router-dom";
import { RealtimeProvider } from "../../realtime/realtime-context";
import { AssistantWidget } from "../assistant/assistant-widget";
import { ToastProvider } from "../toast";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

const META: Record<string, { title: string; subtitle: string }> = {
  "/": { title: "Dashboard", subtitle: "Real-time incident monitoring" },
  "/events": { title: "Events", subtitle: "Search, filter and triage incidents" },
  "/services": { title: "Service Status", subtitle: "Derived health per service" },
  "/settings": { title: "Settings", subtitle: "Appearance and demo controls" },
};

export function AppLayout() {
  const { pathname } = useLocation();
  const meta = META[pathname] ?? META["/"];

  return (
    <RealtimeProvider>
      <ToastProvider>
        <div className="min-h-screen">
          <Sidebar />
          <div className="ml-56 flex min-h-screen flex-col">
            <Topbar title={meta.title} subtitle={meta.subtitle} />
            <main className="flex-1 animate-fade-in p-7 pb-28">
              <Outlet />
            </main>
          </div>
          <AssistantWidget />
        </div>
      </ToastProvider>
    </RealtimeProvider>
  );
}
