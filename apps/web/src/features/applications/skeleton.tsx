export default function Skeleton({ list = false }: { list?: boolean }) {
  return (
    <div role="status" className="motion-safe:animate-pulse">
      <span className="sr-only">
        {list ? "Loading applications" : "Loading application"}
      </span>
      {list ? (
        Array.from({ length: 6 }, (_, i) => (
          <div className="line" key={i} aria-hidden="true">
            {["w-4/5", "w-full", "w-3/4", "w-4/5", "w-3/4", "w-full"].map(
              (width, j) => (
                <div
                  key={j}
                  className={
                    width +
                    " rounded bg-slate-200 " +
                    (j === 3 || j === 5 ? " h-8" : " h-4")
                  }
                />
              ),
            )}
          </div>
        ))
      ) : (
        <div className="panel sheet" aria-hidden="true">
          <div className="mb-6 h-7 w-2/5 rounded bg-slate-200" />
          <div className="fields">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="h-12 rounded bg-slate-100" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
