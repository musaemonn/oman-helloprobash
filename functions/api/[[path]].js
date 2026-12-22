// Back end of the posting app at /admin/. The GitHub token stays in an HttpOnly cookie, never in the page or in this repo.
import yaml from "js-yaml";
const REPO = "musaemonn/oman-helloprobash", BRANCH = "main", COOKIE = "ho_key";
const CATS = ["visa", "business", "jobs", "money", "travel", "life", "law"];
const json = (o, status = 200, headers = {}) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });
class Fail extends Error { constructor(m, s = 400) { super(m); this.status = s; } }

async function gh(token, path, opt = {}) {
  const r = await fetch("https://api.github.com" + path, { ...opt, headers: { authorization: "Bearer " + token, accept: "application/vnd.github+json", "user-agent": "hello-oman-app", "x-github-api-version": "2022-11-28", ...(opt.body ? { "content-type": "application/json" } : {}) } });
  if (r.status === 401) throw new Fail("login", 401);
  if (r.status === 409 || r.status === 422) throw new Fail("এই লেখাটা অন্য কোথাও বদলানো হয়েছে। তালিকা রিফ্রেশ করে আবার চেষ্টা করুন।", 409);
  if (!r.ok) throw new Fail("GitHub সমস্যা (" + r.status + ")। একটু পরে আবার চেষ্টা করুন।", 502);
  return r.json();
}
const b64 = (s) => { const u = new TextEncoder().encode(s); let o = ""; for (let i = 0; i < u.length; i += 8192) o += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(o); };
const unb64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, "")), (c) => c.charCodeAt(0)));
const opts = { schema: yaml.CORE_SCHEMA };
function parse(text) { const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/); return m ? { d: yaml.load(m[1], opts) || {}, body: m[2].trim() } : { d: {}, body: text }; }
const build = (d, body) => "---\n" + yaml.dump(d, { ...opts, lineWidth: -1 }) + "---\n" + body.trim() + "\n";
const file = (f) => { if (typeof f !== "string" || !/^[^\/\\]+\.md$/.test(f)) throw new Fail("ফাইল ঠিক নেই"); return "posts/" + f; };
const url = (p) => `/repos/${REPO}/contents/${p.split("/").map(encodeURIComponent).join("/")}`;
const put = (t, p, message, content, sha) => gh(t, url(p), { method: "PUT", body: JSON.stringify({ message, content, branch: BRANCH, ...(sha ? { sha } : {}) }) });

export async function onRequest({ request, params }) {
  try {
    const u = new URL(request.url), route = (params.path || []).join("/"), post = request.method === "POST";
    if (post && request.headers.get("origin") !== u.origin) throw new Fail("not allowed", 403);
    const set = (v, age) => ({ "set-cookie": `${COOKIE}=${v}; Path=/api; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict` });
    if (route === "login" && post) {
      const token = String((await request.json()).token || "").trim();
      if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,300}$/.test(token)) throw new Fail("চাবিটা ঠিক নেই। github_pat_ দিয়ে শুরু হওয়া পুরোটা কপি করে দিন।");
      let r; try { r = await gh(token, "/repos/" + REPO); } catch (e) { throw new Fail(e.status === 401 ? "এই চাবি কাজ করছে না। আবার কপি করে দিন।" : e.message); }
      if (!r.permissions || !r.permissions.push) throw new Fail("চাবিতে লেখার অনুমতি নেই। Contents: Read and write দিন।");
      return json({ ok: 1 }, 200, set(token, 34560000));
    }
    if (route === "logout" && post) return json({ ok: 1 }, 200, set("", 0));
    const token = ((request.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + COOKIE + "=([^;]+)")) || [])[1];
    if (!token) throw new Fail("login", 401);

    if (route === "posts" && !post) {
      const r = await gh(token, "/graphql", { method: "POST", body: JSON.stringify({ query: `{repository(owner:"${REPO.split("/")[0]}",name:"${REPO.split("/")[1]}"){object(expression:"${BRANCH}:posts"){... on Tree{entries{name oid object{... on Blob{text}}}}}}}` }) });
      const list = (r.data?.repository?.object?.entries || []).filter((e) => e.name.endsWith(".md")).map((e) => { const { d, body } = parse(e.object.text || ""); return { file: e.name, sha: e.oid, title: d.title || "", status: d.status || "draft", date: String(d.date || "").slice(0, 10), category: d.category || "life", image: d.image || "", slug: d.slug || "", experience: d.experience || "", body }; });
      return json(list.sort((a, b) => (b.date + b.file).localeCompare(a.date + a.file)));
    }
    if (route === "save" && post) {
      const p = await request.json(), title = String(p.title || "").trim().slice(0, 250), body = String(p.body || "").trim();
      if (!title) throw new Fail("শিরোনাম লিখুন");
      if (p.publish && !body) throw new Fail("মূল লেখা খালি");
      const now = new Date(Date.now() + 4 * 3600e3).toISOString(), stamp = now.slice(0, 16).replace(/[-:T]/g, ""); // Oman time
      let d = {}, path, sha;
      if (p.file) { path = file(p.file); const c = await gh(token, url(path) + "?ref=" + BRANCH); if (c.sha !== p.sha) throw new Fail("এই লেখাটা অন্য কোথাও বদলানো হয়েছে। তালিকা রিফ্রেশ করে আবার চেষ্টা করুন।", 409); sha = c.sha; d = parse(unb64(c.content)).d; }
      else {
        const en = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
        d = { slug: (en.length > 12 ? en : CATS.includes(p.category) ? "oman-" + p.category : "oman") + "-" + stamp.slice(2) };
        path = `posts/${now.slice(0, 10)}-${d.slug}.md`; d.date = now.slice(0, 10);
      }
      if (p.photo) {
        const m = String(p.photo).match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
        if (!m || m[2].length > 8e6) throw new Fail("ছবিটা নেওয়া গেল না। অন্য ছবি দিন।");
        const img = `assets/uploads/${stamp}-${crypto.randomUUID().slice(0, 6)}.${m[1] === "jpeg" ? "jpg" : m[1]}`;
        await put(token, img, "[CF-Pages-Skip] Photo for post", m[2]); d.image = "/" + img;
      } else if (p.removePhoto) delete d.image;
      const xp = String(p.experience || "").trim();
      d = { ...d, title, status: p.publish ? "publish" : "draft", category: CATS.includes(p.category) ? p.category : "life" };
      if (xp) d.experience = xp; else delete d.experience;
      const r = await put(token, path, (p.publish ? "Publish: " : "Draft: ") + d.slug, b64(build(d, body)), sha);
      return json({ ok: 1, file: path.slice(6), sha: r.content.sha, slug: d.slug });
    }
    if (route === "delete" && post) {
      const p = await request.json();
      await gh(token, url(file(p.file)), { method: "DELETE", body: JSON.stringify({ message: "Delete post", sha: String(p.sha || ""), branch: BRANCH }) });
      return json({ ok: 1 });
    }
    throw new Fail("Not found", 404);
  } catch (e) { return json({ error: e instanceof Fail ? e.message : "সমস্যা হয়েছে, আবার চেষ্টা করুন।" }, e.status || 500, e.status === 401 && e.message === "login" ? {} : {}); }
}
