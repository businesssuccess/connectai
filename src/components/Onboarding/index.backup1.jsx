import React, { useState, useEffect } from 'react';
import OnboardingWelcome from '../OnboardingBookends/Welcome';
import OnboardingComplete from '../OnboardingBookends/Complete';
import { debugLog } from '../../utils/auth';
import './Onboarding.css';

/**
 * Onboarding Orchestrator Component
 * Manages the complete onboarding flow:
 * 1. Welcome screen
 * 2. Sections (1-5) - Currently skipped for testing
 * 3. Completion screen
 * 4. Redirect to dashboard
 */
export default function Onboarding({
  config,
  logoUrl,
  userEmail,
  userFirstName,
  userLastName,
  permissionType,
  emailConfirmed,
  onComplete
}) {
  // Flow state: 'welcome' | 'sections' | 'completion'
  const [flowState, setFlowState] = useState('welcome');
  
  // Collected data from all sections (will populate as we build sections)
  const [allSectionData, setAllSectionData] = useState({});
  
  // Completion screen countdown (optional)
  const [redirectCountdown, setRedirectCountdown] = useState(null);

  // Track if we've already called the completion webhook
  const [completionWebhookCalled, setCompletionWebhookCalled] = useState(false);

  /**
   * Handle Welcome screen "Let's Get Started" button
   */
  const handleWelcomeStart = () => {
    debugLog('=== Onboarding Started ===');
    debugLog('User:', userFirstName, userLastName, userEmail);
    
    // TODO: When we add sections, this will go to 'sections'
    // For now, skip directly to completion for testing
    setFlowState('completion');
    
    // NO countdown - user controls when to proceed
  };

  /**
   * Handle section completion
   * This will be called by each section component when it finishes
   */
  const handleSectionComplete = (sectionData) => {
    debugLog('=== Section Completed ===');
    debugLog('Section:', sectionData.sectionId);
    debugLog('Data:', sectionData.data);
    
    // Store section data
    setAllSectionData(prev => ({
      ...prev,
      [sectionData.sectionId]: sectionData.data
    }));
    
    // TODO: Move to next section or completion
    // For now, this won't be called since we're skipping sections
  };

  /**
   * Call completion webhook to mark user as having completed onboarding
   * This is called automatically when entering the completion screen
   */
  const callCompletionWebhook = async () => {
    if (completionWebhookCalled) {
      debugLog('Completion webhook already called, skipping');
      return;
    }

    debugLog('=== Calling Completion Webhook ===');
    debugLog('User:', userFirstName, userLastName, userEmail);
    debugLog('All section data:', allSectionData);
    
    // Call completion webhook to update Google Sheets (GET request to avoid CORS)
    try {
      const params = new URLSearchParams({
        email: userEmail,
        firstName: userFirstName,
        lastName: userLastName,
        permissionType: permissionType,
        onboardingComplete: 'true', // ← CRITICAL: Mark as completed
        timestamp: new Date().toISOString(),
        // When we add sections, we can include them as JSON string:
        // sections: JSON.stringify(allSectionData)
      });

      const response = await fetch(
        `https://automation.connectingpieces.com/webhook/connect-ai-onboarding-complete?${params.toString()}`,
        {
          method: 'GET',
          // No headers or body needed for GET
        }
      );

      if (!response.ok) {
        console.error('Completion webhook failed:', response.status);
        // Don't set flag - allow retry if user revisits
      } else {
        debugLog('Completion webhook successful');
        setCompletionWebhookCalled(true); // Mark as called
      }
    } catch (error) {
      console.error('Error calling completion webhook:', error);
      // Don't set flag - allow retry if user revisits
    }
  };

  /**
   * Fire completion webhook when entering completion screen
   */
  useEffect(() => {
    if (flowState === 'completion' && !completionWebhookCalled) {
      callCompletionWebhook();
    }
  }, [flowState, completionWebhookCalled]);

  /**
   * Handle completion screen "Go to Dashboard" button
   * Webhook already called on screen entry, so just redirect
   */
  const handleCompletionContinue = () => {
    debugLog('=== User Clicked "Go to Dashboard" ===');
    
    // Webhook was already called when screen loaded
    // Just proceed to dashboard
    if (onComplete) {
      onComplete();
    }
  };

  // COUNTDOWN REMOVED - User controls when to proceed
  // No auto-redirect, button only

  // ===== RENDER DIFFERENT SCREENS BASED ON FLOW STATE =====

  /**
   * WELCOME SCREEN
   */
  if (flowState === 'welcome') {
    return (
      <OnboardingWelcome
        config={config}
        userFirstName={userFirstName}
        onStart={handleWelcomeStart}
        logoUrl={logoUrl}
      />
    );
  }

  /**
   * SECTIONS (Currently skipped)
   * TODO: This is where we'll add section components one by one
   */
  if (flowState === 'sections') {
    return (
      <div className="App">
        <div className="container">
          <h1>Sections Coming Soon</h1>
          <p>This is where sections will go...</p>
          <button 
            onClick={() => setFlowState('completion')}
            className="button-next"
          >
            Skip to Completion (Testing)
          </button>
        </div>
      </div>
    );
  }

  /**
   * COMPLETION SCREEN
   */
  if (flowState === 'completion') {
    return (
      <OnboardingComplete
        config={config}
        userFirstName={userFirstName}
        onContinue={handleCompletionContinue}
        logoUrl={logoUrl}
        redirectCountdown={redirectCountdown}
      />
    );
  }

  // Fallback (should never reach here)
  return (
    <div className="App">
      <div className="container">
        <h1>Loading...</h1>
      </div>
    </div>
  );
}