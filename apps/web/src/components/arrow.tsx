export default function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={
        back
          ? "inline-block align-middle rotate-180"
          : "inline-block align-middle"
      }
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 12h16m-7-7 7 7-7 7" />
    </svg>
  );
}
