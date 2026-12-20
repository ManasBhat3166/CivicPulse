import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import type { Ward } from '../types'
import { number, percent } from '../utils/format'
import { Progress, Empty } from './UI'

export function WardTable({ wards }: { wards: Ward[] }) {
  if (!wards.length) return <Empty message="No matching wards."/>
  return <div className="table-scroll"><table><thead><tr><th>Ward</th><th>Voters</th><th>Booths</th><th>Outreach</th><th>Pending issues</th><th>Resolution</th><th><span className="sr-only">Action</span></th></tr></thead>
    <tbody>{wards.map(w => <tr key={w.id}><td><strong>{w.ward_name}</strong><small className="cell-sub">{w.ward_code}</small></td><td>{number(w.total_voters)}</td><td>{number(w.total_booths)}</td><td><div className="metric-cell"><Progress value={w.outreach_percentage}/><span>{percent(w.outreach_percentage)}</span></div></td><td><span className={w.pending > 0 ? 'badge pending' : 'badge resolved'}>{w.pending}</span></td><td>{percent(w.resolution_rate)}</td><td><Link className="icon-btn" title={`View ${w.ward_name} grievances`} aria-label={`View ${w.ward_name} grievances`} to={`/grievances?ward=${w.id}`}><ArrowUpRight size={17}/></Link></td></tr>)}</tbody>
  </table></div>
}
