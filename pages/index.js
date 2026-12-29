import { useEffect, useRef, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { FaGithub, FaVolumeMute, FaVolumeUp } from "react-icons/fa";
import Ibid from "../components/Ibid";
import ibidSays from "../src/ibidSays";
import { lookup, normalize, progress, randomWord } from "../lib/dictionary";
import useKeySounds from "../lib/keySounds";
import styles from "../styles/Home.module.css";

const HOME_WORD = "dictionary";
const NAP_AFTER_MS = 45000;
const SOUND_SETTING = "definr-key-sounds";
const VISIT_COUNTED = "definr-visit-counted";
const LETTERS = "abcdefghijklmnopqrstuvwxyz".split("");

const cardPath = (word) => `/api/card?word=${encodeURIComponent(word)}`;
// Counted here rather than on page load, so shared links and crawlers don't
// count. If it fails, the page carries on without it.
const count = (path, body) =>
  fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => {});
const countSearch = (word) => count("/api/search", { word });
const countClick = (button) => count("/api/click", { button });
const wordHref = (word) => ({ pathname: "/", query: { word } });

export async function getServerSideProps({ query, req }) {
  if (query.random) {
    const letter = normalize(query.letter).slice(0, 1);
    const word = randomWord({ letter, not: normalize(query.not) });
    return {
      redirect: {
        destination: `/?word=${encodeURIComponent(word)}`,
        permanent: false,
      },
    };
  }

  const word = normalize(query.word);
  const entry = lookup(word || HOME_WORD);
  const lines =
    ibidSays[
      !word ? "home" : !entry.found ? "missing" : entry.joke ? "joke" : "real"
    ];
  // Chat apps need an absolute address for the preview image.
  const { host } = req.headers;
  const protocol = req.headers["x-forwarded-proto"] || "http";
  return {
    props: {
      entry,
      origin: `${protocol}://${host}`,
      isHome: !word,
      progress,
      remark: lines[Math.floor(Math.random() * lines.length)],
    },
  };
}

function Senses({ senses }) {
  if (senses.length === 1) return <p className={styles.sense}>{senses[0]}</p>;
  return (
    <ol className={styles.senses}>
      {senses.map((sense, i) => (
        <li key={i} className={styles.sense}>
          {sense}
        </li>
      ))}
    </ol>
  );
}

function Entry({ entry, isHome }) {
  const { word, joke, real } = entry;
  const [showReal, setShowReal] = useState(false);
  const [shareLabel, setShareLabel] = useState("Send this to someone");

  const share = async () => {
    countClick("share");
    const url = `${window.location.origin}/?word=${encodeURIComponent(word)}`;
    const text = `${word}: ${(joke ? joke.senses : real)[0]}`;
    try {
      // Desktop browsers have a share sheet too, but copying is more use there.
      const isTouch = window.matchMedia("(pointer: coarse)").matches;
      if (navigator.share && isTouch) {
        await navigator.share({ title: `${word} · Definr`, text, url });
      } else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setShareLabel("Copied. Go and bother them.");
      }
    } catch (err) {
      // Closing the share sheet is a decision, not a failure.
      if (err.name !== "AbortError") setShareLabel("That didn’t work. Sorry.");
    }
  };

  return (
    <article className={styles.entry}>
      <h2 className={styles.headword}>{word}</h2>
      {joke && <p className={styles.pos}>{joke.pos}</p>}
      <Senses senses={joke ? joke.senses : real} />

      {joke?.ex && <p className={styles.example}>{joke.ex}</p>}
      {joke?.ety && (
        <p className={styles.small}>
          <b>Origin.</b> {joke.ety}
        </p>
      )}
      {joke?.see && (
        <p className={styles.small}>
          <b>See also</b>{" "}
          {joke.see.map((w, i) => (
            <span key={w}>
              {i > 0 && ", "}
              <Link href={wordHref(w)}>{w}</Link>
            </span>
          ))}
        </p>
      )}

      <div className={styles.actions}>
        {joke && real && (
          <button
            type="button"
            aria-expanded={showReal}
            onClick={() => {
              countClick("real");
              setShowReal(!showReal);
            }}
          >
            {showReal ? "Put it away" : "Fine. The real definition"}
          </button>
        )}
        {!isHome && (
          <button type="button" onClick={share}>
            {shareLabel}
          </button>
        )}
        <a
          href={cardPath(word)}
          download={`definr-${word}.png`}
          onClick={() => countClick("picture")}
        >
          Save it as a picture
        </a>
      </div>

      {showReal && (
        <div className={styles.real}>
          <Senses senses={real} />
        </div>
      )}
    </article>
  );
}

