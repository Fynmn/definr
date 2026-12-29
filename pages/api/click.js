import buttons from "../../lib/buttons";
import { recordClick } from "../../lib/stats";

export const config = { api: { bodyParser: { sizeLimit: "1kb" } } };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }
  const button = req.body?.button;
  if (typeof button !== "string" || !Object.hasOwn(buttons, button)) {
    return res.status(400).end();
  }

  await recordClick(button);
  res.status(204).end();
}
