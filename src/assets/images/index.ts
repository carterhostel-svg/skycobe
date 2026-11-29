// Images are imported (not referenced by "/src/assets/..." strings) so Vite bundles,
// hashes and serves them correctly in production builds, not just the dev server.
import heroResidence from './hero_student_residence_haven_1793064306511.jpg';
import roomSuite from './hostel_room_premium_suite_1793064306621.jpg';
import studyLounge from './hostel_study_lounge_hub_1793064307395.jpg';
import terrace from './hostel_terrace_exterior_1793064306957.jpg';
import campusQuad from './campus_quad_cover_1793064715898.jpg';
import studentAvatar from './student_alex_avatar_1793064702975.jpg';

export const IMAGES = {
  heroResidence,
  roomSuite,
  studyLounge,
  terrace,
  campusQuad,
  studentAvatar,
} as const;
