/**
 * Access Control Configuration
 * 
 * Centralized access rules for all dashboard panels based on user permission type.
 * 
 * Access States:
 * - 'show': Panel is accessible
 * - 'locked': Panel is visible but locked (shows lock icon, opens modal on click)
 * - 'hide': Panel is completely hidden from sidebar
 */

// ===== ACCESS RULES BY PERMISSION TYPE =====
export const ACCESS_RULES = {
  // Admin - Full access to everything
  Admin: {
    profile: 'show',
    home: 'show',
    calendar: 'show',
    microProblems: 'show',
    leadMagnets: 'show',
    offers: 'show',
    funnels: 'show',
    clientAttraction: 'show',
    expertEvent: 'show',
    expertCourse: 'show',
    users: 'show'
  },

  // Connect - Full access (paid program)
  Connect: {
    profile: 'show',
    home: 'show',
    calendar: 'show',
    microProblems: 'show',
    leadMagnets: 'show',
    offers: 'show',
    funnels: 'show',
    clientAttraction: 'show',
    expertEvent: 'show',
    expertCourse: 'show',
    users: 'hide'
  },

  // ULB - Limited access, most features locked
  ULB: {
    profile: 'show',
    home: 'show',
    calendar: 'show',
    microProblems: 'show',
    leadMagnets: 'show',      // Assets group - locked
    offers: 'show',
    funnels: 'show',
    clientAttraction: 'show',  // Program group - locked
    expertEvent: 'show',
    expertCourse: 'show',
    users: 'hide'
  },

  // User - Basic access, content generation locked
  User: {
    profile: 'show',
    home: 'show',
    calendar: 'show',
    microProblems: 'show',     // Content locked
    leadMagnets: 'locked',
    offers: 'locked',
    funnels: 'locked',
    clientAttraction: 'locked',
    expertEvent: 'locked',
    expertCourse: 'locked',
    users: 'hide'
  },

  // Trial - Very limited, calendar hidden
  Trial: {
    profile: 'show',
    home: 'show',
    calendar: 'show',            // Completely hidden
    microProblems: 'show',
    leadMagnets: 'locked',
    offers: 'locked',
    funnels: 'locked',
    clientAttraction: 'locked',
    expertEvent: 'locked',
    expertCourse: 'locked',
    users: 'hide'
  },

  // Expired - Everything locked except profile/home
  Expired: {
    profile: 'hide',
    home: 'show',
    calendar: 'hide',
    microProblems: 'hide',
    leadMagnets: 'hide',
    offers: 'hide',
    funnels: 'hide',
    clientAttraction: 'hide',
    expertEvent: 'hide',
    expertCourse: 'hide',
    users: 'hide'
  }
};

// ===== LOCK MESSAGES BY GROUP =====
// Different messages shown when users click locked items in each group
export const LOCK_MESSAGES = {
  // For items in the "Assets" group (Lead Magnets, Offers, Funnels)
	Assets: {
	  title: 'Unlock Premium Marketing Assets',
	  message: 'These marketing assets live inside the Ultimate Launch Blueprint. They’re the tools that help you attract the right people, create offers that make sense, and build simple funnels that actually convert. To access them, continue your journey inside ULB.',
	  ctaText: 'Go to Ultimate Launch Blueprint',
	  ctaLink: 'https://www.ultimatelaunchblueprint.com/'
	},


  // For items in the "Program" group (Group Expert, Expert Event, Expert Course)
	Program: {
	  title: 'Unlock Expert Program Tools',
	  message: 'The Group Expert, Expert Event, and Expert Course tools are part of the full Ultimate Launch Blueprint experience. These are the tools that guide you from your first offer to running a complete expert business. You can access everything by heading to your ULB program portal.',
	  ctaText: 'Go to Ultimate Launch Blueprint',
	  ctaLink: 'https://www.ultimatelaunchblueprint.com/'
	},

  // For standalone items like Generate Content
  Content: {
    title: 'Unlock AI Content Generation',
    message: 'AI-powered content generation helps you create micro-problems and content ideas effortlessly. This feature is available with paid memberships.',
    ctaText: 'View Plans',
    ctaLink: 'https://connectingpieces.com/pricing'
  },

  // For Calendar (if locked)
  Calendar: {
    title: 'Unlock Content Calendar',
    message: 'Access to the automated content calendar and daily to-dos is available with paid memberships. Stay organized and never miss a content opportunity.',
    ctaText: 'Upgrade Now',
    ctaLink: 'https://connectingpieces.com/pricing'
  },

  // Default fallback
  Default: {
    title: 'Upgrade Your Account',
    message: 'This feature is available with a Connect membership. Upgrade today to unlock all premium features and grow your coaching business.',
    ctaText: 'View Upgrade Options',
    ctaLink: 'https://connectingpieces.com/pricing'
  }
};

// ===== HELPER FUNCTIONS =====

/**
 * Get access status for a specific panel and permission type
 * @param {string} permissionType - User's permission type (Admin, Connect, ULB, etc.)
 * @param {string} panelId - Panel identifier from panelsConfig
 * @returns {string} Access status: 'show', 'locked', or 'hide'
 */
export const getAccessStatus = (permissionType, panelId) => {
  // Check if permission type exists
  if (!ACCESS_RULES[permissionType]) {
    console.warn(`Unknown permission type: ${permissionType}, defaulting to 'Trial' rules`);
    return ACCESS_RULES.Trial?.[panelId] || 'hide';
  }

  // Get access status for this panel
  const status = ACCESS_RULES[permissionType][panelId];
  
  // Default to 'hide' if not specified
  return status || 'hide';
};

/**
 * Get lock message for a panel based on its group
 * @param {string} group - Panel group name (Assets, Program, etc.)
 * @param {string} panelId - Panel identifier (fallback for ungrouped items)
 * @returns {object} Lock message object with title, message, ctaText, ctaLink
 */
export const getLockMessage = (group, panelId) => {
  // Try to get message by group first
  if (group && LOCK_MESSAGES[group]) {
    return LOCK_MESSAGES[group];
  }

  // Fallback to panel-specific messages
  if (panelId === 'calendar') {
    return LOCK_MESSAGES.Calendar;
  }
  
  if (panelId === 'microProblems') {
    return LOCK_MESSAGES.Content;
  }

  // Default message
  return LOCK_MESSAGES.Default;
};

/**
 * Get all accessible panels for a permission type
 * @param {string} permissionType - User's permission type
 * @param {array} allPanels - Array of all panel objects from panelsConfig
 * @returns {array} Filtered array of accessible panels with access status
 */
export const getAccessiblePanels = (permissionType, allPanels) => {
  return allPanels
    .map(panel => ({
      ...panel,
      accessStatus: getAccessStatus(permissionType, panel.id),
      lockMessage: getLockMessage(panel.group, panel.id)
    }))
    .filter(panel => panel.accessStatus !== 'hide');  // Remove hidden panels
};

/**
 * Check if a user has access to a specific panel
 * @param {string} permissionType - User's permission type
 * @param {string} panelId - Panel identifier
 * @returns {boolean} True if user has access (not locked or hidden)
 */
export const hasAccess = (permissionType, panelId) => {
  const status = getAccessStatus(permissionType, panelId);
  return status === 'show';
};

// ===== FUTURE EXPANSION =====
// This structure makes it easy to add:
// - Time-based access (trial periods)
// - Feature flags
// - A/B testing variants
// - Usage-based limits
// - Custom overrides per user