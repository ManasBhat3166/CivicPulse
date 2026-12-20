import { UsersRound, MapPinned, ClipboardList, CircleCheck, RadioTower, Building2 } from 'lucide-react'
import type { Summary } from '../types'
import { number, percent } from '../utils/format'

export function KpiCards({ summary }: { summary: Summary }) {
  const items = [
    { label: 'Total voters', value: number(summary.total_voters), icon: UsersRound, accent: 'blue', detail: 'Across selected wards' },
    { label: 'Polling booths', value: number(summary.total_booths), icon: Building2, accent: 'violet', detail: `${summary.total_wards} wards` },
    { label: 'Outreach', value: percent(summary.outreach_percentage), icon: RadioTower, accent: 'teal', detail: `${number(summary.citizens_reached)} citizens reached` },
    { label: 'Grievances', value: number(summary.total_grievances), icon: ClipboardList, accent: 'amber', detail: `${number(summary.pending)} pending` },
    { label: 'Resolution rate', value: percent(summary.resolution_rate), icon: CircleCheck, accent: 'teal', detail: `${number(summary.resolved)} resolved` },
    { label: 'Wards', value: number(summary.total_wards), icon: MapPinned, accent: 'blue', detail: 'Operational coverage' },
  ]
  return <div className="kpi-grid">{items.map(({ label, value, icon: Icon, accent, detail }) =>
    <article className="kpi panel" key={label}><div className="kpi-top"><span>{label}</span><span className={`kpi-icon ${accent}`}><Icon size={20}/></span></div><strong>{value}</strong><small>{detail}</small></article>)}</div>
}
