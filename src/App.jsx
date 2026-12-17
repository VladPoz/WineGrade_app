import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { Layout } from './components/Layout'
import { RequireAuth } from './components/ui'
import AdminBookings from './pages/admin/AdminBookings'
import AdminDoor from './pages/admin/AdminDoor'
import AdminEventForm from './pages/admin/AdminEventForm'
import AdminEvents from './pages/admin/AdminEvents'
import AdminEventView from './pages/admin/AdminEventView'
import AdminLayout from './pages/admin/AdminLayout'
import AdminPayments from './pages/admin/AdminPayments'
import AdminPlans from './pages/admin/AdminPlans'
import AdminWineForm from './pages/admin/AdminWineForm'
import AdminWines from './pages/admin/AdminWines'
import { Login, Register } from './pages/Auth'
import Booking from './pages/Booking'
import BookingReceipt from './pages/BookingReceipt'
import Catalog from './pages/Catalog'
import EventDetail, { EventScan } from './pages/EventDetail'
import Events from './pages/Events'
import Home from './pages/Home'
import Profile from './pages/Profile'
import Tasting from './pages/Tasting'
import WineDetail from './pages/WineDetail'

function NotFound() {
  return (
    <main className="page page--narrow not-found">
      <p className="not-found__code">404</p>
      <h1 className="receipt__title">
        Эта бутылка <em>уже открыта</em>
      </h1>
      <p className="muted">Такой страницы нет. Возможно, ссылка устарела.</p>
      <div className="form-actions">
        <Link to="/" className="btn btn--primary">
          На главную
        </Link>
        <Link to="/wines" className="btn btn--ghost">
          В каталог
        </Link>
      </div>
    </main>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="wines" element={<Catalog />} />
            <Route path="wines/:id" element={<WineDetail />} />
            <Route path="events" element={<Events />} />
            <Route path="events/scan/:token" element={<EventScan />} />
            <Route path="events/:id" element={<EventDetail />} />
            <Route
              path="events/:id/book"
              element={
                <RequireAuth>
                  <Booking />
                </RequireAuth>
              }
            />
            <Route
              path="bookings/:id"
              element={
                <RequireAuth>
                  <BookingReceipt />
                </RequireAuth>
              }
            />
            <Route
              path="tasting/:token"
              element={
                <RequireAuth>
                  <Tasting />
                </RequireAuth>
              }
            />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route
              path="profile"
              element={
                <RequireAuth>
                  <Profile />
                </RequireAuth>
              }
            />
            <Route
              path="admin"
              element={
                <RequireAuth admin>
                  <AdminLayout />
                </RequireAuth>
              }
            >
              <Route index element={<Navigate to="events" replace />} />
              <Route path="events" element={<AdminEvents />} />
              <Route path="events/new" element={<AdminEventForm />} />
              <Route path="events/:id" element={<AdminEventView />} />
              <Route path="events/:id/edit" element={<AdminEventForm />} />
              <Route path="door" element={<AdminDoor />} />
              <Route path="bookings" element={<AdminBookings />} />
              <Route path="wines" element={<AdminWines />} />
              <Route path="wines/new" element={<AdminWineForm />} />
              <Route path="wines/:id/edit" element={<AdminWineForm />} />
              <Route path="plans" element={<AdminPlans />} />
              <Route path="payments" element={<AdminPayments />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
