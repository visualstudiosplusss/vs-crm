import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import { cookies } from "next/headers";
import { StoreProvider } from "@/lib/store";
import { seed } from "@/lib/seed";
import "./globals.css";

const grotesk = Inter_Tight({ variable: "--font-grotesk", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "VS Shoots", template: "%s | VS Shoots" },
  description: "Plan shoots, crew and kit.",
};

export const viewport: Viewport = { themeColor: "#e5e5e4", viewportFit: "cover" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const userId = (await cookies()).get("user")?.value;
  // shortcut: uses the server's own time zone, set TZ when hosting outside your region.
  const now = new Date().toLocaleString("sv-SE").slice(0, 16).replace(" ", "T");

  return (
    <html lang="en" className={grotesk.variable}>
      <body>
        <StoreProvider seed={seed(now)} now={now} userId={userId}>
          {children}
        </StoreProvider>
      </body>
    </html>
  );
}
