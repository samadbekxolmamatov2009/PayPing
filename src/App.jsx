import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './context/AuthContext';
import { OrgProvider } from './context/OrgContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';

// Each page is its own chunk, fetched only when that route is actually
// visited. Keeps the initial load (and a background tab's resident memory,
// which is part of what browsers weigh when deciding which tab to discard
// under memory pressure) to roughly what the current page needs, instead of
// every library the whole app uses (charts, PDF/canvas rendering, form
// validation, ...) loading up front on something as simple as the login
// screen.
const Login = lazy(() => import('./pages/auth/Login'));
const Signup = lazy(() => import('./pages/auth/Signup'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const Onboarding = lazy(() => import('./pages/onboarding/Onboarding'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ClientsList = lazy(() => import('./pages/clients/ClientsList'));
const ClientDetail = lazy(() => import('./pages/clients/ClientDetail'));
const InvoicesList = lazy(() => import('./pages/invoices/InvoicesList'));
const InvoiceBuilder = lazy(() => import('./pages/invoices/InvoiceBuilder'));
const InvoiceEdit = lazy(() => import('./pages/invoices/InvoiceEdit'));
const InvoiceDetail = lazy(() => import('./pages/invoices/InvoiceDetail'));
const PaymentsList = lazy(() => import('./pages/payments/PaymentsList'));
const DebtTracker = lazy(() => import('./pages/debts/DebtTracker'));
const Reminders = lazy(() => import('./pages/reminders/Reminders'));
const Analytics = lazy(() => import('./pages/analytics/Analytics'));
const Settings = lazy(() => import('./pages/settings/Settings'));
const PublicInvoice = lazy(() => import('./pages/PublicInvoice'));
const NotFound = lazy(() => import('./pages/NotFound'));

function RedirectIfAuthed({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;
  return children;
}

function RouteFallback() {
  return <div className="flex h-screen items-center justify-center text-ink-muted">Yuklanmoqda...</div>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <OrgProvider>
          <Toaster richColors position="top-right" />
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/invoice/:token" element={<PublicInvoice />} />

              <Route path="/login" element={<RedirectIfAuthed><Login /></RedirectIfAuthed>} />
              <Route path="/signup" element={<RedirectIfAuthed><Signup /></RedirectIfAuthed>} />
              <Route path="/forgot-password" element={<RedirectIfAuthed><ForgotPassword /></RedirectIfAuthed>} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/onboarding" element={<Onboarding />} />

              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="/clients" element={<ClientsList />} />
                <Route path="/clients/:id" element={<ClientDetail />} />
                <Route path="/invoices" element={<InvoicesList />} />
                <Route path="/invoices/new" element={<InvoiceBuilder />} />
                <Route path="/invoices/:id/edit" element={<InvoiceEdit />} />
                <Route path="/invoices/:id" element={<InvoiceDetail />} />
                <Route path="/payments" element={<PaymentsList />} />
                <Route path="/debts" element={<DebtTracker />} />
                <Route path="/reminders" element={<Reminders />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/settings" element={<Settings />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </OrgProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
