import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./polish.css";
import "./studio.css";
import "./design.css";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };
export const metadata: Metadata = {
  title: "Engineering with purpose · Portfolio",
  description: "Explore full-stack applications, SAP, DevOps and the Intelligent Digital Twin.",
  robots: { index: false, follow: false },
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  manifest: "/manifest.webmanifest",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="/fonts/type.css" />
        {["plus-jakarta-sans", "inter"].map((name) => (
          <link
            key={name}
            rel="preload"
            href={"/fonts/" + name + ".woff2"}
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
          />
        ))}
      </head>
      <body>{children}</body>
    </html>
  );
}
