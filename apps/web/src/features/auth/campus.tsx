export default function Campus() {
  return (
    <svg className="campus" viewBox="0 0 640 470" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#123840" />
          <stop offset="1" stopColor="#65958a" />
        </linearGradient>
        <pattern
          id="windows"
          width="36"
          height="60"
          patternUnits="userSpaceOnUse"
        >
          <path d="M9 48V23a9 9 0 0 1 18 0V48Z" fill="#20484a" />
          <path d="M18 15V48M10 28H26" stroke="#aec0a2" />
        </pattern>
        <g id="cedar">
          <path d="M0 0Q-36 -4 0 -136Q36 -4 0 0" fill="#0d343c" />
          <path d="M0 10V-104" stroke="#42665f" strokeWidth="2" />
        </g>
        <g id="wing">
          <path d="M0 240L30 200H250V240Z" fill="#184449" />
          <path d="M0 240H250V365H0Z" fill="#c6c8a8" />
          <path d="M0 240H250V365H0Z" fill="url(#windows)" />
          <path d="M0 240H250M0 300H250" stroke="#efe0b9" strokeWidth="6" />
        </g>
      </defs>
      <path fill="url(#sky)" d="M0 0H640V470H0Z" />
      <circle cx="427" cy="156" r="109" fill="#f4cb85" />
      <path d="M0 176Q86 125 239 204T640 146V400H0Z" fill="#47786e" />
      <path d="M0 213Q150 130 321 251T640 188V390H0Z" fill="#285959" />
      <path
        d="M103 82q10 -4 19 6q6 -11 18 -10M158 54q8 -3 14 4q6 -9 14 -8M510 98q10 -4 19 6q6 -11 18 -10"
        fill="none"
        stroke="#f7dfb2"
        strokeWidth="2"
      />
      <use href="#wing" x="-20" />
      <use href="#wing" transform="translate(660 0) scale(-1 1)" />
      <path d="M268 200V115H372V200" fill="#ead5ad" />
      <path
        d="M258 120Q258 75 310 53L320 17L330 53Q382 75 382 120"
        fill="#153f47"
      />
      <path
        d="M286 120Q288 70 320 49Q352 70 354 120M320 49V120"
        stroke="#57847c"
        fill="none"
        strokeWidth="3"
      />
      <path d="M255 120H385" stroke="#ffedc9" strokeWidth="8" />
      {[281, 306, 331, 356].map((x) => (
        <path key={x} d={`M${x} 173v-33a6 6 0 0 1 12 0v33`} fill="#245059" />
      ))}
      <path d="M199 229H441V367H199Z" fill="#234749" />
      <path d="M294 367V300a26 26 0 0 1 52 0V367Z" fill="#e1ac61" />
      {[205, 239, 273, 351, 385, 419].map((x) => (
        <g key={x}>
          <rect x={x} y="234" width="16" height="130" fill="#f4dfb6" />
          <path
            d={`M${x - 4} 242h24M${x - 4} 357h24`}
            stroke="#cbb993"
            strokeWidth="9"
          />
        </g>
      ))}
      <path d="M180 230L320 158L460 230V240H180Z" fill="#f6e3bc" />
      <path d="M211 222L320 168L429 222Z" fill="#b9ab89" />
      <circle cx="320" cy="201" r="15" fill="#fceac5" />
      <path
        d="M320 190V201L329 205"
        fill="none"
        stroke="#264849"
        strokeWidth="2"
      />
      <path d="M0 365H640V470H0Z" fill="#376459" />
      <path d="M290 366H350L520 470H120Z" fill="#d7c59f" />
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={185 - i * 8}
          y={364 + i * 7}
          width={270 + i * 16}
          height="5"
          fill="#f0ddba"
        />
      ))}
      {[35, 86, 146, 494, 554, 605].map((x, i) => (
        <use
          key={x}
          href="#cedar"
          transform={`translate(${x} 389) scale(${[1.9, 1.5, 1, 1, 1.5, 1.9][i]})`}
        />
      ))}
      <path
        d="M0 354Q63 336 121 397Q214 377 264 418L118 470H0ZM640 354Q577 336 519 397Q426 377 376 418L522 470H640Z"
        fill="#103840"
      />
    </svg>
  );
}
