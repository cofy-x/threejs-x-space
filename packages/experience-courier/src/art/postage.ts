// The album, field collectibles and cancellation receipt share the same
// small engraved designs. Keep them independent of fonts loaded by the page.
const plates = [
  {
    name: "First Dispatch", place: "Sky Post Office", ink: "#a13a26", light: "#f2aa63",
    scene: `
      <path fill="currentColor" d="M46 133V68L83 93V149H46Z"/>
      <path fill="#fff1c3" d="M50 77H77V131H50Z"/>
      <path fill="currentColor" d="M40 80 54 59 62 39 70 59 85 80Z"/>
      <circle cx="63" cy="96" r="10" fill="currentColor"/>
      <path stroke="#ffedb9" stroke-width="2" d="M58 92 63 96 69 91"/>
      <path d="M63 53V32L78 37 63 41" stroke="currentColor" fill="currentColor"/>
      <path fill="currentColor" d="M57 148V108L110 66 162 110V148Z"/>
      <path fill="#fff1c3" d="M68 139V109L110 78 151 109V143Z"/>
      <path d="M57 112 110 69 164 112M81 138V106H139V138M110 80V139" stroke="currentColor" fill="none" stroke-width="4"/>
      <circle fill="currentColor" cx="110" cy="96" r="8"/>
      <path d="M94 148V126A16 16 0 0 1 126 126V148" fill="currentColor"/>
      <path d="M99 122L110 129 121 122M99 125V137H121V125" stroke="#ffedb9" fill="none" stroke-width="2"/>`,
  },
  {
    name: "Windflower", place: "Wind Garden", ink: "#206553", light: "#efb955",
    scene: `
      <path d="M60 147 80 80H120L140 147Z" fill="currentColor"/>
      <path d="M73 136 84 80H116L126 136Z" fill="#fff1c3"/>
      <path d="M70 84Q99 37 130 84ZM93 140V124A7 7 0 0 1 107 124V140" fill="currentColor"/>
      <path d="M70 109H130M57 119H143M62 106V118M137 106V118" stroke="currentColor" stroke-width="3"/>
      ${[0,90,180,270].map((a) => `
        <g transform="rotate(${a + 31} 100 86)" fill="currentColor">
          <path d="M98 87V28H114L110 73H102V87Z"/>
          <path stroke="#fff1c3" stroke-width="2" d="M103 33H110M103 42H110M103 52H109M103 62H108"/>
        </g>`).join("")}
      <circle cx="100" cy="86" r="7" stroke="#ffe7a2" stroke-width="2.5" fill="currentColor"/>`,
  },
  {
    name: "North Star", place: "Clockwork Observatory", ink: "#273e6e", light: "#daa463",
    scene: `
      <path d="M57 130V96A43 43 0 0 1 143 96V130Z" fill="currentColor"/>
      <path d="M67 91Q75 55 101 56Q83 61 81 91ZM109 64L114 92H123Z" fill="#fff1c3"/>
      <path d="M55 102H145M65 109V121M79 109V121M93 109V121M107 109V121M121 109V121M135 109V121" stroke="#fff1c3" stroke-width="3"/>
      <path d="M43 126H157V145H43Z" fill="currentColor"/>
      <g transform="rotate(-36 104 82)" fill="currentColor" stroke="#fff1c3" stroke-width="2">
        <path d="M100 76H166V91H100Z"/>
        <path d="M128 73H169V94H128ZM162 70H172V97H162Z"/>
      </g>
      <path d="M52 29 56 43 68 46 56 50 52 63 48 50 35 46 48 43ZM151 34 155 24 158 34 168 37 158 40 155 50 152 40 142 37Z" fill="currentColor"/>`,
  },
];

function postage({ name, ink, light, scene }: (typeof plates)[number], i: number) {
  const holes = (count: number, vertical: boolean) =>
    Array.from({ length: count }, (_, n) => [0, vertical ? 200 : 240].map((k) =>
      `<circle cx="${vertical ? k : n * 10}" cy="${vertical ? n * 10 : k}" r="3.1"/>`).join("")).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="480" viewBox="0 0 200 240" color="${ink}">
    <defs><mask id="edge"><rect width="200" height="240" fill="white"/><g fill="black">${holes(25,true)}${holes(21,false)}</g></mask>
    <clipPath id="plate"><rect x="18" y="18" width="164" height="150"/></clipPath></defs>
    <g mask="url(#edge)">
      <rect width="200" height="240" fill="#fff1c3"/>
      <path fill="none" stroke="${ink}" stroke-width="2.7" d="M11 11H189V229H11Z"/>
      <g clip-path="url(#plate)">
        <circle cx="${i === 0 ? 120 : 75}" cy="79" r="43" fill="${light}"/>
        <g stroke="${ink}" opacity=".36" stroke-width="1">${Array.from({ length: 34 }, (_, j) =>
          `<path d="M17 ${j * 4 + 19}h167"/>`).join("")}</g>
        <path fill="${light}" d="M0 134 36 95 42 103 73 77 87 103 96 91 120 110 167 79 209 124V203H0Z"/>
        <path fill="#fff1c3" d="M4 110 57 137 131 114 205 89V173H7Z"/>
        ${scene}
        <path fill="${ink}" d="M0 136C37 115 68 154 121 135Q178 114 202 104V174H0Z"/>
        <path fill="none" stroke="#fff1c3" stroke-width="1.6" d="M12 148Q34 135 80 147T192 126M7 157Q34 142 80 155T187 136"/>
      </g>
      <rect x="18" y="18" width="164" height="150" fill="none" stroke="${ink}" stroke-width="2"/>
      <rect x="17" y="174" width="166" height="32" fill="${ink}"/>
      <text x="100" y="196" text-anchor="middle" font-size="17" font-weight="bold" letter-spacing="1" fill="#fff1c3" font-family="serif">${name.toUpperCase()}</text>
      <text x="100" y="222" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle" letter-spacing="2" fill="${ink}">AIR POST · 0${i + 1}</text>
    </g></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
export const STAMP_ART = plates.map((p,i) => ({ name: p.name, place: p.place, url: postage(p,i) }));
