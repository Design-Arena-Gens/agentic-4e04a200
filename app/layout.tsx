import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cinematic Video Generator",
  description: "Ultra?realistic chase scene generator",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
