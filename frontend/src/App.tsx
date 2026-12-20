import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider, useAuth } from './context/AuthContext'
import AppLayout from './layouts/AppLayout'
import { Loading } from './components/UI'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Wards from './pages/Wards'
import Analytics from './pages/Analytics'
import Grievances from './pages/Grievances'

function AppRoutes() {
  const { user, loading } = useAuth()
  if (loading) return <Loading label="Checking session…"/>
  return <Routes>
    <Route path="/login" element={<Login/>}/>
    <Route element={user ? <AppLayout/> : <Navigate to="/login" replace/>}>
      <Route index element={<Dashboard/>}/>
      <Route path="/wards" element={<Wards/>}/>
      <Route path="/grievances" element={<Grievances/>}/>
      <Route path="/analytics" element={<Analytics/>}/>
    </Route>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>
}

export default function App() {
  return <BrowserRouter><AuthProvider><AppRoutes/><Toaster richColors position="top-right"/></AuthProvider></BrowserRouter>
}
