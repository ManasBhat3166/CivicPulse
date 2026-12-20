import { useState } from 'react'
import type { FormEvent } from 'react'
import { X, Save, AlertTriangle } from 'lucide-react'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import axios from 'axios'
import type { Category, GrievanceInput, Sentiment, Ward } from '../types'
import { categories, humanize, sentiments } from '../utils/format'
import { errorMessage, grievanceApi } from '../services/api'

const schema = z.object({
  citizen_name: z.string().trim().min(2, 'Enter at least 2 characters').max(150),
  mobile: z.string().regex(/^[0-9]{10}$/, 'Enter exactly 10 digits'),
  ward_id: z.number().int().positive('Select a ward'),
  issue_category: z.enum(['WATER_SUPPLY','ROAD_DAMAGE','ELECTRICITY','SANITATION','PUBLIC_HEALTH','PUBLIC_TRANSPORT','OTHER']),
  sentiment: z.enum(['POSITIVE','NEUTRAL','NEGATIVE']),
  notes: z.string().trim().max(1000, 'Maximum 1000 characters'),
})
type Fields = z.infer<typeof schema>
type Draft = { fields: Fields; attempt: GrievanceInput | null }
const emptyFields: Fields = { citizen_name: '', mobile: '', ward_id: 0, issue_category: 'WATER_SUPPLY', sentiment: 'NEUTRAL', notes: '' }
function loadDraft(key: string): Draft {
  try {
    const stored = localStorage.getItem(key)
    if (stored) {
      const parsed = JSON.parse(stored)
      if (parsed.fields && typeof parsed.fields.citizen_name === 'string') {
        return { fields: { ...emptyFields, ...parsed.fields }, attempt: parsed.attempt ?? null }
      }
    }
  } catch { /* invalid draft falls back to empty form */ }
  return { fields: emptyFields, attempt: null }
}

