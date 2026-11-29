import React, { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { AppProvider, useAppContext } from "./context/AppContext";
import { AppShell } from "./components/layout/AppShell";
import { Home } from "./pages/Home";
import { Explore } from "./pages/Explore";
import { Details } from "./pages/Details";
import { Saved } from "./pages/Saved";
import { Profile } from "./pages/Profile";
import { SignUp } from "./pages/SignUp";
import { VirtualTour } from "./pages/VirtualTour";
import { EditProfile } from "./pages/EditProfile";
import { Toast } from "./components/Toast";
import { Toaster } from "sonner";
import { ErrorBoundary } from "./ErrorBoundary";
import { AuthCallback } from "./components/AuthCallback";
import { RoleGuard } from "./components/guards/RoleGuard";
import { OWNER_ROLES } from "./types/roles";
import { ResetPassword } from './pages/ResetPassword';
import { PaymentCallback } from './pages/PaymentCallback';
import { Notifications } from "./pages/Notifications";
import { Settings } from "./pages/Settings";
import { Support } from "./pages/Support";
import { CampusGuide } from "./pages/CampusGuide";
import { SeeAll } from "./pages/SeeAll";
import { RecentlyViewedPage } from "./pages/RecentlyViewedPage";
import { PropertyReviews } from "./pages/PropertyReviews";
import { HostShell } from "./host/HostShell";
import { HostOverview } from "./host/HostOverview";
import { HostListings } from "./host/HostListings";
import { HostListingEditor } from "./host/HostListingEditor";
import { HostReservations } from "./host/HostReservations";
import { HostReviews } from "./host/HostReviews";
import { HostAccount } from "./host/HostAccount";
import { NotAuthorisedPage } from "./pages/NotAuthorisedPage";
import { Bookings } from "./pages/Bookings";
import { Help } from "./pages/Help";
import { About } from "./pages/About";
import { Terms } from "./pages/Terms";
import { Privacy } from "./pages/Privacy";
import { NotFound } from "./pages/NotFound";

import { WelcomeNotifier } from './components/WelcomeNotifier';

const AppContent: React.FC = () => {
  const { user, profileLoading } = useAppContext();
  const location = useLocation();

  useEffect(() => {
    // Scroll to top on route change
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div
      className="w-full min-h-screen bg-[var(--color-bg)] text-[var(--color-text-primary)] flex flex-col font-sans transition-colors duration-200"
    >
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: 'var(--color-surface)',
            color: 'var(--color-text-primary)',
            borderRadius: '14px',
            fontFamily: 'var(--font-sans)',
            boxShadow: 'var(--shadow-float-val)',
          },
        }}
      />
      <Toast />

      <Routes>
        {/* Core Hostel Finding & Booking Views */}
        <Route
          path="/"
          element={
            <AppShell>
              <Home />
            </AppShell>
          }
        />
        <Route
          path="/explore"
          element={
            <AppShell>
              <Explore />
            </AppShell>
          }
        />
        <Route
          path="/saved"
          element={
            <AppShell>
              <Saved />
            </AppShell>
          }
        />
        <Route
          path="/profile"
          element={
            <AppShell>
              <Profile />
            </AppShell>
          }
        />
        <Route
          path="/details"
          element={
            <AppShell>
              <Details />
            </AppShell>
          }
        />
        <Route
          path="/property/:id"
          element={
            <AppShell>
              <Details />
            </AppShell>
          }
        />
        <Route
          path="/virtual-tour"
          element={
            <AppShell>
              <VirtualTour />
            </AppShell>
          }
        />

        {/* Auth / Account Routes */}
        <Route path="/edit-profile" element={<EditProfile />} />
        <Route path="/login" element={<SignUp />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/payment/callback" element={<PaymentCallback />} />

        {/* Student account */}
        <Route path="/bookings" element={<AppShell><Bookings /></AppShell>} />
        <Route path="/notifications" element={<AppShell><Notifications /></AppShell>} />
        <Route path="/recently-viewed" element={<AppShell><RecentlyViewedPage /></AppShell>} />
        <Route path="/settings" element={<AppShell><Settings /></AppShell>} />

        {/* Discovery */}
        <Route path="/campus-guide" element={<AppShell><CampusGuide /></AppShell>} />
        <Route path="/see-all/:type" element={<AppShell><SeeAll /></AppShell>} />
        <Route path="/reviews/:propertyId" element={<AppShell><PropertyReviews /></AppShell>} />

        {/* Host side (hostel owners) */}
        <Route path="/host" element={<RoleGuard allowedRoles={OWNER_ROLES} redirectTo="/"><HostShell /></RoleGuard>}>
          <Route index element={<HostOverview />} />
          <Route path="listings" element={<HostListings />} />
          <Route path="listings/new" element={<HostListingEditor />} />
          <Route path="listings/:id/edit" element={<HostListingEditor />} />
          <Route path="reservations" element={<HostReservations />} />
          <Route path="reviews" element={<HostReviews />} />
          <Route path="account" element={<HostAccount />} />
        </Route>
        {/* Old URLs (still used by sign-in redirects) */}
        <Route path="/manager/*" element={<Navigate to="/host" replace />} />

        {/* Help & legal */}
        <Route path="/support" element={<AppShell><Support /></AppShell>} />
        <Route path="/help" element={<AppShell><Help /></AppShell>} />
        <Route path="/about" element={<AppShell><About /></AppShell>} />
        <Route path="/terms" element={<AppShell><Terms /></AppShell>} />
        <Route path="/privacy" element={<AppShell><Privacy /></AppShell>} />
        <Route path="/not-authorised" element={<NotAuthorisedPage />} />

        {/* Legacy URLs */}
        <Route path="/student/dashboard" element={<Navigate to="/" replace />} />
        <Route path="/see-all" element={<Navigate to="/see-all/featured" replace />} />
        <Route path="/messages" element={<Navigate to="/notifications" replace />} />
        <Route path="/price-alerts" element={<Navigate to="/saved" replace />} />
        <Route path="/referrals" element={<Navigate to="/profile" replace />} />
        <Route path="/opportunities" element={<Navigate to="/" replace />} />
        <Route path="/landing" element={<Navigate to="/" replace />} />

        {/* 404 */}
        <Route path="*" element={<AppShell><NotFound /></AppShell>} />
      </Routes>
    </div>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <ErrorBoundary>
          <WelcomeNotifier />
          <AppContent />
        </ErrorBoundary>
      </AppProvider>
    </BrowserRouter>
  );
}
