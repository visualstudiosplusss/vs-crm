import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import "./globals.css";

const grotesk = Inter_Tight({ variable: "--font-grotesk", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "VS Shoots", template: "%s | VS Shoots" },
  description: "Plan shoots, crew and kit.",
};

export const viewport: Viewport = { themeColor: "#e5e5e4", viewportFit: "cover" };

/** Stops a stuck server function after 10 seconds, so it cannot keep costing money. */
export const maxDuration = 10;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={grotesk.variable}>
      <body>{children}</body>
    </html>
  );
}
