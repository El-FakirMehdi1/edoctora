const symbols = {
  sujets: (
    <>
      <path d="M16 12h25l8 8v10m0 16v7H16zM41 12v9h8M12 17H8v42h33v-3M23 23h11M23 29h14M23 35h9M23 45h6" />
      <path className="rubis" d="m34 46 3-8 16-16a3.6 3.6 0 0 1 5 5L42 43zM49 26l5 5M37 38l5 5" />
    </>
  ),
  laboratoires: (
    <>
      <path d="M9 56h46v4H9zM17 46h26M30 46v10M18 56c-9-11-8-31 9-35m4 7c-9 1-15 10-10 18M24 19l7-5 8 11-7 5zM32 14l-3-4 5-3 3 4M34 29l3 5 5-4-3-5M12 24l4 4" />
      <path
        className="rubis"
        d="M42 35h12m-10 0v7l-7 10h21l-7-10v-7M41 46h13M45 29v.2M51 24v.2M54 30v.2"
      />
    </>
  ),
  formations: (
    <>
      <path d="m4 21 28-13 28 13-28 13zM15 27v12c9 6 23 6 33 0V27M8 24v16l-3 7h6l-3-7" />
      <path
        className="rubis"
        d="m18 46 34 3a5 5 0 0 1 0 10l-34-3a5 5 0 0 1 0-10Zm34 3c-5 0-5 10 0 10M33 48v9l4-2 4 3v-9M32 21l-24 3"
      />
    </>
  ),
  centres: (
    <>
      <path d="M5 23 32 9l27 14v4H5zm4 8h46M9 51h46v4H9zM5 55h54v5H5zM12 31v20m6 0V31m9 0v20m10 0V31m9 0v20m6 0V31" />
      <circle className="rubis" cx="32" cy="19" r="3" />
      <path className="rubis" d="M32 9V2h12l-2 3 2 3H32" />
    </>
  ),
}
export default function AcademicIcon({ type }: { type: keyof typeof symbols }) {
  return (
    <svg
      className="academic-icon"
      viewBox="0 0 64 64"
      width="60"
      height="60"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {symbols[type]}
    </svg>
  )
}
