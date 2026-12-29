import { recordVisit } from "../../lib/stats";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }

  await recordVisit();
  res.status(204).end();
}
