import type { Metadata } from "next";
import { Header } from "@/components/layout/header";
import { getHeaderUser } from "@/lib/data/session";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: { default: "ModaLink Studio", template: "%s · ModaLink" },
  description: "Yangi moda dizaynerlari uchun bepul AI studiya: eskizdan render, rang variantlari, portfolio.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getHeaderUser();
  return (
    <html lang="uz" className="h-full">
      <body className="flex min-h-full flex-col">
        <Providers>
          <Header user={user} />
          <main className="flex flex-1 flex-col">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
