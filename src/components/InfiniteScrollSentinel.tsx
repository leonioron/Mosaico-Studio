import React, { useEffect, useRef } from 'react';

interface InfiniteScrollSentinelProps {
  hasMore: boolean;
  isLoading: boolean;
  onLoadMore: () => void;
  visibleCount: number;
  totalCount: number;
}

export const InfiniteScrollSentinel: React.FC<InfiniteScrollSentinelProps> = ({
  hasMore,
  isLoading,
  onLoadMore,
  visibleCount,
  totalCount,
}) => {
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!hasMore || isLoading) return;
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore();
        }
      },
      { rootMargin: '120px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, isLoading, onLoadMore]);

  if (totalCount === 0) return null;

  return (
    <div ref={sentinelRef} className="pt-4 pb-2 flex flex-col items-center justify-center gap-2">
      {isLoading ? (
        <div
          className="surface-inset px-4 py-2.5 flex items-center gap-3"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-[#EE7800] loader-dot" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#1D78B8] loader-dot" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#16805A] loader-dot" />
          </div>
          <span className="text-xs font-bold text-[#4A4634]">
            Carregando mais itens...
          </span>
        </div>
      ) : hasMore ? (
        <button
          type="button"
          onClick={onLoadMore}
          className="btn-cushion px-4 text-xs"
        >
          <span className="font-mono-num">
            {visibleCount}/{totalCount}
          </span>
          <span>Carregar mais</span>
        </button>
      ) : (
        <p className="text-xs font-bold text-[#6C664C] font-mono-num">
          {totalCount} de {totalCount} itens exibidos
        </p>
      )}
    </div>
  );
};
