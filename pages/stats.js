import { createHash, timingSafeEqual } from "node:crypto";
import Head from "next/head";
import { readStats } from "../lib/stats";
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
            <p>No database is connected here, so nothing is recorded.</p>
          </>
        ) : (
          <>
            <h1>Stats</h1>
            <table>
              <caption>Totals</caption>
              <tbody>
                <tr>
                  <th scope="row">Visits</th>
                  <td>{format(stats.visits)}</td>
                </tr>
                <tr>
                  <th scope="row">Searches</th>
                  <td>{format(stats.total)}</td>
                </tr>
                <tr>
                  <th scope="row">Different words found</th>
                  <td>{format(stats.different)}</td>
                </tr>
                <tr>
                  <th scope="row">Searches that found nothing</th>
                  <td>{format(stats.misses)}</td>
                </tr>
              </tbody>
            </table>
            <table>
              <caption>Button clicks</caption>
              <thead>
                <tr>
                  <th scope="col">Button</th>
                  <th scope="col">Clicks</th>
                </tr>
              </thead>
              <tbody>
                {stats.clicks.map(({ label, count }) => (
                  <tr key={label}>
                    <td>{label}</td>
                    <td>{format(count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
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
