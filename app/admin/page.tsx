import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/chat/admin-dashboard-client";

export const metadata: Metadata = {
  title: "Admin Console — Hprime Chat Control",
  description: "Secure global administrative node for Hprime Messenger.",
};

export default function Page() {
  return <AdminDashboardClient />;
}
