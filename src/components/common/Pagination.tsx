interface PaginationProps {
  page: number;
  totalPages: number;
  total?: number;
  limit?: number;
  onLimitChange?: (nextLimit: number) => void;
  itemLabel?: string;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({
  page,
  totalPages,
  total = 0,
  limit,
  onLimitChange,
  itemLabel = "items",
  onPageChange,
}: PaginationProps) {
  if (!totalPages || (totalPages <= 1 && !onLimitChange)) return null;

  const pages: number[] = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  for (let p = start; p <= end; p += 1) pages.push(p);

  return (
    <nav
      aria-label="Pagination"
      className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8EAE5] bg-white px-5 py-3.5"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-[#737A73] tabular-nums">
          Page {page} of {Math.max(1, totalPages)} {total ? `· ${total} ${itemLabel}` : ""}
        </span>
        {onLimitChange && (
          <select
            aria-label="Items per page"
            value={limit || 10}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="h-8 rounded-lg border border-[#E8EAE5] bg-[#F8F7F2] px-2 text-xs font-medium text-[#292D29] focus:border-[#244C3B] focus:outline-none"
          >
            {[10, 20, 50].map((sz) => (
              <option key={sz} value={sz}>
                {sz} / page
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="h-9 rounded-lg border border-[#E8EAE5] bg-white px-3 text-sm font-medium text-[#292D29] transition hover:border-[#244C3B] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            aria-current={p === page ? "page" : undefined}
            className={`h-9 min-w-9 rounded-lg border px-2.5 text-sm font-semibold transition ${
              p === page
                ? "border-[#244C3B] bg-[#244C3B] text-white"
                : "border-[#E8EAE5] bg-white text-[#292D29] hover:border-[#244C3B]"
            }`}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="h-9 rounded-lg border border-[#E8EAE5] bg-white px-3 text-sm font-medium text-[#292D29] transition hover:border-[#244C3B] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </nav>
  );
}
