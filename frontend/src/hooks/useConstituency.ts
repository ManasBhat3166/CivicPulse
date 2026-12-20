import { useQuery } from '@tanstack/react-query'
import { constituencyApi } from '../services/api'

export const useConstituency = () => useQuery({
  queryKey: ['constituency'],
  queryFn: ({ signal }) => constituencyApi.get(signal),
})
export const useAnalytics = (wardId?: number) => useQuery({
  queryKey: ['analytics', wardId],
  queryFn: ({ signal }) => constituencyApi.analytics(wardId, signal),
})
