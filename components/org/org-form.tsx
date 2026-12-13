"use client";
import { apiFetch } from "@/lib/api-client";
import { X } from "lucide-react";
import { useAppRouter } from "@/components/page-data";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/misc";
import { AIBox, Spark } from "@/components/ui/ml";
import { toast } from "@/components/ui/toast";
import { postJson } from "@/lib/editor/api";
import { ORG_KIND_UZ, ORG_KINDS, type OrgAutofill } from "@/lib/schemas/platform";
import { CITIES } from "@/lib/tags-dict";

const slugify = (s: string) => s.toLowerCase().replace(/[ʻʼ'`’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

const selectCls =
  "h-11 w-full rounded-input border border-line bg-white px-3 text-subhead text-ink transition-[border-color,box-shadow] hover:border-line-2 focus:border-violet-line focus:shadow-[0_0_0_4px_var(--color-violet-soft)] focus:outline-none";

/** /tashkilot/yangi form with "AI bilan to'ldirish" (Design v2). */
export function OrgForm() {
  const router = useAppRouter();
  const [f, setF] = useState({ name: "", slug: "", kind: "brand", city: "Toshkent", founded_year: "", size: "", website: "", description_uz: "", looking_for_uz: "" });
  const [tags, setTags] = useState<string[]>([]);
  const [seed, setSeed] = useState("");
  const [filling, setFilling] = useState(false);
  const [saving, setSaving] = useState(false);
  const [logo, setLogo] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((x) => ({ ...x, [k]: e.target.value, ...(k === "name" && (!x.slug || x.slug === slugify(x.name)) ? { slug: slugify(e.target.value) } : {}) }));

  async function autofill() {
    if (!f.website && seed.trim().length < 10) return toast.error("Sayt havolasini yoki 2–3 jumla tavsif yozing.");
    setFilling(true);
    try {
      const r = await postJson<OrgAutofill>("/api/ai/org-autofill", { ...(f.website ? { website: f.website } : {}), ...(seed.trim() ? { text: seed.trim() } : {}) });
      setF((x) => ({ ...x, description_uz: r.description_uz, looking_for_uz: r.looking_for_uz }));
      setTags(r.tags);
      toast.success("AI taklif qildi — tekshirib, tasdiqlang");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setFilling(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { org } = await postJson<{ org: { id: string; slug: string } }>("/api/orgs", { ...f, founded_year: f.founded_year || undefined, tags });
      if (logo) {
        const fd = new FormData();
        fd.append("file", logo);
        const res = await apiFetch(`/api/orgs/${org.id}/logo`, { method: "POST", body: fd });
        if (!res.ok) toast.error((await res.json().catch(() => ({}))).error?.message_uz ?? "Logotip yuklanmadi");
      }
      router.push(`/t/${org.slug}`);
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid items-start gap-5 md:grid-cols-[1fr_340px]">
      <div className="ml-card grid gap-4 p-6 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="org-name">Tashkilot nomi</Label>
          <Input id="org-name" required minLength={2} value={f.name} onChange={set("name")} placeholder="Atlas Moda" />
        </div>
        <div>
          <Label htmlFor="org-slug">Sahifa manzili</Label>
          <Input id="org-slug" required pattern="[a-z0-9][a-z0-9\-]{1,48}" value={f.slug} onChange={set("slug")} aria-describedby="slug-hint" />
          <p id="slug-hint" className="mt-1 text-[12px] text-grey-1">modalink.uz/t/{f.slug || "..."}</p>
        </div>
        <div>
          <Label htmlFor="org-kind">Turi</Label>
          <select id="org-kind" value={f.kind} onChange={set("kind")} className={selectCls}>
            {ORG_KINDS.map((k) => (
              <option key={k} value={k}>{ORG_KIND_UZ[k]}</option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="org-city">Shahar</Label>
          <select id="org-city" value={f.city} onChange={set("city")} className={selectCls}>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="org-year">Tashkil topgan</Label>
            <Input id="org-year" type="number" min={1900} max={2030} value={f.founded_year} onChange={set("founded_year")} />
          </div>
          <div>
            <Label htmlFor="org-size">Xodimlar</Label>
            <Input id="org-size" value={f.size} onChange={set("size")} placeholder="10–50" />
          </div>
        </div>
        <div className="flex items-center gap-3.5 sm:col-span-2">
          {logoPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoPreview} alt="Logotip ko'rinishi" className="size-14 rounded-[14px] border border-line object-cover" />
          ) : (
            <span aria-hidden className="serif grid size-14 shrink-0 place-items-center rounded-[14px] bg-obsidian text-[20px] font-semibold text-white">
              {(f.name.trim()[0] ?? "?").toUpperCase()}
            </span>
          )}
          <div>
            <Label htmlFor="org-logo">Logotip (ixtiyoriy)</Label>
            <input
              id="org-logo"
              type="file"
              accept="image/png,image/jpeg"
              className="block text-[12.5px] text-grey-1 file:mr-2.5 file:rounded-[10px] file:border file:border-line file:bg-white file:px-3 file:py-1.5 file:text-[12.5px] file:font-semibold file:text-ink hover:file:bg-ivory"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                if (file && file.size > 10 * 1024 * 1024) return toast.error("Rasm 10 MB dan oshmasligi kerak.");
                setLogo(file);
                setLogoPreview((old) => {
                  if (old) URL.revokeObjectURL(old);
                  return file ? URL.createObjectURL(file) : null;
                });
              }}
            />
          </div>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="org-desc">Tavsif</Label>
          <Textarea id="org-desc" rows={3} value={f.description_uz} onChange={set("description_uz")} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="org-looking">Qanday dizaynerlarni qidiramiz</Label>
          <Textarea id="org-looking" rows={2} value={f.looking_for_uz} onChange={set("looking_for_uz")} />
        </div>
        {tags.length > 0 && (
          <div className="sm:col-span-2">
            <p className="mb-1.5 text-[12.5px] font-semibold text-grey-1">Faoliyat teglari</p>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <span key={t} className="inline-flex h-7 items-center gap-1 rounded-pill border border-line bg-ivory pl-2.5 pr-1.5 text-[12.5px] font-medium text-ink">
                  {t}
                  <button type="button" aria-label={`"${t}" tegini olib tashlash`} onClick={() => setTags((x) => x.filter((y) => y !== t))} className="rounded-full p-0.5 hover:bg-ivory-2">
                    <X className="size-3" strokeWidth={2} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
        <Button type="submit" variant="primary" size="lg" loading={saving} className="sm:col-span-2">
          Sahifani yaratish
        </Button>
      </div>

      <AIBox title="AI bilan to'ldirish" className="flex flex-col gap-3">
        <p className="text-[13.5px] leading-relaxed text-grey-1">Sayt havolasini yoki 2–3 jumla yozing — AI tavsif, teglar va &ldquo;qanday dizaynerlarni qidiramiz&rdquo; matnini taklif qiladi.</p>
        <div>
          <Label htmlFor="org-site">Sayt havolasi</Label>
          <Input id="org-site" type="url" value={f.website} onChange={set("website")} placeholder="https://..." />
        </div>
        <div>
          <Label htmlFor="org-seed">Yoki qisqa tavsif</Label>
          <Textarea id="org-seed" rows={4} value={seed} onChange={(e) => setSeed(e.target.value)} placeholder="Toshkentdagi brendmiz, adras va atlasdan zamonaviy ayollar kiyimi tikamiz." />
        </div>
        <Button type="button" variant="ai" onClick={autofill} loading={filling} className="mt-1 w-full">
          {!filling && <Spark className="size-4" />} AI bilan to&apos;ldirish
        </Button>
      </AIBox>
    </form>
  );
}
