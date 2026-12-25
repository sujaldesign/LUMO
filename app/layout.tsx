import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LUMO — Moments worth keeping",
  description: "A private home for your people, conversations, and the moments worth keeping.",
  applicationName: "LUMO",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}