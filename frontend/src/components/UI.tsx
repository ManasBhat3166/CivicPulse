import { CircleAlert, LoaderCircle, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { errorMessage } from '../services/api'

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <div className="loading-state" role="status"><LoaderCircle className="spin" size={24}/><span>{label}</span></div>
}
export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div className="error-state" role="alert"><CircleAlert size={22}/><div><strong>Unable to load data</strong><p>{errorMessage(error)}</p></div>{retry && <button className="btn secondary" onClick={retry}><RefreshCw size={16}/> Retry</button>}</div>
}
export function Empty({ message }: { message: string }) {
  return <div className="empty-state">{message}</div>
}
export function PageHeader({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) {
  return <header className="page-heading"><div><h1>{title}</h1><p>{subtitle}</p></div>{children}</header>
}
export function Progress({ value, color = 'teal' }: { value: number; color?: 'teal' | 'blue' }) {
  return <div className={`progress ${color}`} aria-label={`${value}%`}><div style={{ width: `${Math.min(100, Math.max(0, value))}%` }}/></div>
}
