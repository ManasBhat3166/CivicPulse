import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, MapPinned, ClipboardList, ChartNoAxesCombined, Landmark, LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const links = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/wards', label: 'Ward breakdown', icon: MapPinned },
  { to: '/grievances', label: 'Grievances', icon: ClipboardList },
  { to: '/analytics', label: 'Analytics', icon: ChartNoAxesCombined },
]
export default function AppLayout() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  return <div className="app-shell">
    {open && <button className="mobile-overlay" aria-label="Close navigation" onClick={() => setOpen(false)}/>}
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Landmark size={23}/></div><div><strong>CivicPulse</strong><small>Constituency operations</small></div><button className="mobile-close icon-btn" onClick={() => setOpen(false)} aria-label="Close navigation"><X size={20}/></button></div>
      <div className="workspace"><span className="workspace-dot"/><div><strong>Shivajinagar</strong><small>Pune, Maharashtra</small></div></div>
      <nav aria-label="Main navigation">{links.map(({ to, label, icon: Icon }) => <NavLink end={to === '/'} key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={19}/>{label}</NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="account"><div className="avatar">{user?.name.split(' ').slice(0, 2).map(n => n[0]).join('')}</div><div><strong>{user?.name}</strong><small>{user?.role.toLowerCase()}</small></div></div><button onClick={logout} className="nav-link logout"><LogOut size={19}/> Sign out</button></div>
    </aside>
    <div className="main-shell">
      <div className="topbar"><button className="mobile-toggle icon-btn" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={22}/></button><span className="topbar-title">Shivajinagar constituency</span><span className="demo-pill"><span/> Synthetic demonstration data</span></div>
      <main className="content"><Outlet/></main>
      <footer className="footer">CivicPulse · Assessment demo · Do not enter real citizen information.</footer>
    </div>
  </div>
}
