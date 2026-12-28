import { lookup, normalize } from "../../lib/dictionary";
import { recordSearch } from "../../lib/searchStats";

export const config = { api: { bodyParser: { sizeLimit: "1kb" } } };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }
  const raw = req.body?.word;
  const word = typeof raw === "string" ? normalize(raw) : "";
  if (!word) return res.status(400).end();

  await recordSearch(lookup(word));
  res.status(204).end();
}
