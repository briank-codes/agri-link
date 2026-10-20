import type { Paginated } from "@/lib/types";
import { Button } from "@/components/ui/button";

type PaginationMeta = Paginated<unknown>["meta"];

export function Pagination({
  meta,
  onPageChange,
}: {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
}) {
  if (meta.totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
      <p className="text-sm text-gray-600">
        Page {meta.page} of {meta.totalPages}
      </p>
      <div className="flex gap-2">
        <Button
          variant="ghost"
          className="px-3 py-1.5"
          disabled={meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="ghost"
          className="px-3 py-1.5"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPageChange(meta.page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
