import styles from "../styles/Ibid.module.css";

const CREASE = {
  fill: "none",
  stroke: "#5F6D36",
  strokeWidth: 2,
  strokeLinecap: "round",
};
const BROW = { ...CREASE, strokeWidth: 3.4 };
const MOUTH = { ...CREASE, stroke: "#3F4923", strokeWidth: 2.6 };

// Ibid, the lexicographer. A tortoise whose shell is an open dictionary, left
// face-down to keep someone's place.
//
// His colours are SVG attributes, not CSS, because the share card (pages/api/card)
// draws him without a stylesheet. The CSS only handles moods and movement.
//
// mood: "idle" | "unimpressed" | "asleep" | "hiding"
export default function Ibid({ mood = "idle", className = "" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 220"
      className={`${styles.ibid} ${styles[mood]} ${className}`}
      aria-hidden="true"
    >
      <ellipse cx="172" cy="204" rx="112" ry="8" fill="#000" opacity="0.22" />

      <g className={styles.limbs}>
        <path d="M252 172 Q276 174 284 190 Q264 192 246 184 Z" fill="#78884A" />
        <path d="M212 160 h34 v34 q0 9 -9 9 h-22 q-9 0 -9 -9 z" fill="#78884A" />
        <path d="M112 160 h34 v34 q0 9 -9 9 h-24 q-9 0 -9 -9 z" fill="#8D9E5A" />
        <path d="M112 202 v-7 M121 203 v-7 M221 202 v-7 M230 203 v-7" {...CREASE} />
      </g>

      <g className={styles.head}>
        <path d="M142 160 C112 164 100 142 84 112" stroke="#8D9E5A" strokeWidth="32" strokeLinecap="round" fill="none" />
        <path d="M91 146 q9 -1 16 -9 M102 158 q9 -3 13 -11 M82 131 q9 0 16 -7" {...CREASE} />
        <path d="M32 98 C28 66 52 48 76 50 C104 52 114 74 108 96 C103 118 84 126 62 125 C46 124 34 116 32 98 Z" fill="#9CAD66" />
        <path d="M39 111 q12 -6 24 -1" {...MOUTH} />
        <path d="M36 98 l2 3 M44 98 l-1 3" {...CREASE} />

        <g>
          <circle cx="50" cy="80" r="11" fill="#FBFAF4" />
          <circle cx="80" cy="80" r="12" fill="#FBFAF4" />
          <g className={styles.pupils}>
            <circle cx="47" cy="83" r="4" fill="#1D1C1A" />
            <circle cx="76" cy="83" r="4.4" fill="#1D1C1A" />
          </g>
          <clipPath id="ibid-eyes">
            <circle cx="50" cy="80" r="11.5" />
            <circle cx="80" cy="80" r="12.5" />
          </clipPath>
          <g clipPath="url(#ibid-eyes)">
            <rect x="36" y="56" width="60" height="24" fill="#84954F" className={styles.lids} />
          </g>
        </g>
        <path d="M42 95 q8 5 16 0 M71 97 q9 5 18 0" {...CREASE} />
        <path d="M40 64 q9 -5 17 -1" {...BROW} />
        <path d="M70 62 q10 -5 20 1" {...BROW} className={styles.browRight} />

        <g fill="none" stroke="#1D1C1A" strokeWidth="2.6">
          <circle cx="50" cy="82" r="13.5" />
          <circle cx="80" cy="82" r="14.5" />
          <path d="M63.5 80 q1.5 -3 2.5 0 M94 79 L108 74" />
        </g>
      </g>

      <g className={styles.shell}>
        <path d="M179 50 C150 74 124 122 110 170 L250 170 C236 122 208 74 179 50 Z" fill="#F4F1E4" />
        <path
          d="M178 58 L126 169 M178 58 L142 169 M178 58 L158 169 M179 58 L172 169 M180 58 L188 169 M180 58 L203 169 M180 58 L219 169 M180 58 L235 169"
          stroke="#CFC9B2" strokeWidth="1.5" fill="none"
        />
        <path d="M172 44 C138 66 108 120 92 172 L108 176 C124 126 148 80 180 58 C210 80 236 126 252 176 L268 172 C252 120 220 66 187 44 Q179 38 172 44 Z" fill="#B23A2B" />
        <path d="M160 60 C134 84 114 126 103 164 M199 60 C225 84 246 126 257 164" stroke="#E3B34C" strokeWidth="2" fill="none" />
        <path d="M196 48 L236 14 L241 20 L203 55 Z" fill="#7FA0FF" />
        <path d="M236 14 L247 9 L241 20 Z" fill="#EBD3A7" />
        <path d="M243.5 11 L247 9 L245 13 Z" fill="#7FA0FF" />
        <path d="M181 58 C184 90 178 118 184 146 L189 138 L194 146 C189 118 192 90 187 63 Z" fill="#E3B34C" />
      </g>

      <g className={styles.zs} opacity="0">
        <text x="40" y="44" fontSize="20">z</text>
        <text x="24" y="28" fontSize="15">z</text>
      </g>
    </svg>
  );
}
