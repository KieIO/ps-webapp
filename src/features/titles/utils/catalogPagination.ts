import type { ReactNode } from 'react';
import { PAGINATION } from '@/config/constants';

type ItemRender = (
  page: number,
  type: 'page' | 'prev' | 'next' | 'jump-prev' | 'jump-next',
  originalElement: ReactNode,
) => ReactNode;

/** Figma catalog list footer: size pill left, range + circular prev/next right. */
export function getCatalogPagination(entityLabel: string, className?: string) {
  const itemRender: ItemRender = (_page, type, originalElement) => {
    if (type === 'prev' || type === 'next') return originalElement;
    return null;
  };

  return {
    defaultPageSize: 10,
    showSizeChanger: {
      getPopupContainer: () => document.body,
    },
    pageSizeOptions: [...PAGINATION.PAGE_SIZE_OPTIONS],
    showQuickJumper: false,
    showTotal: (total: number, range: [number, number]) =>
      `${range[0]}-${range[1]} of ${total} ${entityLabel}`,
    itemRender,
    locale: {
      items_per_page: '/ page',
    },
    className,
  };
}
