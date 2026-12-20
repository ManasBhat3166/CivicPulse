import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { ArrowRight, Landmark, ShieldCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../services/api'

const schema = z.object({ email: z.string().trim().min(3, 'Enter your email').max(255), password: z.string().min(1, 'Enter your password').max(256) })
type LoginFields = z.infer<typeof schema>

export default function Login() {
  const { user, login } = useAuth()
  const [serverError, setServerError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFields>({ resolver: zodResolver(schema) })
  if (user) return <Navigate to="/" replace/>
  return <div className="login-layout">
    <section className="login-story"><div className="brand"><div className="brand-mark"><Landmark size={25}/></div><strong>CivicPulse</strong></div><div className="login-story-main"><span className="small-overline">SHIVAJINAGAR · PUNE</span><h1>Better visibility.<br/>Better civic response.</h1><p>Manage ward operations, monitor outreach and track citizen grievances from one secure workspace.</p><div className="login-art"><div><span>Ward coverage</span><div className="art-bars">{[35, 65, 48, 86, 72, 92, 54, 80].map((h, i) => <i key={i} style={{ height: h + '%' }}/>)}</div></div><div><h3>Citizen services</h3><div className="art-ring"/></div></div></div><p className="story-footer">Assessment demonstration · Synthetic records only</p></section>
    <section className="login-form-area"><div className="login-panel"><div className="mobile-login-brand"><Landmark size={26}/> CivicPulse</div><div className="login-icon"><ShieldCheck size={26}/></div><h1>Welcome back</h1><p className="muted">Sign in to your constituency workspace.</p>
      <form onSubmit={handleSubmit(async fields => { setServerError(''); try { await login(fields.email, fields.password) } catch (error) { setServerError(errorMessage(error)) } })}>
        <label htmlFor="email">Email address</label><input id="email" type="email" autoComplete="username" placeholder="coordinator@civicpulse.example" {...register('email')}/>{errors.email && <small className="field-error">{errors.email.message}</small>}
        <label htmlFor="password">Password</label><input id="password" type="password" autoComplete="current-password" placeholder="Enter your password" {...register('password')}/>{errors.password && <small className="field-error">{errors.password.message}</small>}
        {serverError && <p className="field-error" role="alert">{serverError}</p>}
        <button className="btn primary full" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'}<ArrowRight size={18}/></button>
      </form><p className="login-note">Use a seeded demo account. Never enter actual citizen data into this demonstration.</p>
    </div></section>
  </div>
}
