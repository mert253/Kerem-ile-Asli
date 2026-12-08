import './kayseri-saz.css';

export function KayseriSaz({ pluck }: { pluck: { string: number; id: number } | null }) {
  return <figure className="my-5 overflow-hidden rounded-lg border border-[#a38b5d]">
    <svg viewBox="85 28 355 212" role="img" aria-label="Kerem Kayseri’de bir ağacın altında bağdaş kurmuş, sazı kucağında oturuyor." className="block max-h-[30dvh] w-full bg-[#e6c387]" style={{ '--saz-stroke': `${pluck ? -6 - pluck.string * 4 : 0}deg` } as React.CSSProperties}>
      <path fill="#e6c387" d="M0 0h540v245H0z" />
      <circle cx="435" cy="54" r="29" fill="#f6db9f" />
      <path fill="#ab8870" d="M0 162l90-66 40 19 58-49 105 81 84-49 163 69v78H0z" />
      <path fill="#767a50" d="M0 184q113-39 226-13t314-2v76H0z" />
      <path fill="#98a071" d="M0 205q156-38 310-9t230 3v46H0z" />
      <ellipse cx="232" cy="218" rx="131" ry="12" fill="#525638" opacity=".5" />
      <path fill="#624933" d="M134 220q18-44 15-94l-15-44 16-9 15 38 26-53 13 11-25 65q-13 46 3 86l-20-10-29 12z" />
      <path d="M159 206q10-45 6-78" stroke="#957453" strokeWidth="4" fill="none" />
      <path fill="#3e5337" d="M47 86Q30 53 65 41q4-27 43-23 20-22 48-9 35-9 55 13 39-6 54 17 45 1 42 33-6 22-43 20-21 27-63 14-24 17-54 3-40 16-66-4-23 3-34-19z" />
      <path fill="#657449" d="M49 69q0-23 32-23 3-24 39-20 21-19 40-3 28-15 46 9 39-7 49 14 30 0 37 15-44-7-58 14-26-23-59-4-23-19-47-2-45-19-79 0z" />
      <path d="M208 195q-38 7-18 23 19 10 56-2 35 11 55 0 16-14-22-22z" fill="#303747" />
      <path d="M198 211q26-12 49 5m40-5q-22-12-43 4" fill="none" stroke="#647084" strokeWidth="3" />
      <path d="M222 138q-22 11-20 51l-4 18q42 9 80-2l-9-55-19-12z" fill="#485773" />
      <path d="M214 186q29 8 60-1" fill="none" stroke="#b48b59" strokeWidth="5" />
      <g>
        <path d="M224 135q-10-19-1-33 10-12 26-5l7 19 5 5-5 3q-2 16-17 15l-3 8-13-7z" fill="#c89970" />
        <path d="M218 132q-8-24 6-34 15-10 28 2l2 8-15-2-12 15-2 15z" fill="#382d2a" />
        <path d="M247 116l5-1" stroke="#392d29" strokeWidth="2" />
        <ellipse cx="252" cy="128" rx="3" ry="1.5" fill="#6b3b34" />
      </g>
      <g transform="rotate(-24 239 187)">
        <path d="M239 169q15 4 20 14h86v8h-86q-7 16-23 16-22-1-23-18 1-17 26-20z" fill="#9e6037" stroke="#563a2d" strokeWidth="2" />
        <path d="M239 175q13 3 18 12-5 13-19 14-18-1-18-13 0-11 19-13z" fill="#d9a65f" />
        {[185, 188, 190].map((y, index) => <path key={`${y}-${pluck?.id}`} className={pluck?.string === index ? 'saz-vibration' : undefined} d={`M233 ${y}h111`} stroke="#f4dfac" strokeWidth=".7" />)}
        <path d="M342 178v17m-7-17v16m-12-11v9m-15-9v9m-15-9v9" stroke="#63412d" strokeWidth="2" />
        <path key={pluck?.id} className={pluck ? 'saz-fret' : undefined} d="M286 190q-1-7 5-7h6q5 5 0 10z" fill="#c89970" />
      </g>
      <path d="M257 152q22 1 35 10l-4 9-28-7z" fill="#485773" />
      <g key={pluck?.id} className={pluck ? 'saz-strum' : undefined}>
        <path d="M218 148q-17 14-10 31l25 13 4-10-18-12 9-15z" fill="#536480" />
        <path d="M231 181q12 0 13 7l-5 6-9-5z" fill="#c89970" />
      </g>
    </svg>
    <figcaption className="flex flex-wrap items-center justify-between gap-2 bg-[#f3e5c9] px-4 py-2 text-sm text-[#463527]">
      <span>Kayseri · Kerem sazını senin vuruşlarınla çalar.</span>
    </figcaption>
  </figure>;
}
