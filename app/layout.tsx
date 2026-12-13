import type { Metadata } from "next";
import { Manrope, Playfair_Display } from "next/font/google";
import { AppShell } from "@/components/layout/app-shell";
import "./globals.css";
import { Providers } from "./providers";

const manrope = Manrope({ subsets: ["latin", "cyrillic"], weight: ["400", "500", "600", "700", "800"], variable: "--font-manrope", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin", "cyrillic"], weight: ["500", "600"], style: ["normal", "italic"], variable: "--font-playfair", display: "swap" });

export const metadata: Metadata = {
  title: { default: "ModaLink — Design · Connect · Create", template: "%s · ModaLink" },
  description: "Yosh moda dizaynerlari va bizneslarni AI orqali bog'laydigan platforma: AI studiya, katalog, hamjamiyat, takliflar va yarmarka.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="uz" suppressHydrationWarning className={`h-full ${manrope.variable} ${playfair.variable}`}>
      <body className="min-h-full">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
