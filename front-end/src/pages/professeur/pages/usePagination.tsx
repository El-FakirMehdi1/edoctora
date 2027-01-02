import { usePagination as usePages } from '@/components/usePagination'

export function usePagination<T>(rows: T[], filters: unknown[], size = 10) {
  const { pageRows, pagination } = usePages(rows, size, filters)
  return { items: pageRows, controls: pagination }
}
