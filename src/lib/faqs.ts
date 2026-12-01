export type FaqCategory = 'Booking' | 'Payments' | 'Account' | 'Hosts';

export interface Faq {
  category: FaqCategory;
  q: string;
  a: string;
}

export const FAQ_CATEGORIES: FaqCategory[] = ['Booking', 'Payments', 'Account', 'Hosts'];

/** Shared by the Help center and the Support page. */
export const FAQS: Faq[] = [
  { category: 'Booking', q: 'How do I book a room?', a: 'Open a hostel, choose a room type and tap Reserve. Fill in your details, then pay securely with Mobile Money or card. Your booking appears under My bookings with a room voucher.' },
  { category: 'Booking', q: 'Are the hostels verified?', a: 'Listings are reviewed before they appear. Look for the verified badge on a hostel page.' },
  { category: 'Booking', q: 'Can I cancel a reservation?', a: 'Open My bookings and choose the reservation. Refund terms depend on the property, so check them before you pay. If you have already paid, contact support with your booking reference.' },
  { category: 'Booking', q: 'How do I see hostels near my campus?', a: 'Use the Explore map. Pick your campus, and the walking rings show 500 m and 1 km from campus.' },
  { category: 'Payments', q: 'What is included in the price I pay?', a: 'You pay the room price for the semester plus a GH₵350 utility deposit and a GH₵150 maintenance fee. The full total is shown before you confirm.' },
  { category: 'Payments', q: 'How do I pay?', a: 'Payments run through Paystack with Mobile Money or card. Castige never sees or stores your card or MoMo details.' },
  { category: 'Payments', q: 'What if my payment fails or I was charged but see no booking?', a: 'A reservation is only confirmed once Paystack confirms the payment. If money left your account but the booking is missing, wait a few minutes, then open Settings, Payments to find your payment reference and send it to us through the form on the Support page.' },
  { category: 'Payments', q: 'Will I get a receipt?', a: 'Yes. After every payment you get an email receipt and a notification in the app. You can also see all your payments under Settings, Payments.' },
  { category: 'Account', q: 'How do I change my name or phone number?', a: 'Open Settings, then Account. For your photo and campus details, use Edit profile.' },
  { category: 'Account', q: 'How do I change my password?', a: 'Open Settings, then Login & security. If you signed in with Google, manage your password through your Google account. If you cannot sign in, use "Forgot password" on the sign-in page.' },
  { category: 'Hosts', q: 'I am a hostel owner. How do I list my property?', a: 'Create a host account, then open the host portal to add your hostel, rooms, photos and prices.' },
];