function Missing({ entry }) {
  const { word, suggestions } = entry;
  return (
    <article className={styles.entry}>
      <h2 className={styles.headword}>{word}</h2>
      <p className={styles.pos}>not a word</p>
      {suggestions.length > 0 ? (
        <>
          <p className={styles.sense}>
            You typed “{word}.” I’m not angry. Did you mean one of these?
          </p>
          <ul className={styles.suggestions}>
            {suggestions.map((w) => (
              <li key={w}>
                <Link href={wordHref(w)}>{w}</Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className={styles.sense}>
          I’ve looked. I have been through the whole book, and it isn’t in here,
          and nothing like it is in here. Are you all right?
        </p>
      )}
    </article>
  );
}

export default function Home({ entry, isHome, progress, remark, origin }) {
  const router = useRouter();
  const inputRef = useRef(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [asleep, setAsleep] = useState(false);
  const [pokes, setPokes] = useState(0);
  // Something Ibid says over the entry's own remark, until the next lookup.
  const [interjection, setInterjection] = useState(null);
  // Null until the saved choice is read, so a muted visitor downloads nothing.
  const [sound, setSound] = useState(null);
  useKeySounds(sound === true);

  useEffect(() => {
    let saved;
    try {
      saved = localStorage.getItem(SOUND_SETTING);
    } catch {
      // Storage is blocked. Sounds start on, as for a first visit.
    }
    setSound(saved !== "off");
  }, []);

  // One visit per tab, however many words they look up or times they reload.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(VISIT_COUNTED)) return;
      sessionStorage.setItem(VISIT_COUNTED, "yes");
    } catch {
      // Storage is blocked, so a reload counts as another visit.
    }
    count("/api/visit", {});
  }, []);

  const toggleSound = () => {
    countClick("sound");
    setSound(!sound);
    try {
      localStorage.setItem(SOUND_SETTING, sound ? "off" : "on");
    } catch {
      // It still applies until the page closes.
    }
  };

  useEffect(() => {
    setInterjection(null);
    setPokes(0);
    setInput("");
  }, [entry]);

  useEffect(() => {
    const start = () => setBusy(true);
    const stop = () => setBusy(false);
    router.events.on("routeChangeStart", start);
    router.events.on("routeChangeComplete", stop);
    router.events.on("routeChangeError", stop);
    return () => {
      router.events.off("routeChangeStart", start);
      router.events.off("routeChangeComplete", stop);
      router.events.off("routeChangeError", stop);
    };
  }, [router.events]);

  useEffect(() => {
    let timer;
    const wake = () => {
      setAsleep(false);
      clearTimeout(timer);
      timer = setTimeout(() => setAsleep(true), NAP_AFTER_MS);
    };
    const events = ["pointermove", "pointerdown", "keydown", "scroll"];
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    wake();
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, wake));
    };
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const word = input.trim();
    if (word) {
      countSearch(word);
      router.push(wordHref(word));
      return;
    }
    const lines = ibidSays.empty.filter((line) => line !== interjection);
    setInterjection(lines[Math.floor(Math.random() * lines.length)]);
    inputRef.current?.focus();
  };

  const poke = () => {
    countClick("poke");
    const lines = ibidSays.poke;
    setInterjection(lines[Math.min(pokes, lines.length - 1)]);
    setPokes(pokes + 1);
  };

  const hiding = !entry.found || pokes >= ibidSays.poke.length;
  const mood = hiding
    ? "hiding"
    : asleep
    ? "asleep"
    : interjection
    ? "unimpressed"
    : "idle";
  const says =
    mood === "asleep"
      ? ibidSays.asleep[0]
      : busy
      ? "Hold on. I’m turning pages."
      : interjection || remark;

  // A misspelling gets the plain card, so nobody can put their own text on one.
  const card = origin + cardPath(entry.found ? entry.word : HOME_WORD);
  const title = isHome
    ? "Definr: a dictionary, against its better judgement"
    : `${entry.word} · Definr`;
  const description = entry.found
    ? `${entry.word}: ${(entry.joke ? entry.joke.senses : entry.real)[0]}`
    : "Not a word. Ibid has checked.";

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:site_name" content="Definr" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content={card} />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={description} />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>

      <div className={styles.desk}>
        <header className={styles.masthead}>
          <div className={styles.title}>
            <h1>
              <Link href="/">Definr</Link>
            </h1>
            <p>A dictionary, against its better judgement</p>
            <button
              type="button"
              className={styles.sound}
              aria-pressed={sound !== false}
              onClick={toggleSound}
            >
              {sound === false ? (
                <FaVolumeMute aria-hidden="true" />
              ) : (
                <FaVolumeUp aria-hidden="true" />
              )}
              Key sounds
            </button>
          </div>
          <div className={styles.perch}>
            <p className={styles.says} aria-live="polite">
              {says}
            </p>
            <button
              type="button"
              className={styles.mascot}
              onClick={poke}
              aria-label="Poke Ibid, the tortoise who writes this dictionary"
            >
              <Ibid mood={mood} />
            </button>
          </div>
        </header>

        <div className={styles.book}>
          <main className={styles.page}>
            <form onSubmit={handleSubmit} className={styles.search} role="search">
              <label htmlFor="word">Look up</label>
              <input
                id="word"
                name="word"
                ref={inputRef}
                type="text"
                value={input}
                maxLength={60}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck="false"
                placeholder="a word, if you must"
                onChange={(e) => setInput(e.target.value)}
              />
              <button type="submit" data-key="Enter">
                Search
              </button>
            </form>

            {entry.found ? (
              <Entry key={entry.word} entry={entry} isHome={isHome} />
            ) : (
              <Missing entry={entry} />
            )}

            <Link
              className={styles.random}
              href={{ pathname: "/", query: { random: 1, not: entry.word } }}
              prefetch={false}
              onClick={() => countClick("random")}
            >
              Open the book anywhere
            </Link>

            <p className={styles.disclaimer}>
              Disclaimer: {progress.done.toLocaleString("en-US")} words done.{" "}
              {progress.onTheWay > 0 &&
                `${progress.onTheWay.toLocaleString("en-US")} more on the way. Then just `}
              {progress.left.toLocaleString("en-US")} to go. He’s a tortoise.
              Manage your expectations.
            </p>
          </main>

          <nav className={styles.tabs} aria-label="Random word by letter">
            {LETTERS.map((letter) => (
              <Link
                key={letter}
                data-key={`Key${letter.toUpperCase()}`}
                prefetch={false}
                onClick={() => countClick("letter")}
                href={{
                  pathname: "/",
                  query: { random: 1, letter, not: entry.word },
                }}
                aria-current={
                  entry.word[0]?.toLowerCase() === letter ? "true" : undefined
                }
                aria-label={`A word beginning with ${letter.toUpperCase()}`}
              >
                {letter.toUpperCase()}
              </Link>
            ))}
          </nav>
        </div>

        <footer className={styles.footer}>
          <p>Written by Ibid, who was only covering for a week.</p>
          <p>
            Key sounds from{" "}
            <a href="https://keyb.himan.me" target="_blank" rel="noreferrer">
              Keyb by @himanhacks
            </a>
          </p>
          <a
            href="https://github.com/Fynmn/definr"
            target="_blank"
            rel="noreferrer"
            onClick={() => countClick("github")}
          >
            <FaGithub aria-hidden="true" /> Star it on GitHub, you amazing hooman
          </a>
        </footer>
      </div>
    </>
  );
}
