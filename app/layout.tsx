import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "VS Shoots", template: "%s | VS Shoots" },
  description: "Plan shoots, crew and kit.",
};

export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

/** Stops a stuck server function after 10 seconds, so it cannot keep costing money. */
export const maxDuration = 10;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={nunito.variable}>
      <body>{children}</body>
    </html>
  );
}
