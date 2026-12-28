import { createHash, timingSafeEqual } from "node:crypto";
import Head from "next/head";
import { readStats } from "../lib/searchStats";
import styles from "../styles/Stats.module.css";

const digest = (text) => createHash("sha256").update(text).digest();

// The browser asks for the password itself. Any username will do.
function isOwner(req) {
  const [scheme, encoded] = (req.headers.authorization || "").split(" ");
  if (scheme.toLowerCase() !== "basic" || !encoded) return false;
  const given = Buffer.from(encoded, "base64").toString();
  const password = given.slice(given.indexOf(":") + 1);
  return timingSafeEqual(digest(password), digest(process.env.STATS_PASSWORD));
}

export async function getServerSideProps({ req, res }) {
  // Without a password there is no way to keep this private, so it isn't here.
  if (!process.env.STATS_PASSWORD) return { notFound: true };

  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  if (!isOwner(req)) {
    res.statusCode = 401;
    res.setHeader("WWW-Authenticate", 'Basic realm="Definr stats"');
    return { props: { allowed: false, stats: null } };
  }
  return { props: { allowed: true, stats: await readStats() } };
}

const format = (n) => n.toLocaleString("en-US");

export default function Stats({ allowed, stats }) {
  return (
    <>
      <Head>
        <title>Stats · Definr</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
      </Head>
      <main className={styles.page}>
        {!allowed ? (
          <h1>Private</h1>
        ) : !stats ? (
          <>
            <h1>Not counting</h1>
            <p>No database is connected here, so searches aren’t recorded.</p>
          </>
        ) : (
          <>
            <h1>{format(stats.total)}</h1>
            <p>
              {stats.total === 1 ? "search" : "searches"} so far.{" "}
              {format(stats.different)} different words found,{" "}
              {format(stats.misses)} searches found nothing.
            </p>
            {stats.top.length > 0 && (
              <table>
                <caption>Most searched</caption>
                <thead>
                  <tr>
                    <th scope="col">Word</th>
                    <th scope="col">Searches</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.top.map(({ word, count }) => (
                    <tr key={word}>
                      <td>{word}</td>
                      <td>{format(count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </main>
    </>
  );
}
