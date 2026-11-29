import React from 'react';
import { StaticPage, StaticSection } from '../components/layout/StaticPage';

export const Terms: React.FC = () => (
  <StaticPage
    title="Terms of Service"
    updated="November 2026"
    intro="These terms explain how you may use Skycobe. Please read them before creating an account or making a reservation."
  >
    <StaticSection title="1. Using Skycobe">
      <p>Skycobe is a platform that lists hostels and lets students reserve rooms. You must provide accurate information and keep your account details secure. You are responsible for activity on your account.</p>
    </StaticSection>
    <StaticSection title="2. Listings and bookings">
      <p>Hostel details, prices and availability are supplied by property owners and may change. A reservation is an agreement between you and the property owner, subject to the owner's own rules and payment terms.</p>
    </StaticSection>
    <StaticSection title="3. Payments and cancellations">
      <p>Deposits and semester fees are shown before you confirm. Cancellation and refund terms depend on the property and are shown in your booking. Please review them before you pay.</p>
    </StaticSection>
    <StaticSection title="4. Acceptable use">
      <p>Do not post false listings or reviews, misuse other people's information, or attempt to disrupt the service. We may suspend accounts that break these rules.</p>
    </StaticSection>
    <StaticSection title="5. Liability">
      <p>We work to keep listings accurate but cannot guarantee every detail. To the extent permitted by law, Skycobe is not liable for losses arising from a stay or from a dispute between a student and a property owner.</p>
    </StaticSection>
    <StaticSection title="6. Changes">
      <p>We may update these terms from time to time. Continued use after an update means you accept the new terms.</p>
    </StaticSection>
  </StaticPage>
);
