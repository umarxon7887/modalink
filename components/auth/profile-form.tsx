"use client";
import { apiFetch } from "@/lib/api-client";
import { useAppRouter } from "@/components/page-data";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Chip, Input, Label } from "@/components/ui/misc";
import { CITIES } from "@/lib/tags-dict";

const OPEN_TO = [
  { v: "freelance", l: "Frilans" },
  { v: "internship", l: "Amaliyot" },
  { v: "fulltime", l: "Doimiy ish" },
  { v: "contest", l: "Tanlovlar" },
] as const;

export function ProfileForm({
  next,
  suggestedHandle,
  role = "designer",
}: {
  next: string;
  suggestedHandle: string;
  role?: "designer" | "business";
}) {
  const business = role === "business";
  const router = useAppRouter();
  const [form, setForm] = useState({
    full_name: "",
    handle: suggestedHandle,
    city: "Toshkent",
    school: "",
    grad_year: "2026",
    contact_url: "",
  });
  const [openTo, setOpenTo] = useState<string[]>(["freelance"]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set =
    (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await apiFetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        grad_year: business ? undefined : form.grad_year || undefined,
        open_to: business ? [] : openTo,
        role,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      setError((await res.json()).error?.message_uz ?? "Saqlab bo'lmadi.");
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <div className="ml-card p-6">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="full_name">
            {business ? "Ismingiz (tashkilot vakili)" : "Ism va familiya"}
          </Label>
          <Input
            id="full_name"
            required
            minLength={2}
            value={form.full_name}
            onChange={set("full_name")}
            placeholder="Malika Rahimova"
          />
        </div>
        <div>
          <Label htmlFor="handle">Profil manzili (handle)</Label>
          <Input
            id="handle"
            required
            pattern="[a-z0-9][a-z0-9\-]{2,29}"
            value={form.handle}
            onChange={set("handle")}
            aria-describedby="handle-hint"
          />
          <p id="handle-hint" className="mt-1 text-[12px] text-grey-1">
            modalink.uz/d/{form.handle || "..."}
          </p>
        </div>
        <div>
          <Label htmlFor="city">Shahar</Label>
          <select
            id="city"
            value={form.city}
            onChange={set("city")}
            className="h-11 w-full rounded-input border border-line bg-white px-3 text-subhead text-ink transition-[border-color,box-shadow] hover:border-line-2 focus:border-violet-line focus:shadow-[0_0_0_4px_var(--color-violet-soft)] focus:outline-none"
          >
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        {!business && (
          <>
            <div>
              <Label htmlFor="school">O&apos;quv yurti</Label>
              <Input
                id="school"
                value={form.school}
                onChange={set("school")}
                placeholder="Dizayn instituti"
              />
            </div>
            <div>
              <Label htmlFor="grad_year">Bitirish yili</Label>
              <Input
                id="grad_year"
                type="number"
                min={1990}
                max={2035}
                value={form.grad_year}
                onChange={set("grad_year")}
              />
            </div>
          </>
        )}
        {!business && (
          <>
            <div className="sm:col-span-2">
              <Label htmlFor="contact_url">
                Bog&apos;lanish (Telegram yoki email)
              </Label>
              <Input
                id="contact_url"
                value={form.contact_url}
                onChange={set("contact_url")}
                placeholder="https://t.me/username"
              />
            </div>
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-[13px] font-semibold text-grey-1">
                Nimaga ochiqsiz?
              </legend>
              <div className="flex flex-wrap gap-2">
                {OPEN_TO.map((o) => (
                  <Chip
                    key={o.v}
                    selected={openTo.includes(o.v)}
                    onClick={() =>
                      setOpenTo((s) =>
                        s.includes(o.v)
                          ? s.filter((x) => x !== o.v)
                          : [...s, o.v],
                      )
                    }
                  >
                    {o.l}
                  </Chip>
                ))}
              </div>
            </fieldset>
          </>
        )}
        {error && (
          <p
            className="text-[13px] font-semibold text-danger-text sm:col-span-2"
            role="alert"
          >
            {error}
          </p>
        )}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="sm:col-span-2"
          loading={busy}
        >
          Profilni saqlash
        </Button>
      </form>
    </div>
  );
}
