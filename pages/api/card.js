import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { renderToStaticMarkup } from "react-dom/server";
import Ibid from "../../components/Ibid";
import { lookup, normalize } from "../../lib/dictionary";

const FALLBACK_WORD = "dictionary";

const font = (file) => readFile(path.join(process.cwd(), "lib/fonts", file));

const loadFonts = async () => {
  const [headword, body, italic] = await Promise.all([
    font("old-standard-tt-latin-700-normal.woff"),
    font("gentium-book-plus-latin-400-normal.woff"),
    font("gentium-book-plus-latin-400-italic.woff"),
  ]);
  return [
    { name: "Old Standard TT", data: headword, weight: 700, style: "normal" },
    { name: "Gentium", data: body, weight: 400, style: "normal" },
    { name: "Gentium", data: italic, weight: 400, style: "italic" },
  ];
};

const ibid = `data:image/svg+xml;base64,${Buffer.from(
  renderToStaticMarkup(<Ibid />)
).toString("base64")}`;

function shorten(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max).replace(/\s+\S*$/, "");
  return `${cut.replace(/[,;:.]$/, "")}…`;
}

function Card({ word, pos, sense }) {
  const headwordSize = Math.min(112, Math.floor(1700 / word.length));
  const senseSize = sense.length > 130 ? 38 : sense.length > 75 ? 44 : 52;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: "#1f3788",
        fontFamily: "Gentium",
        color: "#1d1c1a",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 72,
          top: 68,
          fontFamily: "Old Standard TT",
          fontSize: 92,
          lineHeight: 1,
          letterSpacing: -3,
          color: "#e3b34c",
        }}
      >
        Definr
      </div>

      <div
        style={{
          position: "absolute",
          left: 56,
          top: 212,
          width: 1088,
          height: 440,
          display: "flex",
          flexDirection: "column",
          background: "#f3f2ea",
          borderRadius: 6,
          padding: "36px 56px",
        }}
      >
        <div
          style={{
            fontFamily: "Old Standard TT",
            fontSize: headwordSize,
            lineHeight: 1,
            letterSpacing: -2,
          }}
        >
          {word}
        </div>
        {pos ? (
          <div
            style={{
              marginTop: 10,
              fontStyle: "italic",
              fontSize: 32,
              color: "#5c594f",
            }}
          >
            {pos}
          </div>
        ) : null}
        <div style={{ marginTop: 20, fontSize: senseSize, lineHeight: 1.25 }}>
          {sense}
        </div>
      </div>

      {/* Same as the site: he stands on the top edge of the page. */}
      <img
        src={ibid}
        alt=""
        width={270}
        height={198}
        style={{ position: "absolute", right: 96, top: 24 }}
      />
    </div>
  );
}

export default async function handler(req, res) {
  let entry = lookup(normalize(req.query.word) || FALLBACK_WORD);
  if (!entry.found) entry = lookup(FALLBACK_WORD);

  const image = new ImageResponse(
    (
      <Card
        word={shorten(entry.word, 40)}
        pos={entry.joke?.pos}
        sense={shorten((entry.joke ? entry.joke.senses : entry.real)[0], 170)}
      />
    ),
    { width: 1200, height: 630, fonts: await loadFonts() }
  );
  const png = Buffer.from(await image.arrayBuffer());

  res.setHeader("Content-Type", "image/png");
  // Vercel clears its cache on each deploy, so an edited joke gets a new card.
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=31536000");
  res.send(png);
}
