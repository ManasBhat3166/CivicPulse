import { Link } from 'react-router-dom'
import { ArrowRight, Landmark, MapPin } from 'lucide-react'
import { KpiCards } from '../components/KpiCards'
import { WardTable } from '../components/WardTable'
import { ErrorState, Loading, PageHeader, Progress } from '../components/UI'
import { useConstituency } from '../hooks/useConstituency'
import { number, percent } from '../utils/format'

export default function Dashboard() {
  const query = useConstituency()
  if (query.isPending) return <Loading/>
  if (query.isError) return <ErrorState error={query.error} retry={() => query.refetch()}/>
  const { profile, summary, wards } = query.data
  return <>
    <PageHeader title="Constituency overview" subtitle="Monitor operational performance and citizen service delivery."><Link className="btn secondary" to="/analytics">View analytics <ArrowRight size={17}/></Link></PageHeader>
    <section className="hero"><div className="hero-profile"><span className="hero-icon"><Landmark size={34}/></span><div><p className="hero-label">Constituency leadership</p><h2>{profile.leader_name}</h2><p><MapPin size={15}/> {profile.constituency_name}, {profile.district}, {profile.state}</p></div></div><div className="hero-stat"><span>Constituency outreach</span><strong>{percent(summary.outreach_percentage)}</strong><Progress value={summary.outreach_percentage}/><small>{number(summary.citizens_reached)} of {number(summary.total_voters)} voters reached</small></div></section>
    <KpiCards summary={summary}/>
    <section className="panel"><div className="panel-heading"><div><h2>Ward performance</h2><p>Compare outreach and grievance resolution across all wards.</p></div><Link to="/wards" className="text-link">All wards <ArrowRight size={15}/></Link></div><WardTable wards={wards}/></section>
  </>
}
