import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <h1 className="text-title">Sahifa topilmadi</h1>
      <p className="mt-2 text-body text-muted">Havola eskirgan yoki ish faqat egasiga ko&apos;rinadi.</p>
      <Link href="/studio" className="mt-6 text-subhead font-medium text-primary-text">Studioga qaytish</Link>
    </div>
  );
}
