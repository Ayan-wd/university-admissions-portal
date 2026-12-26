export default function Brand({ admin = false }: { admin?: boolean }) {
  return (
    <div className="brand">
      <svg
        width="37"
        height="40"
        viewBox="0 0 40 44"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path d="M3 4Q20 0 37 4V23Q36 34 20 42Q4 34 3 23Z" />
        <path d="M9 13L20 7L31 13ZM9 27H31M13 15V25M20 15V25M27 15V25M16 31L20 34L24 31" />
      </svg>
      <span>
        University Admissions<small>{admin ? "Admin" : "Agent"} portal</small>
      </span>
    </div>
  );
}
