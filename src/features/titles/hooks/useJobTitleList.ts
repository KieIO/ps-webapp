import { useQuery, type UseQueryOptions } from '@tanstack/react-query';
import { titleApi } from '../api';
import type { JobTitleListFilters, JobTitleListResponse } from '../schemas/title.schema';

type JobTitleListQueryOptions = Omit<
  UseQueryOptions<JobTitleListResponse, Error>,
  'queryKey' | 'queryFn'
>;

export const useJobTitleList = (filters: JobTitleListFilters, options?: JobTitleListQueryOptions) =>
  useQuery({
    queryKey: ['job-titles', filters],
    queryFn: () => titleApi.getJobTitles(filters),
    staleTime: 30_000,
    ...options,
  });
