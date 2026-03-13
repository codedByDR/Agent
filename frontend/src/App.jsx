import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { NilaProvider } from './context/NilaContext'
import Navbar from './components/Shared/Navbar'
import NilaWidget from './components/Nila/NilaWidget'
import LoginPage from './components/Auth/LoginPage'
import EmployeeDashboard from './components/Dashboard/EmployeeDashboard'
import ApproverDashboard from './components/Dashboard/ApproverDashboard'
import RequestForm from './components/RequestForm/RequestForm'
import RequestRegister from './components/RequestRegister/RequestRegister'
import RequestDetail from './components/RequestDetail/RequestDetail'
import { useEffect, useState } from 'react'
import { getRequest } from './api/client'

function EditRequestPage() {
  const { id } = useParams()
  const [req, setReq] = useState(null)
  useEffect(() => {
    getRequest(id).then((r) => setReq(r.data))
  }, [id])
  if (!req) return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading…</div>
  return <RequestForm editRequest={req} />
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
      </div>
    )
  }
  return user ? children : <Navigate to="/login" replace />
}

function DashboardPage() {
  const { user } = useAuth()
  if (['approver', 'admin'].includes(user?.role)) return <ApproverDashboard />
  return <EmployeeDashboard />
}

function AppLayout({ children }) {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="pt-16">
        {children}
      </main>
      <NilaWidget />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <NilaProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <DashboardPage />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/requests"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <RequestRegister />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/requests/new"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <RequestForm />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/requests/:id"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <RequestDetail />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/requests/:id/edit"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <EditRequestPage />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </NilaProvider>
    </BrowserRouter>
  )
}
