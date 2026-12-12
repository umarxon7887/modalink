import { Suspense } from "react";
import { CommunityNav } from "@/components/community/side-nav";

export default function CommunityLayout({ children }: LayoutProps<"/hamjamiyat">) {
  return (
    <div className="mx-auto grid w-full max-w-[1400px] gap-6 px-4 py-6 md:px-6 lg:grid-cols-[200px_1fr]">
      <aside>
        <p className="mb-2 hidden px-3 text-title2 lg:block">Hamjamiyat</p>
        <Suspense>
          <CommunityNav />
        </Suspense>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
