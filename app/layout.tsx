import type { Metadata } from "next";
import { Header } from "@/components/layout/header";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: { default: "ModaLink Studio", template: "%s · ModaLink" },
  description: "Yangi moda dizaynerlari uchun bepul AI studiya: eskizdan render, rang variantlari, portfolio.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="uz" className="h-full">
      <body className="flex min-h-full flex-col">
        <Providers>
          <Header />
          <main className="flex flex-1 flex-col">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
