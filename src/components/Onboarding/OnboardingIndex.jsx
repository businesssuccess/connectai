import React, { useState, useEffect } from 'react';
import OnboardingWelcome from '../OnboardingBookends/Welcome';
import OnboardingResume from '../OnboardingBookends/Resume';
import OnboardingComplete from '../OnboardingBookends/Complete';
import AudienceSection from '../OnboardingSections/AudienceSection/AudienceSection';
import BuyerProfileSection from '../OnboardingSections/BuyerProfileSection/BuyerProfileSection';
import SuperPowersSection from '../OnboardingSections/SuperPowersSection/SuperPowersSection';
import VoiceSection from '../OnboardingSections/VoiceSection/VoiceSection';
import BucketsSection from '../OnboardingSections/BucketsSection/BucketsSection';
import { debugLog, readUserCookie, writeUserCookie } from '../../utils/auth';
import './Onboarding.css';

// Section order - MUST match cookie structure
const SECTIONS = [
  'audience',
  'buyerProfile',
  'superPowers',
  'voice',
  'buckets'
];

/**
 * Onboarding Orchestrator Component
 * Manages the complete onboarding flow with sections:
 * 1. Check for partial progress → Resume screen or Welcome
 * 2. Welcome screen
 * 3. Sections (Audience → Buyer Profile → Super Powers → Voice → Buckets)
 * 4. Completion screen
 * 5. Redirect to dashboard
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
  // Flow states: 'loading' | 'resume' | 'welcome' | 'sections' | 'completion'
  const [flowState, setFlowState] = useState('loading');
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  
  // Progress tracking for each section
  const [sectionProgress, setSectionProgress] = useState({
    audience: false,
    buyerProfile: false,
    superPowers: false,
    voice: false,
    buckets: false
  });

  // Track if completion webhook has been called
  const [completionWebhookCalled, setCompletionWebhookCalled] = useState(false);

  /**
   * Load progress from cookie on mount
   * Determine if user should see Resume, Welcome, Completion, or continue from sections
   */
  useEffect(() => {
    debugLog('=== Onboarding: Loading Progress ===');
    const cookie = readUserCookie();
    const progress = cookie?.onboardingProgress || {};
    
    // Check if any sections are complete
    const hasProgress = Object.values(progress).some(val => val === true);
    // Check if ALL sections are complete
    const allComplete = SECTIONS.every(section => progress[section] === true);
    
    if (allComplete) {
      // All sections complete - go directly to completion screen
      debugLog('All sections complete! Going to completion screen');
      setSectionProgress(progress);
      setFlowState('completion');
    } else if (hasProgress) {
      // Partial progress - show resume screen
      debugLog('Found partial progress:', progress);
      setSectionProgress(progress);
      
      // Find first incomplete section
      const nextIndex = SECTIONS.findIndex(s => !progress[s]);
      setCurrentSectionIndex(nextIndex >= 0 ? nextIndex : 0);
      
      setFlowState('resume');  // Show resume screen
    } else {
      debugLog('No progress found, starting fresh');
      setFlowState('welcome');  // Fresh start
    }
  }, []);

  /**
   * Handle Welcome screen "Let's Get Started" button
   */
  const handleWelcomeStart = () => {
    debugLog('=== Onboarding Started ===');
    debugLog('User:', userFirstName, userLastName, userEmail);
    setFlowState('sections');
    setCurrentSectionIndex(0);
  };

  /**
   * Handle Resume screen "Continue" button
   */
  const handleResumeContinue = () => {
    debugLog('=== Resuming Onboarding ===');
    setFlowState('sections');
  };

  /**
   * Handle Resume screen "Start Over" button
   */
  const handleResumeStartOver = () => {
    debugLog('=== Starting Over ===');
    
    // Clear all progress
    const clearedProgress = {
      audience: false,
      buyerProfile: false,
      superPowers: false,
      voice: false,
      buckets: false
    };
    setSectionProgress(clearedProgress);
    setCurrentSectionIndex(0);
    
    // Update cookie to clear progress
    writeUserCookie({ 
      onboardingProgress: clearedProgress,
      lastCompletedSection: null
    });
    
    setFlowState('welcome');
  };

  /**
   * Handle section completion
   * Called by each section component when user clicks "Next"
   */
  const handleSectionComplete = (data) => {
    const currentSection = SECTIONS[currentSectionIndex];
    
    debugLog('=== Section Completed ===');
    debugLog('Section:', currentSection);
    debugLog('Data:', data);
    
    // Update progress
    const newProgress = {
      ...sectionProgress,
      [currentSection]: true
    };
    setSectionProgress(newProgress);
    
    // Update cookie with progress
    writeUserCookie({ 
      onboardingProgress: newProgress,
      lastCompletedSection: currentSection
    });
    
    // Check if this was the last section
    if (currentSectionIndex < SECTIONS.length - 1) {
      // Move to next section
      debugLog('Moving to next section');
      setCurrentSectionIndex(currentSectionIndex + 1);
    } else {
      // All sections complete!
      debugLog('All sections complete - moving to completion');
      callCompletionWebhook();
      setFlowState('completion');
    }
  };

  /**
   * Handle back button in sections
   */
  const handleSectionBack = () => {
    debugLog('=== Going Back ===');
    
    if (currentSectionIndex > 0) {
      setCurrentSectionIndex(currentSectionIndex - 1);
    } else {
      // At first section, go back to welcome
      setFlowState('welcome');
    }
  };

  /**
   * Call completion webhook to mark onboarding as complete
   * This is called automatically when entering the completion screen
   */
  const callCompletionWebhook = async () => {
    if (completionWebhookCalled) {
      debugLog('Completion webhook already called, skipping');
      return;
    }

    debugLog('=== Calling Completion Webhook ===');
    debugLog('User:', userFirstName, userLastName, userEmail);
    
    try {
      const params = new URLSearchParams({
        email: userEmail,
        firstName: userFirstName,
        lastName: userLastName,
        permissionType: permissionType,
        onboardingComplete: 'true',
        timestamp: new Date().toISOString(),
      });

      const response = await fetch(
        `https://automation.connectingpieces.com/webhook/connect-ai-onboarding-complete?${params.toString()}`,
        { method: 'GET' }
      );

      if (!response.ok) {
        console.error('Completion webhook failed:', response.status);
      } else {
        debugLog('Completion webhook successful');
        setCompletionWebhookCalled(true);
      }
    } catch (error) {
      console.error('Error calling completion webhook:', error);
    }
  };

  /**
   * Fire completion webhook when entering completion screen
   */
  useEffect(() => {
    if (flowState === 'completion' && !completionWebhookCalled) {
      callCompletionWebhook();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flowState, completionWebhookCalled]);

  /**
   * Handle completion screen "Go to Dashboard" button
   */
  const handleCompletionContinue = () => {
    debugLog('=== User Clicked "Go to Dashboard" ===');
    
    // Webhook was already called when screen loaded
    // Just proceed to dashboard
    if (onComplete) {
      onComplete();
    }
  };

  // ===== RENDER DIFFERENT SCREENS BASED ON FLOW STATE =====

  /**
   * LOADING STATE
   */
  if (flowState === 'loading') {
    return (
      <div className="App">
        <div className="container">
          <h1>Loading...</h1>
        </div>
      </div>
    );
  }

  /**
   * RESUME SCREEN (Partial Progress)
   */
  if (flowState === 'resume') {
    return (
      <OnboardingResume
        progress={sectionProgress}
        userFirstName={userFirstName}
        onContinue={handleResumeContinue}
        onStartOver={handleResumeStartOver}
        logoUrl={logoUrl}
      />
    );
  }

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
   * SECTIONS
   */
  if (flowState === 'sections') {
    const currentSection = SECTIONS[currentSectionIndex];
    const progressText = `${currentSectionIndex + 1} of ${SECTIONS.length}`;

    // Render the appropriate section component
    switch (currentSection) {
      case 'audience':
        return (
          <AudienceSection
            mode="onboarding"
            userEmail={userEmail}
            userFirstName={userFirstName}
            logoUrl={logoUrl}
            onComplete={handleSectionComplete}
            onBack={currentSectionIndex > 0 ? handleSectionBack : null}
            showBackButton={false}
            progress={progressText}
          />
        );

      case 'buyerProfile':
        return (
          <BuyerProfileSection
            mode="onboarding"
            userEmail={userEmail}
            userFirstName={userFirstName}
            logoUrl={logoUrl}
            onComplete={handleSectionComplete}
            onBack={currentSectionIndex > 0 ? handleSectionBack : null}
            showBackButton={false}
            progress={progressText}
          />
        );

      case 'superPowers':
        return (
          <SuperPowersSection
            mode="onboarding"
            userEmail={userEmail}
            userFirstName={userFirstName}
            logoUrl={logoUrl}
            onComplete={handleSectionComplete}
            onBack={currentSectionIndex > 0 ? handleSectionBack : null}
            showBackButton={false}
            progress={progressText}
          />
        );

      case 'voice':
        return (
          <VoiceSection
            mode="onboarding"
            userEmail={userEmail}
            userFirstName={userFirstName}
            logoUrl={logoUrl}
            onComplete={handleSectionComplete}
            onBack={currentSectionIndex > 0 ? handleSectionBack : null}
            showBackButton={false}
            progress={progressText}
          />
        );

      case 'buckets':
        return (
          <BucketsSection
            mode="onboarding"
            userEmail={userEmail}
            userFirstName={userFirstName}
            logoUrl={logoUrl}
            onComplete={handleSectionComplete}
            onBack={currentSectionIndex > 0 ? handleSectionBack : null}
            showBackButton={false}
            progress={progressText}
          />
        );

      default:
        return (
          <div className="App">
            <div className="container">
              <h1>Unknown Section</h1>
              <p>Section "{currentSection}" not found.</p>
            </div>
          </div>
        );
    }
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
        redirectCountdown={null}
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