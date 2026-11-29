import {
  CalendarCheck,
  Bell,
  History,
  Settings2,
  GraduationCap,
  HelpCircle,
  LifeBuoy,
  Info,
  FileText,
  Lock,
  type LucideIcon,
} from 'lucide-react';

export interface MoreLink {
  icon: LucideIcon;
  label: string;
  to: string;
}

export interface MoreLinkGroup {
  title: string;
  items: MoreLink[];
}

/** The "More" links from the Profile page. Shared by Profile and the long-press navigation sheet. */
export const MORE_LINK_GROUPS: MoreLinkGroup[] = [
  {
    title: 'Account',
    items: [
      { icon: CalendarCheck, label: 'My bookings', to: '/bookings' },
      { icon: Bell, label: 'Notifications', to: '/notifications' },
      { icon: History, label: 'Recently viewed', to: '/recently-viewed' },
      { icon: Settings2, label: 'Settings', to: '/settings' },
    ],
  },
  {
    title: 'Discover',
    items: [{ icon: GraduationCap, label: 'Campus guide', to: '/campus-guide' }],
  },
  {
    title: 'Help & legal',
    items: [
      { icon: HelpCircle, label: 'Help center', to: '/help' },
      { icon: LifeBuoy, label: 'Contact support', to: '/support' },
      { icon: Info, label: 'About Skycobe', to: '/about' },
      { icon: FileText, label: 'Terms of service', to: '/terms' },
      { icon: Lock, label: 'Privacy policy', to: '/privacy' },
    ],
  },
];