export default function GrievanceForm({ wards, userId, close }: { wards: Ward[]; userId: number; close: () => void }) {
  const key = `civicpulse.draft.${userId}`
  const [draft, setDraft] = useState<Draft>(() => loadDraft(key))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState('')
  const client = useQueryClient()
  const [storageError, setStorageError] = useState(false)
  const persist = (next: Draft): boolean => {
    setDraft(next)
    try { localStorage.setItem(key, JSON.stringify(next)); setStorageError(false); return true }
    catch { setStorageError(true); return false }
  }
  const mutation = useMutation({
    mutationFn: grievanceApi.create,
    onSuccess: result => {
      localStorage.removeItem(key)
      void client.invalidateQueries({ queryKey: ['grievances'] })
      void client.invalidateQueries({ queryKey: ['constituency'] })
      void client.invalidateQueries({ queryKey: ['analytics'] })
      toast.success(result.replayed ? 'Previous submission recovered. No duplicate created.' : 'Grievance registered successfully.')
      close()
    },
    onError: error => {
      setServerError(errorMessage(error))
      // These responses establish that the server rejected this request.
      if (axios.isAxiosError(error) && [400, 404, 403].includes(error.response?.status ?? 0)) {
        persist({ ...draft, attempt: null })
      }
    },
  })
  const locked = !!draft.attempt
  function setField<K extends keyof Fields>(name: K, value: Fields[K]) {
    persist({ ...draft, fields: { ...draft.fields, [name]: value } })
    setErrors(previous => ({ ...previous, [name]: '' }))
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    setServerError('')
    if (mutation.isPending) return
    if (draft.attempt) { mutation.mutate(draft.attempt); return }
    const result = schema.safeParse(draft.fields)
    if (!result.success) {
      setErrors(Object.fromEntries(result.error.issues.map(issue => [String(issue.path[0]), issue.message])))
      return
    }
    const attempt: GrievanceInput = {
      ...result.data, notes: result.data.notes || null, client_request_id: crypto.randomUUID(),
    }
    // Save the key and exact payload before issuing any network request.
    if (!persist({ fields: result.data, attempt })) {
      setServerError('Draft storage unavailable. Submission not sent; enable local storage and try again.')
      setDraft({ fields: result.data, attempt: null })
      return
    }
    mutation.mutate(attempt)
  }
  function discard() {
    if (draft.attempt && !window.confirm('A previous request may already have succeeded. Confirm only after checking the grievance tracker; discarding the retry ID can lead to a duplicate.')) return
    localStorage.removeItem(key)
    setDraft({ fields: emptyFields, attempt: null })
    setErrors({})
    setServerError('')
  }
  return <div className="modal-backdrop" onClick={event => { if (event.target === event.currentTarget && !mutation.isPending) close() }}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="form-title">
      <div className="modal-heading"><div><h2 id="form-title">Register grievance</h2><p>Record a new citizen service request.</p></div><button aria-label="Close form" className="icon-btn" disabled={mutation.isPending} onClick={close}><X size={22}/></button></div>
      <div className="modal-body">
        <div className="notice"><AlertTriangle size={17}/> Assessment demo: enter fictional citizen details only.</div>
        {locked && <div className="notice"><AlertTriangle size={18}/> A submission attempt is saved. Retry sends exactly the same request ID and payload, even after a refresh.</div>}
        {storageError && <p className="field-error" role="alert">Draft storage is unavailable.</p>}
        <form onSubmit={submit} noValidate>
          <fieldset disabled={locked || mutation.isPending}>
            <div className="form-grid">
              <div><label htmlFor="citizen">Citizen name *</label><input id="citizen" maxLength={150} value={draft.fields.citizen_name} onChange={e => setField('citizen_name', e.target.value)} placeholder="Demo Citizen" autoComplete="off"/>{errors.citizen_name && <small className="field-error">{errors.citizen_name}</small>}</div>
              <div><label htmlFor="mobile">Mobile number *</label><input id="mobile" inputMode="numeric" maxLength={10} value={draft.fields.mobile} onChange={e => setField('mobile', e.target.value)} placeholder="0000000000" autoComplete="off"/>{errors.mobile && <small className="field-error">{errors.mobile}</small>}</div>
              <div><label htmlFor="ward">Ward *</label><select id="ward" value={draft.fields.ward_id} onChange={e => setField('ward_id', Number(e.target.value))}><option value={0}>Select a ward</option>{wards.map(w => <option key={w.id} value={w.id}>{w.ward_name}</option>)}</select>{errors.ward_id && <small className="field-error">{errors.ward_id}</small>}</div>
              <div><label htmlFor="category">Issue category *</label><select id="category" value={draft.fields.issue_category} onChange={e => setField('issue_category', e.target.value as Category)}>{categories.map(c => <option key={c} value={c}>{humanize(c)}</option>)}</select>{errors.issue_category && <small className="field-error">{errors.issue_category}</small>}</div>
            </div>
            <label htmlFor="sentiment">Sentiment *</label><select id="sentiment" value={draft.fields.sentiment} onChange={e => setField('sentiment', e.target.value as Sentiment)}>{sentiments.map(s => <option key={s} value={s}>{humanize(s)}</option>)}</select>
            <label htmlFor="notes">Notes</label><textarea id="notes" rows={4} maxLength={1000} value={draft.fields.notes} onChange={e => setField('notes', e.target.value)} placeholder="Describe the issue…"/><small className="muted">{draft.fields.notes.length}/1000</small>{errors.notes && <small className="field-error">{errors.notes}</small>}
          </fieldset>
          {serverError && <p className="field-error" role="alert">{serverError}</p>}
          <div className="draft-info"><Save size={16}/>{storageError ? 'Draft not saved' : 'Draft automatically saved on this device'}</div>
          <div className="modal-actions"><button className="btn secondary" type="button" onClick={discard} disabled={mutation.isPending}>Discard draft</button><button className="btn primary" type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Submitting…' : locked ? 'Retry same request' : 'Register grievance'}</button></div>
        </form>
      </div>
    </section>
  </div>
}
