import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { Sidebar } from "@/components/sidebar";
import { DeductionModal } from "@/components/deduction-modal";

export const metadata: Metadata = {
  title: "3D Hub",
  description: "Control center for Bambu Lab A1 Mini",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="flex min-h-screen">
        <Sidebar />
        <main className="flex-1 ml-56 p-8 max-w-screen-xl">{children}</main>
        <DeductionModal />
      </body>
    </html>
  );
}
