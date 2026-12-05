import { getStore } from "@netlify/blobs";

const CODE = process.env.ADMIN_CODE || "ardi777";

const DEFAULT = {
  name: "BLACK MAJORKA",
  tagline: "BLACK MAJORKA IS BACK",
  est: "EST 2022",
  heroBtn: "HAP PROFILIN",
  tiktokLabel: "TIKTOK",
  logo: "/logo.jpg",
  tiktok: "lf_black07",
  facts: [
    { k: "LOJA", v: "CAR PARKING 1 PLAYER" },
    { k: "ID", v: "BL4CK" },
    { k: "CLAN", v: "LA FAMILIA" },
    { k: "POZITA", v: "LEADER 2" },
    { k: "EKSPERIENCA", v: "5 VJET NË LOJË" }
  ],
  garageTitle: "MY GARAGES",
  gallery: Array.from({ length: 13 }, (_, i) => `/g${String(i + 1).padStart(2, "0")}.jpg`),
  clanTitle: "CLAN",
  clanName: "LA FAMILIA",
  clanRole: "LEADER 2",
  clanLogo: "/clan-logo.jpg",
  music: { url: "", title: "" },
  footer: "BLACK MAJORKA · EST 2022"
};

const json = (d, s = 200) =>
  new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export default async (req) => {
  const p = new URL(req.url).pathname;
  const store = getStore("blackmajorka");
  const authed = req.headers.get("x-admin-code") === CODE;

  if (p === "/api/data" && req.method === "GET") return json((await store.get("data", { type: "json" })) || DEFAULT);
  if (p === "/api/login" && req.method === "POST") return authed ? json({ ok: true }) : json({ error: "Kodi gabim" }, 401);
  if (p === "/api/data" && req.method === "POST") {
    if (!authed) return json({ error: "Kodi gabim" }, 401);
    await store.setJSON("data", await req.json());
    return json({ ok: true });
  }
  if (p === "/api/upload" && req.method === "POST") {
    if (!authed) return json({ error: "Kodi gabim" }, 401);
    const { data } = await req.json();
    const key = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await store.set("img-" + key, data);
    return json({ url: "/api/img/" + key });
  }
  if (p.startsWith("/api/img/")) {
    const d = await store.get("img-" + p.split("/").pop());
    const m = d && d.match(/^data:(.+?);base64,(.+)$/);
    if (!m) return new Response("Not found", { status: 404 });
    const buf = Buffer.from(m[2], "base64");
    const h = { "content-type": m[1], "cache-control": "public, max-age=31536000", "accept-ranges": "bytes" };
    const rg = (req.headers.get("range") || "").match(/bytes=(\d*)-(\d*)/);
    if (rg) {
      const a = rg[1] ? +rg[1] : 0, b = rg[2] ? Math.min(+rg[2], buf.length - 1) : buf.length - 1;
      return new Response(buf.subarray(a, b + 1), {
        status: 206, headers: { ...h, "content-range": `bytes ${a}-${b}/${buf.length}`, "content-length": String(b - a + 1) }
      });
    }
    return new Response(buf, { headers: h });
  }
  return json({ error: "Not found" }, 404);
};

export const config = { path: "/api/*" };
