import { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts'
import { useAnalytics, useConstituency } from '../hooks/useConstituency'
import { Empty, ErrorState, Loading, PageHeader, Progress } from '../components/UI'
import { KpiCards } from '../components/KpiCards'
import { humanize, percent } from '../utils/format'

const colors = ['#0f766e', '#e6aa4c', '#64748b']
export default function Analytics() {
  const [ward, setWard] = useState<number | undefined>()
  const constituency = useConstituency()
  const query = useAnalytics(ward)
  if (constituency.isError) return <ErrorState error={constituency.error} retry={() => constituency.refetch()}/>
  return <><PageHeader title="Analytics & reports" subtitle="Live summaries calculated from PostgreSQL records."><select aria-label="Analytics ward" value={ward ?? ''} onChange={e => setWard(e.target.value ? Number(e.target.value) : undefined)}><option value="">All wards</option>{constituency.data?.wards.map(w => <option key={w.id} value={w.id}>{w.ward_name}</option>)}</select></PageHeader>
    {query.isPending ? <Loading/> : query.isError ? <ErrorState error={query.error} retry={() => query.refetch()}/> : <>
      <KpiCards summary={query.data.summary}/>
      <div className="chart-grid">
        <section className="panel chart-panel"><div className="panel-heading"><div><h2>Grievance resolution</h2><p>Resolved versus pending</p></div></div>
          {query.data.summary.total_grievances === 0 ? <Empty message="No grievances recorded."/> : <div className="donut-wrap"><div className="donut"><ResponsiveContainer width="100%" height={220}><PieChart><Pie data={query.data.status_breakdown} dataKey="count" nameKey="status" innerRadius="65%" outerRadius="90%" paddingAngle={3}>{query.data.status_breakdown.map((s, i) => <Cell key={s.status} fill={colors[i]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer><div className="donut-center"><strong>{query.data.summary.total_grievances}</strong><small>Grievances</small></div></div><div className="legend">{query.data.status_breakdown.map((item, i) => <div key={item.status}><i style={{ background: colors[i] }}/><span>{humanize(item.status)}</span><strong>{item.count} · {percent(item.percentage)}</strong></div>)}</div></div>}
        </section>
        <section className="panel chart-panel"><div className="panel-heading"><div><h2>Citizen sentiment</h2><p>Distribution of recorded grievance sentiment</p></div></div><div className="sentiment-list">{query.data.sentiment_breakdown.map(item => <div key={item.sentiment}><div><span>{humanize(item.sentiment)}</span><strong>{item.count} · {percent(item.percentage)}</strong></div><div className="progress sentiment"><div style={{ width: item.percentage + '%', background: item.sentiment === 'POSITIVE' ? '#0f766e' : item.sentiment === 'NEGATIVE' ? '#c56a58' : '#64748b' }}/></div></div>)}</div></section>
        <section className="panel chart-panel"><div className="panel-heading"><div><h2>Issues by category</h2><p>Volume of recorded complaints</p></div></div>{query.data.issue_breakdown.length ? <div className="bar-chart"><ResponsiveContainer width="100%" height={290}><BarChart layout="vertical" data={query.data.issue_breakdown.map(i => ({ label: humanize(i.category), count: i.count }))} margin={{ left: 5, right: 16 }}><CartesianGrid strokeDasharray="3 3" horizontal={false}/><XAxis type="number" allowDecimals={false}/><YAxis type="category" dataKey="label" width={115} tick={{ fontSize: 11 }}/><Tooltip/><Bar dataKey="count" fill="#256b7b" radius={[0, 5, 5, 0]}/></BarChart></ResponsiveContainer></div> : <Empty message="No issue categories to report."/>}</section>
        <section className="panel chart-panel"><div className="panel-heading"><div><h2>Ward outreach</h2><p>Reached citizens as a share of total voters</p></div></div><div className="sentiment-list">{query.data.wards.map(w => <div key={w.id}><div><span>{w.ward_name}</span><strong>{percent(w.outreach_percentage)}</strong></div><Progress value={w.outreach_percentage}/></div>)}</div></section>
      </div>
      <section className="panel"><div className="panel-heading"><div><h2>Top ward issues</h2><p>Highest-volume ward and category combinations</p></div></div>{query.data.top_ward_issues.length ? <div className="table-scroll"><table><thead><tr><th>Ward</th><th>Issue category</th><th>Grievances</th></tr></thead><tbody>{query.data.top_ward_issues.map(item => <tr key={item.ward_name + item.category}><td>{item.ward_name}</td><td>{humanize(item.category)}</td><td>{item.count}</td></tr>)}</tbody></table></div> : <Empty message="No ward issues to report."/>}</section>
    </>}
  </>
}
