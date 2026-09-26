import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "CKBuilder — build your understanding",
  description:
    "Personalized CKB practice, browser coding and a learning community.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
