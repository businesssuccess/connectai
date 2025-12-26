// Import panel components
import HomePanel from '../components/Panels/HomePanel';
import ProfilePanel from '../components/Panels/ProfilePanel';
import CalendarPanel from '../components/Panels/CalendarPanel';
import MicroProblemsPanel from '../components/Panels/MicroProblemsPanel';
import LeadMagnetsPanel from '../components/Panels/LeadMagnetsPanel';
import OffersPanel from '../components/Panels/OffersPanel';
import ClientAttractionPanel from '../components/Panels/ClientAttractionPanel';
import ExpertEventPanel from '../components/Panels/ExpertEventPanel';
import ExpertCoursePanel from '../components/Panels/ExpertCoursePanel';
import FunnelsPanel from '../components/Panels/FunnelsPanel';
import UsersPanel from '../components/Panels/UsersPanel';


// ===== Panel Registry =====
// This is where you add/remove panels. Each panel is self-contained.
export const PANEL_REGISTRY = {
  profile: {
    id: 'profile',
    label: 'Your Profile',
    icon: '👤',
    component: ProfilePanel,
    order: 1,
    path: '/profile'
    // No group - top level
  },
  home: {
    id: 'home',
    label: 'Home',
    icon: '🏠',
    component: HomePanel,
    order: 2,
    path: '/home'
    // No group - top level
  },
  calendar: {
    id: 'calendar',
    label: 'Calendar',
    icon: '📅',
    component: CalendarPanel,
    order: 3,
    path: '/calendar'
    // No group - top level
  },
  microProblems: {
    id: 'microProblems',
    label: 'Generate Content',
    icon: '✨',
    component: MicroProblemsPanel,
    order: 4,
    path: '/micro-problems'
    // No group - top level
  },
  leadMagnets: {
    id: 'leadMagnets',
    label: 'Lead Magnets',
    icon: '🧲',
    component: LeadMagnetsPanel,
    order: 5,
    path: '/lead-magnets',
    group: 'Assets'
  },
  offers: {
    id: 'offers',
    label: 'Offers',
    icon: '💎',
    component: OffersPanel,
    order: 6,
    path: '/offers',
    group: 'Assets'
  },
  funnels: {
    id: 'funnels',
    label: 'Funnels & Pages',
    icon: '📄',
    component: FunnelsPanel,
    order: 7,
    path: '/funnels',
    group: 'Assets'
  },
  clientAttraction: {
    id: 'clientAttraction',
    label: 'Group Expert',
    icon: '👥',
    component: ClientAttractionPanel,
    order: 8,
    path: '/group-expert',
    group: 'Program'
  },
  expertEvent: {
    id: 'expertEvent',
    label: 'Expert Event',
    icon: '🎯',
    component: ExpertEventPanel,
    order: 9,
    path: '/expert-event',
    group: 'Program'
  },
  expertCourse: {
    id: 'expertCourse',
    label: 'Expert Course',
    icon: '📚',
    component: ExpertCoursePanel,
    order: 10,
    path: '/expert-course',
    group: 'Program'
  },
  users: {
    id: 'users',
    label: 'Users',
    icon: '👥',
    component: UsersPanel,
    order: 11,
    path: '/users',
    group: 'Admin'
  }
};

// Get sorted panels array
export const getPanels = () => {
  return Object.values(PANEL_REGISTRY).sort((a, b) => a.order - b.order);
};

// Get panel by ID
export const getPanelById = (id) => {
  return PANEL_REGISTRY[id];
};

