import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Plus, Search, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import { useDebounce } from '../hooks/useDebounce'
import { useConstituency } from '../hooks/useConstituency'
import { errorMessage, grievanceApi } from '../services/api'
import type { Grievance, Status } from '../types'
import { humanize, shortDate } from '../utils/format'
import { Empty, ErrorState, Loading, PageHeader } from '../components/UI'
import GrievanceForm from '../components/GrievanceForm'

const limit = 10

export default function Grievances() {
  const { user } = useAuth()
  const canWrite = user?.role === 'ADMIN' || user?.role === 'COORDINATOR'
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<Status | ''>('')
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [selected, setSelected] = useState<Grievance | null>(null)
  const ward = Number(params.get('ward')) || undefined
  const debounced = useDebounce(search)
  const constituency = useConstituency()
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ['grievances', debounced, ward, status, page, limit],
    queryFn: ({ signal }) => grievanceApi.list({ search: debounced || undefined, ward_id: ward, status: status || undefined, page, limit }, signal),
  })
  const update = useMutation({
    mutationFn: ({ id, status }: { id: number; status: Status }) => grievanceApi.update(id, status),
    onSuccess: async data => {
      if (selected?.id === data.id) setSelected(data)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['grievances'] }),
        queryClient.invalidateQueries({ queryKey: ['constituency'] }),
        queryClient.invalidateQueries({ queryKey: ['analytics'] }),
      ])
      toast.success(`Grievance marked ${humanize(data.status).toLowerCase()}.`)
    },
    onError: error => toast.error(errorMessage(error)),
  })
  function changeWard(value: string) { setParams(value ? { ward: value } : {}); setPage(1) }
  function reset() { setSearch(''); setStatus(''); changeWard(''); setPage(1) }

  return <>
    <PageHeader title="Citizen grievances" subtitle="Search, register and track resolution of local civic issues.">
      {canWrite && <button className="btn primary" onClick={() => setFormOpen(true)} disabled={!constituency.data}><Plus size={19}/> New grievance</button>}
    </PageHeader>
    {!canWrite && <div className="notice">Read-only access. Only administrators and field coordinators can create or update grievances.</div>}
    <section className="panel">
      <div className="panel-heading"><div><h2>Grievance register</h2><p>{query.data ? `${query.data.total} matching records` : 'Search and filter records'}</p></div></div>
      {constituency.isError && <ErrorState error={constituency.error} retry={() => constituency.refetch()}/>}
      <div className="filters grievance-filters">
        <div className="search-field"><Search size={18}/><input aria-label="Search citizen or ward" placeholder="Search citizen or ward…" maxLength={150} value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}/></div>
        <select aria-label="Filter by ward" value={ward ?? ''} onChange={e => changeWard(e.target.value)}><option value="">All wards</option>{constituency.data?.wards.map(w => <option key={w.id} value={w.id}>{w.ward_name}</option>)}</select>
        <select aria-label="Filter by status" value={status} onChange={e => { setStatus(e.target.value as Status | ''); setPage(1) }}><option value="">All statuses</option><option value="PENDING">Pending</option><option value="RESOLVED">Resolved</option></select>
        <button className="btn secondary" onClick={reset}><RotateCcw size={16}/> Reset</button>
      </div>
      {search !== debounced ? <Loading label="Searching…"/> : query.isPending ? <Loading/> : query.isError ? <ErrorState error={query.error} retry={() => query.refetch()}/> : <>
        {query.data.items.length ? <div className="table-scroll"><table><thead><tr><th>Citizen / ID</th><th>Ward</th><th>Issue</th><th>Sentiment</th><th>Created</th><th>Status</th><th><span className="sr-only">Details</span></th></tr></thead>
          <tbody>{query.data.items.map(g => <tr key={g.id}><td><strong>{g.citizen_name}</strong><small className="cell-sub">GR-{String(g.id).padStart(4, '0')}</small></td><td>{g.ward_name}</td><td>{humanize(g.issue_category)}</td><td><span className={`badge ${g.sentiment.toLowerCase()}`}>{humanize(g.sentiment)}</span></td><td>{shortDate(g.created_at)}</td><td>{canWrite ? <button className={`badge status-button ${g.status.toLowerCase()}`} title={g.status === 'PENDING' ? 'Mark resolved' : 'Reopen grievance'} disabled={update.isPending} onClick={() => update.mutate({ id: g.id, status: g.status === 'PENDING' ? 'RESOLVED' : 'PENDING' })}>{update.isPending && update.variables?.id === g.id ? 'Updating…' : humanize(g.status)}<span>↔</span></button> : <span className={`badge ${g.status.toLowerCase()}`}>{humanize(g.status)}</span>}</td><td><button className="text-link" onClick={() => setSelected(g)}>View</button></td></tr>)}</tbody>
        </table></div> : <Empty message="No matching grievances. Try a different filter."/>}
        <div className="pagination"><span>Showing {query.data.items.length ? (page - 1) * limit + 1 : 0}–{query.data.items.length ? (page - 1) * limit + query.data.items.length : 0} of {query.data.total}</span><div><button className="icon-btn" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={20}/></button><span>Page {page} of {Math.max(1, query.data.pages)}</span><button className="icon-btn" aria-label="Next page" disabled={page >= query.data.pages} onClick={() => setPage(p => p + 1)}><ChevronRight size={20}/></button></div></div>
      </>}
    </section>
    {formOpen && user && constituency.data && <GrievanceForm key={user.id} userId={user.id} wards={constituency.data.wards} close={() => setFormOpen(false)}/>}
    {selected && <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) setSelected(null) }}><section className="modal" role="dialog" aria-modal="true" aria-label="Grievance detail"><div className="modal-heading"><div><h2>Grievance GR-{String(selected.id).padStart(4, '0')}</h2><p>{selected.ward_name}</p></div><button className="btn secondary" onClick={() => setSelected(null)}>Close</button></div><div className="modal-body"><dl className="detail-list"><dt>Citizen</dt><dd>{selected.citizen_name}</dd><dt>Mobile</dt><dd>{selected.mobile}</dd><dt>Category</dt><dd>{humanize(selected.issue_category)}</dd><dt>Sentiment</dt><dd>{humanize(selected.sentiment)}</dd><dt>Status</dt><dd>{humanize(selected.status)}</dd><dt>Notes</dt><dd>{selected.notes || 'No notes recorded.'}</dd><dt>Created</dt><dd>{shortDate(selected.created_at)}</dd></dl></div></section></div>}
  </>
}
