import type { Metadata } from "next";
import Portal from "@/components/admin/Portal";

export const metadata: Metadata = {
  title: "Admin | Forest Point Homes",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <Portal />;
}