// ===== Panel Content Configuration =====
// Static content for each panel (intro text, bullets, etc.)
export const PANEL_CONTENT = {
  profile: {
    intro: "Manage the foundational details Connect AI uses to personalize every workflow. Keep your contact details, brand assets, and positioning statements up to date so your automations stay on-message.",
    bullets: [
      'Update personal and business information shared with downstream automations.',
      'Upload brand assets such as logos, color palettes, and tone-of-voice guidelines.',
      'Review onboarding answers to quickly make adjustments as your business evolves.'
    ]
  },
  calendar: {
    intro: "Your content calendar and daily to-dos from Connect AI. Plan, schedule, and track all your automated content campaigns in one place.",
    bullets: [
      'View your daily content calendar with AI-generated to-dos.',
      'Schedule and manage automated content across all channels.',
      'Track completion and performance of calendar activities.'
    ]
  },
  microProblems: {
    intro: "Identify and solve the small, specific problems your audience faces every day. These micro-problems become powerful lead magnets and content ideas.",
    bullets: [
      'Discover pain points your audience is actively searching for.',
      'Generate targeted lead magnets for each micro-problem.',
      'Track which problems resonate most with your ideal clients.'
    ]
  },
  leadMagnets: {
    intro: "Design irresistible lead magnets that plug directly into your automated nurture systems. Create templates, copy, and fulfillment logic for each magnet.",
    bullets: [
      'Create new lead magnet blueprints and map them to delivery automations.',
      'Track performance data once analytics integrations are connected.',
      'Collaborate with your team on positioning and messaging refinements.'
    ]
  },
  offers: {
    intro: "Manage your core offers and products. Define pricing, positioning, and automated sales sequences for each offer in your suite.",
    bullets: [
      'Create and manage your signature offers and products.',
      'Set up automated sales sequences and follow-up campaigns.',
      'Track conversion rates and optimize offer positioning.'
    ]
  },
  clientAttraction: {
    intro: "Centralize your visibility and prospecting playbooks. Launch AI-assisted outreach campaigns, manage group programs, and sync results to your CRM.",
    bullets: [
      'Launch AI-assisted outreach campaigns aligned with your ideal audience.',
      'Manage group coaching programs and cohorts.',
      'Monitor warm leads and handoffs as pipeline automations mature.'
    ]
  },
  expertEvent: {
    intro: "Plan, promote, and execute high-value expert events. From webinars to workshops, automate the entire attendee journey.",
    bullets: [
      'Create event landing pages and automated registration funnels.',
      'Schedule email sequences for attendee nurture and reminders.',
      'Generate post-event follow-up sequences automatically.'
    ]
  },
  expertCourse: {
    intro: "Build and launch online courses with automated onboarding, content delivery, and completion tracking.",
    bullets: [
      'Structure course modules and automated lesson delivery.',
      'Create enrollment funnels and onboarding sequences.',
      'Track student progress and trigger completion automations.'
    ]
  },
  funnels: {
    intro: "Design and deploy complete marketing funnels and landing pages. Connect AI helps you build high-converting page sequences without the complexity.",
    bullets: [
      'Build multi-step funnels with automated follow-up sequences.',
      'Create landing pages optimized for your ideal audience.',
      'Test variations and optimize conversion rates.'
    ]
  },
  users: {
    intro: "Manage all Connect AI users, permissions, and access levels. Monitor user activity and maintain platform security.",
    bullets: [
      'View and manage all registered users across the platform.',
      'Update user permissions and access levels in real-time.',
      'Monitor user activity, login history, and feature usage.',
      'Export user data and generate administrative reports.'
    ]
  }
};

// ===== Profile Panel Cards Configuration =====
export const PANEL_CARDS = {
  profile: [
    {
      id: 'audience',
      title: 'Your Audience',
      description: 'The core audience you serve',
      icon: '👥',
      onClick: true
    },
    {
      id: 'buyerProfile',
      title: 'Buyer Profile',
      description: 'Who your ideal buyer is and what motivates them',
      icon: '🎯',
      onClick: true
    },
    {
      id: 'superPowers',
      title: 'Your Super Powers',
      description: 'What makes you uniquely valuable',
      icon: '⚡',
      onClick: true
    },
    {
      id: 'voice',
      title: 'Your Voice',
      description: 'How you communicate and connect',
      icon: '🎤',
      onClick: true
    },
    {
      id: 'buckets',
      title: 'Your Buckets',
      description: 'Content pillars that guide everything you create',
      icon: '🪣',
      onClick: true
    },
    {
      id: 'microProblems',
      title: 'Micro Problems',
      description: 'View and edit your 25 micro-problems for each content bucket',
      icon: '🎯',
      onClick: true
    },
    {
      id: 'socialCalendar',
      title: 'Social Calendar',
      description: 'Receive daily content calendar to-dos from Connect AI',
      icon: '📅',
      hasToggle: true,
      toggleLabel: 'Daily Email'
    }
  ]
};