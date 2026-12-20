import { useState } from 'react'
import { Search } from 'lucide-react'
import { useConstituency } from '../hooks/useConstituency'
import { ErrorState, Loading, PageHeader } from '../components/UI'
import { WardTable } from '../components/WardTable'

export default function Wards() {
  const query = useConstituency()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('code')
  if (query.isPending) return <Loading/>
  if (query.isError) return <ErrorState error={query.error} retry={() => query.refetch()}/>
  const wards = query.data.wards.filter(w => `${w.ward_name} ${w.ward_code}`.toLowerCase().includes(search.toLowerCase().trim()))
  wards.sort((a, b) => sort === 'outreach' ? b.outreach_percentage - a.outreach_percentage : sort === 'pending' ? b.pending - a.pending : a.ward_code.localeCompare(b.ward_code))
  return <><PageHeader title="Ward breakdown" subtitle="Review ward-level coverage, booth counts and issue resolution."/>
    <section className="panel"><div className="panel-heading"><div><h2>All wards</h2><p>{wards.length} ward(s) matching your filters</p></div></div><div className="filters"><div className="search-field"><Search size={18}/><input aria-label="Search wards" placeholder="Search ward name or code" value={search} onChange={e => setSearch(e.target.value)}/></div><select aria-label="Sort wards" value={sort} onChange={e => setSort(e.target.value)}><option value="code">Ward code</option><option value="outreach">Highest outreach</option><option value="pending">Most pending grievances</option></select></div><WardTable wards={wards}/></section></>
}
