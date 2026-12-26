export default function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  if (pages <= 1 && page === 1) return null;
  const start = Math.max(1, Math.min(page - 1, pages - 2));
  const numbers = Array.from(
    { length: Math.min(3, pages) },
    (_, i) => start + i,
  );
  function go(next: number) {
    if (next === page) return;
    onChange(next);
    window.scrollTo(0, 0);
  }
  return (
    <nav aria-label="Application pages" className="pagination">
      <button
        aria-label="Previous"
        disabled={page === 1}
        onClick={() => go(page - 1)}
      >
        <span>Previous</span>
      </button>
      {start > 1 && <span aria-hidden="true">…</span>}
      {numbers.map((n) => (
        <button
          key={n}
          aria-label={"Page " + n}
          aria-current={n === page ? "page" : undefined}
          onClick={() => go(n)}
        >
          {n}
        </button>
      ))}
      {start + 2 < pages && <span aria-hidden="true">…</span>}
      <button
        aria-label="Next"
        disabled={page >= pages}
        onClick={() => go(page + 1)}
      >
        <span>Next</span>
      </button>
    </nav>
  );
}
