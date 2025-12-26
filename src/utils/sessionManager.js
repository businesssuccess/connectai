/**
 * Session Manager for Onboarding V2
 * 
 * Manages localStorage state for:
 * - Selected AI provider
 * - Window open/closed state
 * - Session ID and timeout
 * - Current section tracking
 */

const SESSION_KEYS = {
  SELECTED_AI: 'onboarding_v2_selectedAI',
  WINDOW_STATE: 'onboarding_v2_windowState',
  SESSION_ID: 'onboarding_v2_sessionId',
  LAST_ACTIVITY: 'onboarding_v2_lastActivity',
  CURRENT_SECTION: 'onboarding_v2_currentSection'
};

class SessionManager {
  constructor() {
    this.SESSION_TIMEOUT = 60 * 60 * 1000; // 60 minutes in milliseconds
    this.init();
  }
  
  /**
   * Initialize session manager
   * Check if session is still valid, reset if expired
   */
  init() {
    const lastActivity = this.getLastActivity();
    if (lastActivity && Date.now() - lastActivity > this.SESSION_TIMEOUT) {
      console.log('Session expired (60+ minutes), resetting...');
      this.resetSession();
    }
  }
  
  /**
   * Generate a unique session ID
   */
  generateSessionId() {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
  
  /**
   * Get or create session ID
   */
  getSessionId() {
    let sessionId = localStorage.getItem(SESSION_KEYS.SESSION_ID);
    if (!sessionId) {
      sessionId = this.generateSessionId();
      this.setSessionId(sessionId);
    }
    return sessionId;
  }
  
  /**
   * Set session ID
   */
  setSessionId(id) {
    localStorage.setItem(SESSION_KEYS.SESSION_ID, id);
  }
  
  /**
   * Update last activity timestamp
   * Call this on every user interaction
   */
  updateActivity() {
    localStorage.setItem(SESSION_KEYS.LAST_ACTIVITY, Date.now().toString());
  }
  
  /**
   * Get last activity timestamp
   */
  getLastActivity() {
    const activity = localStorage.getItem(SESSION_KEYS.LAST_ACTIVITY);
    return activity ? parseInt(activity) : null;
  }
  
  /**
   * Check if session is still valid
   */
  isSessionValid() {
    const lastActivity = this.getLastActivity();
    if (!lastActivity) return false;
    return (Date.now() - lastActivity) < this.SESSION_TIMEOUT;
  }
  
  /**
   * Get time until session expires (in minutes)
   */
  getTimeUntilExpiry() {
    const lastActivity = this.getLastActivity();
    if (!lastActivity) return 0;
    
    const elapsed = Date.now() - lastActivity;
    const remaining = this.SESSION_TIMEOUT - elapsed;
    return Math.max(0, Math.floor(remaining / (60 * 1000))); // Convert to minutes
  }
  
  // ===== AI PROVIDER MANAGEMENT =====
  
  /**
   * Get selected AI provider
   * Returns 'chatgpt' | 'claude' | 'gemini' | 'other' | null
   */
  getSelectedAI() {
    return localStorage.getItem(SESSION_KEYS.SELECTED_AI);
  }
  
  /**
   * Set selected AI provider
   */
  setSelectedAI(provider) {
    if (!['chatgpt', 'claude', 'gemini', 'other'].includes(provider)) {
      console.warn(`Invalid AI provider: ${provider}`);
      return;
    }
    localStorage.setItem(SESSION_KEYS.SELECTED_AI, provider);
    this.updateActivity();
  }
  
  /**
   * Clear selected AI
   */
  clearSelectedAI() {
    localStorage.removeItem(SESSION_KEYS.SELECTED_AI);
  }
  
  /**
   * Get AI provider display name
   */
  getProviderName(provider) {
    const names = {
      'chatgpt': 'ChatGPT',
      'claude': 'Claude',
      'gemini': 'Gemini',
      'other': 'your AI'
    };
    return names[provider] || 'your AI';
  }
  
  // ===== WINDOW STATE MANAGEMENT =====
  
  /**
   * Get window state
   * Returns { opened: boolean, provider: string, openedAt: string, lastOpenedSection: string, sessionId: string }
   */
  getWindowState() {
    const state = localStorage.getItem(SESSION_KEYS.WINDOW_STATE);
    if (!state) {
      return {
        opened: false,
        provider: null,
        openedAt: null,
        lastOpenedSection: null,
        sessionId: null
      };
    }
    
    try {
      return JSON.parse(state);
    } catch (e) {
      console.error('Failed to parse window state:', e);
      return {
        opened: false,
        provider: null,
        openedAt: null,
        lastOpenedSection: null,
        sessionId: null
      };
    }
  }
  
  /**
   * Set window state
   */
  setWindowState(opened, provider, section) {
    const state = {
      opened: opened,
      provider: provider,
      openedAt: new Date().toISOString(),
      lastOpenedSection: section,
      sessionId: this.getSessionId()
    };
    localStorage.setItem(SESSION_KEYS.WINDOW_STATE, JSON.stringify(state));
    this.updateActivity();
  }
  
  /**
   * Reset window state
   */
  resetWindowState() {
    localStorage.removeItem(SESSION_KEYS.WINDOW_STATE);
  }
  
  /**
   * Check if window should be opened
   * Logic:
   * - Never opened → open
   * - Different provider → open
   * - Same session & section → don't open (return to existing tab)
   * - Different section → can open (user is progressing)
   */
  shouldOpenWindow(provider, section) {
    const windowState = this.getWindowState();
    
    // Never opened → open
    if (!windowState.opened) {
      return true;
    }
    
    // Different provider → open new window
    if (windowState.provider !== provider) {
      return true;
    }
    
    // Check if window was opened in this session
    if (windowState.sessionId !== this.getSessionId()) {
      // Different session → reopen
      return true;
    }
    
    // Same session and provider
    // If same section → don't reopen (return to existing)
    if (windowState.lastOpenedSection === section) {
      return false;
    }
    
    // Different section → can reopen (but optional)
    // Let's NOT reopen to avoid too many windows
    return false;
  }
  
  /**
   * Get appropriate message for user
   * Returns object with title and instructions
   */
  getWindowMessage(provider, section, isFirstTime) {
    const providerName = this.getProviderName(provider);
    
    if (isFirstTime) {
      return {
        title: `✅ Prompt copied to your clipboard!`,
        instructions: [
          `Now go to your ${providerName} tab and:`,
          `Paste the prompt (Ctrl+V or Cmd+V)`,
          `Press Enter to send it`,
          `Copy ${providerName}'s full response`,
          `Come back here and paste it below ↓`
        ]
      };
    } else {
      return {
        title: `✅ Prompt re-copied!`,
        instructions: [
          `Go back to your ${providerName} tab (already open)`,
          `Paste the new prompt and get the response`,
          `Then paste it below`
        ]
      };
    }
  }
  
  // ===== SECTION TRACKING =====
  
  /**
   * Get current section
   */
  getCurrentSection() {
    return localStorage.getItem(SESSION_KEYS.CURRENT_SECTION);
  }
  
  /**
   * Set current section
   */
  setCurrentSection(section) {
    const validSections = ['audience', 'buyerProfile', 'superPowers', 'voice', 'buckets'];
    if (!validSections.includes(section)) {
      console.warn(`Invalid section: ${section}`);
      return;
    }
    localStorage.setItem(SESSION_KEYS.CURRENT_SECTION, section);
    this.updateActivity();
  }
  
  /**
   * Clear current section
   */
  clearCurrentSection() {
    localStorage.removeItem(SESSION_KEYS.CURRENT_SECTION);
  }
  
  // ===== RESET & CLEANUP =====
  
  /**
   * Reset entire session
   * Call this when:
   * - Session expires (60+ min)
   * - User clicks "Resume" from Resume screen
   * - User explicitly resets
   */
  resetSession() {
    console.log('Resetting session...');
    Object.values(SESSION_KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
    // Create new session ID
    this.setSessionId(this.generateSessionId());
    this.updateActivity();
  }
  
  /**
   * Soft reset - keep AI selection but reset window state
   * Call this when starting a new onboarding run
   */
  softReset() {
    this.resetWindowState();
    this.clearCurrentSection();
    this.updateActivity();
  }
  
  /**
   * Clear all onboarding data
   * Nuclear option - removes everything
   */
  clearAll() {
    Object.values(SESSION_KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
  }
  
  // ===== DEBUGGING & DIAGNOSTICS =====
  
  /**
   * Get full session state for debugging
   */
  getSessionState() {
    return {
      sessionId: this.getSessionId(),
      lastActivity: this.getLastActivity(),
      timeUntilExpiry: this.getTimeUntilExpiry(),
      isValid: this.isSessionValid(),
      selectedAI: this.getSelectedAI(),
      windowState: this.getWindowState(),
      currentSection: this.getCurrentSection()
    };
  }
  
  /**
   * Log session state to console
   */
  logState() {
    console.log('=== Session State ===');
    console.log(JSON.stringify(this.getSessionState(), null, 2));
  }
}

// Export singleton instance
export const sessionManager = new SessionManager();

// Also export class for testing
export { SessionManager };

// Export constants for external use
export { SESSION_KEYS };