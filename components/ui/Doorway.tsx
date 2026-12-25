// Decorative nameplate art. Keep the same paint colour when the list reorders.
const paints = [
  ["#f1dfbe", "#387369", "#204c43"],
  ["#f6dece", "#ba5934", "#873d26"],
  ["#f4e7bc", "#cb8639", "#844924"],
  ["#dbe7dc", "#557589", "#304e5e"],
];

export function Doorway({ id }: { id: string }) {
  const tone =
    Array.from(id).reduce((n, c) => n + c.charCodeAt(0), 0) % paints.length;
  const [wall, paint, shadow] = paints[tone];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 104 116"
      width="104"
      height="116"
      fill="none"
    >
      <path fill={wall} d="M4 106V53a48 48 0 0 1 96 0v53Z" />
      <path
        d="M12 106h80M5 109h94"
        stroke="#a27851"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M26 103V53c0-22 22-20 26-30 4 10 26 8 26 30v50Z"
        fill="#fff2d9"
        stroke="#a67749"
        strokeWidth="2"
      />
      <path d="M31 102V54c0-17 16-16 21-24 5 8 21 7 21 24v48Z" fill={shadow} />
      <path fill={paint} d="M34 53q0-8 17-17v66H34zm36 0q0-8-17-17v66h17Z" />
      {[36, 55].map((x) => (
        <g key={x}>
          <path
            d={`M${x} 55h13v18h-13zm0 23h13v20h-13z`}
            stroke={shadow}
            strokeWidth="1.6"
          />
          <path d={`M${x + 2} 58h9m-9 23h9`} stroke="#ffebba" opacity=".52" />
          <circle cx={x === 36 ? 47 : 57} cy="70" r="2.25" fill="#ffcd76" />
        </g>
      ))}
      <path d="M23 103h58" stroke="#7f5335" strokeWidth="4" />
      <path
        d="M19 37q12 18 33 3 21 15 33-3"
        stroke="#b65c2c"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="1 4"
      />
      <path
        d="M19 35q12 18 33 3 21 15 33-3"
        stroke="#e89f2c"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="1 4"
      />
      <path
        d="M21 88Q15 74 20 62M21 90q0-14 9-20M20 85 9 75"
        stroke="#526238"
        strokeWidth="2"
      />
      <path
        fill="#5b7741"
        d="M20 76Q10 70 21 57q5 10-1 19m2 6q0-11 11-13-1 10-11 13m-4 1Q8 84 5 72q11 1 13 11"
      />
      <path fill="#b45933" d="M11 88h19l-4 16H15z" />
      <path stroke="#dd8853" strokeWidth="4" d="M9 88h22" />
      <path fill="#a64f30" d="M81 104c-10-6-6-15 0-18v-4h8v4q13 10 0 18z" />
      <path stroke="#f4cc86" strokeWidth="2" d="M77 94q8 3 16 0" />
    </svg>
  );
}
