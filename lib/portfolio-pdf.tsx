import "server-only";
import { Document, Image, Link, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import sharp from "sharp";
import { formatUzs } from "@/lib/brief-parse";
import { getRepo } from "@/lib/data";
import type { Profile, Work } from "@/lib/data/types";

const OPEN_UZ: Record<string, string> = { freelance: "Frilansga ochiq", internship: "Amaliyotga ochiq", fulltime: "Doimiy ishga ochiq", contest: "Tanlovlarga ochiq" };

const s = StyleSheet.create({
  page: { padding: 40, fontFamily: "Helvetica", fontSize: 10, color: "#1D1D1F" },
  name: { fontSize: 26, fontFamily: "Helvetica-Bold" },
  muted: { color: "#5E5E63" },
  h2: { fontSize: 13, fontFamily: "Helvetica-Bold", marginTop: 18, marginBottom: 6 },
  pill: { borderRadius: 8, backgroundColor: "#E8F5EC", color: "#1E6B3A", paddingVertical: 3, paddingHorizontal: 8, marginRight: 6, fontSize: 9 },
  row: { flexDirection: "row", flexWrap: "wrap" },
  swatch: { width: 14, height: 14, borderRadius: 7, marginRight: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  card: { width: "48%", marginBottom: 16 },
  img: { width: "100%", height: 230, objectFit: "cover", borderRadius: 6, backgroundColor: "#F5F5F7" },
  title: { fontFamily: "Helvetica-Bold", marginTop: 5 },
  footer: { position: "absolute", bottom: 20, left: 40, right: 40, fontSize: 8, color: "#86868B", flexDirection: "row", justifyContent: "space-between" },
});

/** Helvetica (WinAnsi) has no ʻ/ʼ: normalise Uzbek apostrophes so text never renders as boxes. */
const t = (x: string | null | undefined) => (x ?? "").replace(/[ʻʼ‘’`]/g, "'");

async function coverJpeg(work: Work): Promise<Buffer | null> {
  const repo = getRepo();
  const vid = work.cover_version_id ?? work.current_version_id;
  const v = vid ? await repo.getVersion(vid) : null;
  const file = v ? await repo.readFile(v.image_path) : null;
  if (!file) return null;
  return sharp(file.bytes).resize(700, 700, { fit: "inside" }).flatten({ background: "#ffffff" }).jpeg({ quality: 82 }).toBuffer();
}

/** Spec §4.3 "PDF portfolio", rendered on the server: profile summary, services, then the published works. */
export async function portfolioPdf(profile: Profile, siteUrl: string): Promise<Buffer> {
  const works = (await getRepo().listWorksByOwner(profile.id, { publishedOnly: true })).filter((w) => w.visibility === "public").slice(0, 12);
  const covers = await Promise.all(works.map(coverJpeg));
  const link = `${siteUrl}/${profile.handle}`;
  const styles = profile.style_summary?.styles ?? [];
  const doc = (
    <Document title={`${t(profile.full_name)} — portfolio`} author={t(profile.full_name)} creator="ModaLink">
      <Page size="A4" style={s.page}>
        <Text style={s.name}>{t(profile.full_name)}</Text>
        <Text style={[s.muted, { marginTop: 4 }]}>
          {[profile.city, profile.school, profile.grad_year ? `${profile.grad_year}-bitiruvchi` : null].filter(Boolean).map(t).join(" · ")}
        </Text>
        <Link src={link} style={{ marginTop: 4, color: "#0064CC", textDecoration: "none" }}>
          {link.replace(/^https?:\/\//, "")}
        </Link>
        {profile.open_to.length > 0 && (
          <View style={[s.row, { marginTop: 10 }]}>
            {profile.open_to.map((o) => (
              <Text key={o} style={s.pill}>
                {OPEN_UZ[o] ?? o}
              </Text>
            ))}
          </View>
        )}
        {styles.length > 0 && (
          <>
            <Text style={s.h2}>Uslub (AI xulosasi)</Text>
            <Text>{styles.map((x) => `${t(x.name)} ${x.share}%`).join(" · ")}</Text>
            <View style={[s.row, { marginTop: 6 }]}>
              {(profile.style_summary?.palette ?? []).map((h) => (
                <View key={h} style={[s.swatch, { backgroundColor: h }]} />
              ))}
            </View>
          </>
        )}
        {(profile.services ?? []).length > 0 && (
          <>
            <Text style={s.h2}>Xizmatlar</Text>
            {profile.services!.map((x) => (
              <Text key={x.title_uz} style={{ marginBottom: 3 }}>
                {t(x.title_uz)}
                {x.price_from || x.price_to ? ` · ${[x.price_from, x.price_to].filter(Boolean).map((n) => t(formatUzs(n!))).join(" – ")}` : ""}
                {x.days ? ` · ${x.days} kun` : ""}
              </Text>
            ))}
          </>
        )}
        {profile.education_uz && (
          <>
            <Text style={s.h2}>Ta&apos;lim va tajriba</Text>
            <Text>{t(profile.education_uz)}</Text>
          </>
        )}
        <Text style={s.h2}>Ishlar ({works.length})</Text>
        <View style={s.grid}>
          {works.map((w, i) => (
            <View key={w.id} style={s.card} wrap={false}>
              {covers[i] ? <Image src={{ data: covers[i]!, format: "jpg" }} style={s.img} /> : <View style={s.img} />}
              <Text style={s.title}>{t(w.title)}</Text>
              {w.tags_uz && <Text style={s.muted}>{[...w.tags_uz.style.slice(0, 2), ...w.tags_uz.fabric.slice(0, 1)].map(t).join(" · ")}</Text>}
            </View>
          ))}
        </View>
        <View style={s.footer} fixed>
          <Text>ModaLink · {link.replace(/^https?:\/\//, "")}</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
  return renderToBuffer(doc);
}
