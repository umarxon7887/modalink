import { NotFoundView } from "@/components/page-data";

/**
 * Dynamic routes of the static export (docs/pages-split-plan.md §3): each is pre-rendered once as a
 * placeholder ("/w/_/"). GitHub Pages serves 404.html for a real URL like /w/abc; the inline script
 * below sends the browser to the placeholder with ?__p=/w/abc, and the page restores the URL.
 * Keep in sync with the app/**\/[param] folders.
 */
const DYNAMIC_PREFIXES = ["w", "d", "t", "studio", "xabarlar", "takliflar", "yarmarka", "hamjamiyat/xonalar", "hamjamiyat/tanlovlar"];

const STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";
const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

const fallback = `(function(){
  var b=${JSON.stringify(BASE_PATH)},l=location,p=l.pathname;
  if(p.indexOf(b)!==0||/[?&]__p=/.test(l.search))return;
  var r=p.slice(b.length).replace(/\\/+$/,"")||"/",s=r.split("/").filter(Boolean),t=null;
  ${JSON.stringify(DYNAMIC_PREFIXES)}.forEach(function(x){var q=x.split("/");if(!t&&s.length===q.length+1&&q.every(function(v,i){return s[i]===v}))t="/"+x+"/_/"});
  if(!t&&s.length===1)t="/_/";
  if(t)l.replace(b+t+"?__p="+encodeURIComponent(r+l.search+l.hash));
})();`;

export default function NotFound() {
  return (
    <>
      {STATIC_EXPORT && <script dangerouslySetInnerHTML={{ __html: fallback }} />}
      <NotFoundView />
    </>
  );
}
