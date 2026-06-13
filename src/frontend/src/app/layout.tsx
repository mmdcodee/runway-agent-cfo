import type { Metadata } from "next";
import "./globals.css";

import { LanguageProvider } from "../contexts/LanguageContext";

export const metadata: Metadata = {
  title: "Runway Agent CFO",
  description: "Policy-controlled AI treasury agent for AI teams on Mantle.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
