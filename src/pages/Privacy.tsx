import React from 'react';
import { StaticPage, StaticSection } from '../components/layout/StaticPage';

export const Privacy: React.FC = () => (
  <StaticPage
    title="Privacy Policy"
    updated="November 2026"
    intro="This policy describes what information Castige collects, why we collect it and the choices you have."
  >
    <StaticSection title="Information we collect">
      <p>Account details you give us (name, email, phone, student ID), your bookings and saved hostels, and basic usage data that helps us improve the app. If you allow location access, we use it only to show hostels near you.</p>
    </StaticSection>
    <StaticSection title="How we use it">
      <p>To run your account, process reservations, show relevant hostels, send booking updates and keep the service secure.</p>
    </StaticSection>
    <StaticSection title="Sharing">
      <p>We share the details needed to complete a reservation with the property owner you book. We do not sell your personal information.</p>
    </StaticSection>
    <StaticSection title="Your choices">
      <p>You can edit your profile, turn off location access in your device settings, and ask us to delete your account and data at any time through Help & Support.</p>
    </StaticSection>
    <StaticSection title="Security">
      <p>We use industry-standard safeguards to protect your information, but no system is completely secure. Keep your password private.</p>
    </StaticSection>
  </StaticPage>
);
