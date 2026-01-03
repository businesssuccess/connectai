import React, { useState, useEffect } from 'react';
import SectionLayout from '../shared/SectionLayout';
import LoadingScreen from '../shared/LoadingScreen';
import AIProcessingScreen from '../shared/AIProcessingScreen';
import QuestionPreview from '../shared/QuestionPreview';
import AIPromptPopup from '../shared/AIPromptPopup';
import PasteScreen from '../shared/PasteScreen';
import JsonFieldEditor from '../shared/JsonFieldEditor';
import JsonFieldDisplay from '../shared/JsonFieldDisplay';
import { sessionManager } from '../../../utils/sessionManager';
import { getPrompt } from '../../../utils/aiPrompts';

/**
 * BuyerProfileSection Component - V2
 * 
 * Multi-step guided process with AI assistance
 * 
 * FLOW:
 * 1. Loading - Fetch existing data
 * 2. Welcome - Video + AI selection (ONCE)
 * 3. Q1 Preview → Popup → Paste → Save Q1
 * 4. Q2 Preview → Popup → Paste (2 fields) → Save Q2
 * 5. Q3 Preview → Popup → Paste → Save Q3
 * 6. Q4 Preview → Popup → Paste → Save Q4
 * 7. Processing - Send to n8n (wait for return)
 * 8. Review - Show results (edit mode only)
 * 
 * State Management:
 * - Answers stored in state as we go
 * - AI choice stored in sessionManager (persists)
 * - Each question: preview → popup → paste → next
 */

// AI Provider URLs
const AI_PROVIDER_URLS = {
  'chatgpt': 'https://chat.openai.com/',
  'claude': 'https://claude.ai/',
  'gemini': 'https://gemini.google.com/',
  'other': ''
};

export default function BuyerProfileSection({
  mode = 'onboarding',
  userEmail,
  userFirstName = 'User',
  logoUrl,
  onComplete,
  onBack,
  onSave,
  progress = null,
  showBackButton = false
}) {
  console.log('🚀 BuyerProfileSection V2 loaded');
  // Flow States:
  // 'loading' | 'welcome' | 
  // 'q1-preview' | 'q1-popup' | 'q1-paste' |
  // 'q2-preview' | 'q2-popup' | 'q2-paste' |
  // 'q3-preview' | 'q3-popup' | 'q3-paste' |
  // 'q4-preview' | 'q4-popup' | 'q4-paste' |
  // 'processing' | 'review'
  
  const [flowState, setFlowState] = useState('loading');
  
  
  // Ref to track if initial load has completed
  const hasLoadedRef = React.useRef(false);
  // Answers (for questions)
  const [answers, setAnswers] = useState({
    q1: '',
    q2_similar: '',
    q2_different: '',
    q3: '',
    q4: ''
  });
  
  // Supporting data
  const [audienceAnswer, setAudienceAnswer] = useState('');
  const [selectedAI, setSelectedAI] = useState('');
  
  // Review/Edit mode state
  const [buyerProfileData, setBuyerProfileData] = useState(null); // Full JSON from n8n
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedJson, setEditedJson] = useState(null);
  const [isJsonFormat, setIsJsonFormat] = useState(false);
  
  /**
   * LOAD DATA ON MOUNT
   */
  useEffect(() => {
    // Only load once
    if (hasLoadedRef.current) return;
    
    loadData();
  }, [userEmail]);
  
  
  /**
   * DEBUG: Log flowState changes
   */
  useEffect(() => {
    console.log('⚡ FlowState changed to:', flowState);
  }, [flowState]);
  /**
   * Load existing data
   */
  const loadData = async () => {
    if (!userEmail) {
      // Go to welcome if no email
      const savedAI = sessionManager.getSelectedAI();
      if (savedAI) {
        setSelectedAI(savedAI);
      }
      setFlowState('welcome');
      return;
    }
    
    setFlowState('loading');
    
    try {
      // 1. Get user profile (for Audience)
      const profileResponse = await fetch(
        `https://automation.connectingpieces.com/webhook/get-user-profile?email=${encodeURIComponent(userEmail)}`,
        { method: 'GET' }
      );
      
      if (profileResponse.ok) {
        const profileData = await profileResponse.json();
        const audience = Array.isArray(profileData) && profileData.length > 0
          ? profileData[0].Audience || ''
          : profileData.Audience || '';
        
        if (audience && audience !== 'PLACEHOLDER') {
          setAudienceAnswer(audience);
        }
      }
      
      // 2. Get buyer profile data
      const buyerResponse = await fetch(
        `https://automation.connectingpieces.com/webhook/connect-ai-buyer-profile-section-data?email=${encodeURIComponent(userEmail)}`,
        { method: 'GET' }
      );
      
      if (buyerResponse.ok) {
        const buyerData = await buyerResponse.json();
        const data = Array.isArray(buyerData) && buyerData.length > 0
          ? buyerData[0]
          : buyerData;
        
        // Check for BuyerProfileJSON (new format)
        const buyerProfileJSON = data.BuyerProfileJSON || data.buyerProfileJSON || '';
        
        if (buyerProfileJSON && buyerProfileJSON !== 'PLACEHOLDER') {
          try {
            const parsed = JSON.parse(buyerProfileJSON);
            
            // Check if it has the expected structure
            if (parsed.BuyerProfile || parsed.questions) {
              setIsJsonFormat(true);
              setBuyerProfileData(parsed);
              setEditedJson(parsed);
              
              // Pre-fill answers from questions if they exist (for Redo mode)
              if (parsed.questions) {
                setAnswers({
                  q1: parsed.questions.q1 || '',
                  q2_similar: parsed.questions.q2_similar || '',
                  q2_different: parsed.questions.q2_different || '',
                  q3: parsed.questions.q3 || '',
                  q4: parsed.questions.q4 || ''
                });
              }
              
              // If we have processed BuyerProfile data, go to review
              if (parsed.BuyerProfile && Object.keys(parsed.BuyerProfile).length > 0) {
                setFlowState('review');
              } else {
                // Has questions but no processed data - start from welcome
                const savedAI = sessionManager.getSelectedAI();
                if (savedAI) {
                  setSelectedAI(savedAI);
                }
                setFlowState('welcome');
              }
            } else {
              // Invalid format - start from welcome
              setFlowState('welcome');
            }
          } catch (e) {
            console.error('Error parsing BuyerProfileJSON:', e);
            setFlowState('welcome');
          }
        } else {
          // No existing data - start from welcome
          const savedAI = sessionManager.getSelectedAI();
          if (savedAI) {
            setSelectedAI(savedAI);
          }
          setFlowState('welcome');
        }
      } else {
        // Failed to load - start from welcome
        const savedAI = sessionManager.getSelectedAI();
        if (savedAI) {
          setSelectedAI(savedAI);
        }
        setFlowState('welcome');
      }
    } catch (error) {
      console.error('Error loading data:', error);
      // On error, start from welcome
      const savedAI = sessionManager.getSelectedAI();
      if (savedAI) {
        setSelectedAI(savedAI);
      }
      setFlowState('welcome');
    } finally {
      // Mark that initial load has completed
      hasLoadedRef.current = true;
    }
  };
  
  /**
   * WELCOME SCREEN HANDLERS
   */
  const handleAISelect = (provider) => {
    console.log('🎯 handleAISelect called:', provider);
    setSelectedAI(provider);
    sessionManager.setSelectedAI(provider);
    setFlowState('q1-preview');
    console.log('→ Set flowState to q1-preview');
  };
  
  const handleManualSelect = () => {
    setSelectedAI('');
    setFlowState('q1-preview');
  };
  
  /**
   * QUESTION PREVIEW HANDLERS
   */
  const handleAnswerWithAI = (questionNumber) => {
    setFlowState(`q${questionNumber}-popup`);
  };
  
  const handleFillManually = (questionNumber) => {
    // Skip popup, go straight to paste
    setFlowState(`q${questionNumber}-paste`);
  };
  
  /**
   * POPUP HANDLERS
   */
  const handlePopupConfirm = async (questionNumber) => {
    // Get the prompt
    const section = getSection(questionNumber);
    const variables = getVariables(questionNumber);
    const prompt = getPrompt(section, selectedAI, variables); // ✅ CORRECT ORDER: section, provider, vars
    
    // Copy to clipboard
    await navigator.clipboard.writeText(prompt);
    
    // Check if we should open window
    const shouldOpen = sessionManager.shouldOpenWindow(selectedAI, section);
    if (shouldOpen && selectedAI && selectedAI !== 'other') {
      const url = AI_PROVIDER_URLS[selectedAI];
      if (url) {
        window.open(url, '_blank');
        sessionManager.setWindowState(true, selectedAI, section);
      }
    }
    
    // Go to paste screen
    setFlowState(`q${questionNumber}-paste`);
  };
  
  const handlePopupCancel = (questionNumber) => {
    // Close popup, go back to preview
    setFlowState(`q${questionNumber}-preview`);
  };
  
  /**
   * PASTE SCREEN HANDLERS
   */
  const handlePasteSubmit = (questionNumber) => {
    // Validate answer
    if (questionNumber === 2) {
      // Q2 needs both fields
      if (!answers.q2_similar?.trim() || !answers.q2_different?.trim()) {
        alert('Please fill in both SIMILAR and DIFFERENT sections.');
        return;
      }
    } else {
      const key = `q${questionNumber}`;
      if (!answers[key]?.trim()) {
        alert('Please paste your answer before continuing.');
        return;
      }
    }
    
    // Go to next question or submit
    if (questionNumber < 4) {
      setFlowState(`q${questionNumber + 1}-preview`);
    } else {
      // Last question - submit all
      handleFinalSubmit();
    }
  };
  
  /**
   * FINAL SUBMISSION
   */
  const handleFinalSubmit = async () => {
    setFlowState('processing');
    
    try {
      // Build the complete structure to send
      const buyerProfileJSON = {
        sectionId: 'buyerProfile',
        version: '2.0',
        generatedAt: new Date().toISOString(),
        source: 'ai-assisted',
        aiProvider: selectedAI,
        sessionId: sessionManager.getSessionId(),
        questions: {
          q1: answers.q1,
          q2_similar: answers.q2_similar,
          q2_different: answers.q2_different,
          q3: answers.q3,
          q4: answers.q4
        },
        BuyerProfile: {} // Will be filled by n8n
      };
      
      const webhookUrl = mode === 'update'
        ? 'https://automation.connectingpieces.com/webhook/connect-ai-buyer-profile-section-update'
        : 'https://automation.connectingpieces.com/webhook/connect-ai-buyer-profile-section-save';
      
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: userEmail,
          firstName: userFirstName,
          mode: mode,
          guru: answers.q1,
          buyerProfileJSON: JSON.stringify(buyerProfileJSON),
          // Legacy support
          buyerProfile: JSON.stringify(answers)
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        
        // Parse the returned BuyerProfileJSON
        if (result.BuyerProfileJSON) {
          try {
            const parsed = JSON.parse(result.BuyerProfileJSON);
            setBuyerProfileData(parsed);
            setEditedJson(parsed);
            setIsJsonFormat(true);
          } catch (e) {
            console.error('Error parsing returned JSON:', e);
          }
        }
        
        if (mode === 'update') {
          // Update mode - go back to review
          setFlowState('review');
          if (onSave) {
            onSave({
              sectionId: 'buyerProfile',
              data: result
            });
          }
        } else {
          // Onboarding mode - call onComplete
          if (onComplete) {
            onComplete({
              sectionId: 'buyerProfile',
              data: result
            });
          }
        }
      } else {
        throw new Error('Failed to save');
      }
    } catch (error) {
      console.error('Error saving:', error);
      alert('Failed to save. Please try again.');
      setFlowState('q4-paste');
    }
  };

  /**
   * HANDLE UPDATE (for editing existing JSON)
   */
  const handleUpdate = async () => {
    if (mode !== 'update') return;

    if (isEditMode && isJsonFormat) {
      // Saving edited JSON
      setFlowState('loading');
      
      try {
        const response = await fetch(
          'https://automation.connectingpieces.com/webhook/connect-ai-buyer-profile-section-update',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: userEmail,
              firstName: userFirstName,
              mode: mode,
              guru: editedJson.questions?.q1 || '',
              buyerProfileJSON: JSON.stringify(editedJson),
              buyerProfile: JSON.stringify(editedJson.questions || {})
            })
          }
        );

        if (response.ok) {
          setBuyerProfileData(editedJson);
          setIsEditMode(false);
          setFlowState('review');
          if (onSave) {
            onSave({
              sectionId: 'buyerProfile',
              data: editedJson
            });
          }
        } else {
          throw new Error('Failed to save');
        }
      } catch (error) {
        console.error('Error updating buyer profile:', error);
        alert('An error occurred. Please try again.');
        setFlowState('review');
      }
    }
  };

  /**
   * HANDLE REDO (go back to Q1 with existing answers)
   */
  const handleRedo = () => {
    // Reset AI selection so user can choose again
    setSelectedAI('');
    sessionManager.setSelectedAI(null);
    
    // Answers are already populated from loadData
    // Just go back to welcome
    setFlowState('welcome');
  };
  
  /**
   * REVIEW SCREEN HANDLERS
   */
  
  /**
   * HELPER FUNCTIONS
   */
  const getSection = (questionNumber) => {
    const sections = {
      1: 'buyerProfile.q1_topDog',
      2: 'buyerProfile.q2_compare',
      3: 'buyerProfile.q3_salesCopy',
      4: 'buyerProfile.q4_offer'
    };
    return sections[questionNumber];
  };
  
  const getVariables = (questionNumber) => {
    const base = {
      audienceAnswer: audienceAnswer,  // ✅ Matches getPrompt() expectation
      topDogName: answers.q1 || 'your top dog'  // ✅ Matches getPrompt() expectation
    };
    
    if (questionNumber === 4) {
      base.salesCopy = answers.q3 || '';  // For Q4
    }
    
    return base;
  };
  
  /**
   * RENDER FUNCTIONS
   */
  
  // Loading
  if (flowState === 'loading') {
    return <LoadingScreen message="Loading your information..." logoUrl={logoUrl} />;
  }
  
  // Processing
  if (flowState === 'processing') {
    return (
      <SectionLayout
        title="Part 2: Buyer Profile"
        progress={progress}
        logoUrl={logoUrl}
      >
        <AIProcessingScreen
          sectionName="Buyer Profile"
          estimatedTime="1-2 minutes"
        />
      </SectionLayout>
    );
  }
  
  // Welcome
  if (flowState === 'welcome') {
    return (
      <SectionLayout
        title="Part 2: Buyer Profile"
        description="We'll analyze your ideal customer's psychology, fears, desires, and objections by comparing you to a top expert in your space."
        progress={progress}
        logoUrl={logoUrl}
      >
        <div style={{ display: 'flex', gap: '32px', maxWidth: '1600px', margin: '0 auto' }}>
          {/* Video Left */}
          <div style={{ flex: '0 0 45%' }}>
            <iframe
              src="https://player.vimeo.com/video/987073150"
              width="100%"
              height="400"
              frameBorder="0"
              allow="autoplay; fullscreen; picture-in-picture"
              style={{ borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
            />
          </div>
          
          {/* AI Selection Right */}
          <div style={{ flex: 1 }}>
            <div style={{ background: '#f8f9fd', borderRadius: '12px', padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <span style={{ fontSize: '32px' }}>🎥</span>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#1a1a2e', margin: 0 }}>
                  Let's use your AI to build this
                </h3>
              </div>
              
              <p style={{ color: '#667eea', fontSize: '14px', fontWeight: 500, marginBottom: '16px' }}>
                Watch the short video first — to see exactly how this works!
              </p>
              
              <div style={{ background: 'white', borderRadius: '8px', padding: '16px', marginBottom: '20px' }}>
                <p style={{ fontSize: '14px', fontWeight: 600, color: '#2d2d44', marginBottom: '12px' }}>
                  Here's the simple process:
                </p>
                <ol style={{ fontSize: '14px', color: '#6b6b7e', lineHeight: '1.8', paddingLeft: '20px', margin: 0 }}>
                  <li>Choose your AI below (ChatGPT, Claude, Gemini, or Other)</li>
                  <li>We'll copy a smart prompt to your clipboard and open your AI</li>
                  <li>Simply paste (Ctrl+V or Cmd+V) and press Enter</li>
                  <li>Copy your AI's response and paste it back here</li>
                  <li>Edit if needed, then save!</li>
                </ol>
              </div>
              
              <div style={{ background: '#fff9e6', padding: '12px', borderRadius: '8px', display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '20px' }}>
                <span style={{ fontSize: '16px' }}>💡</span>
                <p style={{ fontSize: '13px', color: '#856404', margin: 0, lineHeight: '1.5' }}>
                  Your AI already knows you from past conversations, so answers will be personalized!
                </p>
              </div>
              
              <p style={{ fontSize: '15px', fontWeight: 600, color: '#2d2d44', marginBottom: '12px' }}>
                Choose Your AI:
              </p>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                {['chatgpt', 'claude', 'gemini', 'other'].map(provider => (
                  <AIButton key={provider} provider={provider} onClick={() => handleAISelect(provider)} />
                ))}
              </div>
              
              <div style={{ textAlign: 'center', marginTop: '16px' }}>
                <button
                  onClick={handleManualSelect}
                  style={{ background: 'transparent', border: 'none', color: '#667eea', fontSize: '14px', fontWeight: 500, cursor: 'pointer', textDecoration: 'underline' }}
                >
                  No thanks, I'll fill this out manually
                </button>
              </div>
            </div>
          </div>
        </div>
      </SectionLayout>
    );
  }
  
  // Q1 Preview
  if (flowState === 'q1-preview') {
    return (
      <SectionLayout title="Part 2: Buyer Profile" progress={progress} logoUrl={logoUrl}>
        <QuestionPreview
          questionNumber={1}
          totalQuestions={4}
          question="Who is the 'TOP DOG' Guru in your space that already attracts your ideal audience?"
          example="Tony Robbins"
          aiProvider={selectedAI}
          onAnswerWithAI={() => handleAnswerWithAI(1)}
          onFillManually={() => handleFillManually(1)}
        />
      </SectionLayout>
    );
  }
  
  // Q1 Popup
  if (flowState === 'q1-popup') {
    return (
      <>
        <SectionLayout title="Part 2: Buyer Profile" progress={progress} logoUrl={logoUrl}>
          <div style={{ minHeight: '400px' }} />
        </SectionLayout>
        <AIPromptPopup
          isOpen={true}
          aiProvider={selectedAI}
          isMultiField={false}
          onConfirm={() => handlePopupConfirm(1)}
          onCancel={() => handlePopupCancel(1)}
        />
      </>
    );
  }
  
  // Q1 Paste
  if (flowState === 'q1-paste') {
    return (
      <SectionLayout title="Part 2: Buyer Profile" progress={progress} logoUrl={logoUrl}>
        <PasteScreen
          questionNumber={1}
          totalQuestions={4}
          question="Who is the 'TOP DOG' Guru in your space?"
          section="buyerProfile.q1_topDog"
          variables={{ audienceAnswer: audienceAnswer }}
          aiProvider={selectedAI}
          isMultiField={false}
          field1Label="Top Dog Name"
          field1Placeholder="e.g., Tony Robbins"
          value1={answers.q1}
          onChange1={(val) => setAnswers(prev => ({ ...prev, q1: val }))}
          onSubmit={() => handlePasteSubmit(1)}
        />
      </SectionLayout>
    );
  }
  
  // Q2 Preview
  if (flowState === 'q2-preview') {
    return (
      <SectionLayout title="Part 2: Buyer Profile" progress={progress} logoUrl={logoUrl}>
        <QuestionPreview
          questionNumber={2}
          totalQuestions={4}
          question={`Compare yourself to ${answers.q1 || 'your top dog'}`}
          example={`Similar: High energy presentation style, belief in rapid transformation, focus on mindset shifts, offer live events and coaching programs, emphasize taking massive action, target successful professionals seeking breakthrough results.


Different: I focus specifically on busy parents (not general audience), I emphasize sustainable habits over intense events, I offer more intimate group settings, my pricing is more accessible, I integrate family psychology, my approach is gentler and more compassionate.`}
          aiProvider={selectedAI}
          onAnswerWithAI={() => handleAnswerWithAI(2)}
          onFillManually={() => handleFillManually(2)}
          specialInstructions="Your AI will provide TWO sections: SIMILAR and DIFFERENT. You'll paste both on the next screen."
        />
      </SectionLayout>
    );
  }
  
  // Q2 Popup
  if (flowState === 'q2-popup') {
    return (
      <>
        <SectionLayout title="Part 2: Buyer Profile" progress={progress} logoUrl={logoUrl}>
          <div style={{ minHeight: '400px' }} />
        </SectionLayout>
        <AIPromptPopup
          isOpen={true}
          aiProvider={selectedAI}
          isMultiField={true}
          onConfirm={() => handlePopupConfirm(2)}
          onCancel={() => handlePopupCancel(2)}
        />
      </>
    );
  }
  
  // Q2 Paste
  if (flowState === 'q2-paste') {
    return (
      <SectionLayout title="Part 2: Buyer Profile" progress={progress} logoUrl={logoUrl}>
        <PasteScreen
          questionNumber={2}
          totalQuestions={4}
          question={`Compare yourself to ${answers.q1 || 'your top dog'}`}
          section="buyerProfile.q2_compare"
          variables={{ audienceAnswer: audienceAnswer, topDogName: answers.q1 }}
          aiProvider={selectedAI}
          isMultiField={true}
          field1Label="SIMILAR"
          field1Placeholder="Paste ways you're SIMILAR here..."
          field2Label="DIFFERENT"
          field2Placeholder="Paste ways you're DIFFERENT here..."
          value1={answers.q2_similar}
          value2={answers.q2_different}
          onChange1={(val) => setAnswers(prev => ({ ...prev, q2_similar: val }))}
          onChange2={(val) => setAnswers(prev => ({ ...prev, q2_different: val }))}
          onSubmit={() => handlePasteSubmit(2)}
        />
      </SectionLayout>
    );
  }
  
  // Q3 Preview
  if (flowState === 'q3-preview') {
    return (
      <SectionLayout title="Part 2: Buyer Profile" progress={progress} logoUrl={logoUrl}>
        <QuestionPreview
          questionNumber={3}
          totalQuestions={4}
          question={`Copy and paste sales page copy from ${answers.q1 || 'your top dog'}`}
          example='"Are you ready to unleash the power within? Join thousands of successful entrepreneurs..."'
          aiProvider={selectedAI}
          onAnswerWithAI={() => handleAnswerWithAI(3)}
          onFillManually={() => handleFillManually(3)}
        />
      </SectionLayout>
    );
  }
  
  // Q3 Popup
  if (flowState === 'q3-popup') {
    return (
      <>
        <SectionLayout title="Part 2: Buyer Profile" progress={progress} logoUrl={logoUrl}>
          <div style={{ minHeight: '400px' }} />
        </SectionLayout>
        <AIPromptPopup
          isOpen={true}
          aiProvider={selectedAI}
          isMultiField={false}
          onConfirm={() => handlePopupConfirm(3)}
          onCancel={() => handlePopupCancel(3)}
        />
      </>
    );
  }
  
  // Q3 Paste
  if (flowState === 'q3-paste') {
    return (
      <SectionLayout title="Part 2: Buyer Profile" progress={progress} logoUrl={logoUrl}>
        <PasteScreen
          questionNumber={3}
          totalQuestions={4}
          question={`Sales copy from ${answers.q1 || 'your top dog'}`}
          section="buyerProfile.q3_salesCopy"
          variables={{ audienceAnswer: audienceAnswer, topDogName: answers.q1 }}
          aiProvider={selectedAI}
          isMultiField={false}
          field1Label="Sales Copy"
          field1Placeholder="Paste the sales copy here..."
          value1={answers.q3}
          onChange1={(val) => setAnswers(prev => ({ ...prev, q3: val }))}
          onSubmit={() => handlePasteSubmit(3)}
        />
      </SectionLayout>
    );
  }
  
  // Q4 Preview
  if (flowState === 'q4-preview') {
    return (
      <SectionLayout title="Part 2: Buyer Profile" progress={progress} logoUrl={logoUrl}>
        <QuestionPreview
          questionNumber={4}
          totalQuestions={4}
          question="How does this offer reflect what your services provide?"
          example="Similar: We both promise transformation... Different: My program is 8 weeks (not 3 days)..."
          aiProvider={selectedAI}
          onAnswerWithAI={() => handleAnswerWithAI(4)}
          onFillManually={() => handleFillManually(4)}
        />
      </SectionLayout>
    );
  }
  
  // Q4 Popup
  if (flowState === 'q4-popup') {
    return (
      <>
        <SectionLayout title="Part 2: Buyer Profile" progress={progress} logoUrl={logoUrl}>
          <div style={{ minHeight: '400px' }} />
        </SectionLayout>
        <AIPromptPopup
          isOpen={true}
          aiProvider={selectedAI}
          isMultiField={false}
          onConfirm={() => handlePopupConfirm(4)}
          onCancel={() => handlePopupCancel(4)}
        />
      </>
    );
  }
  
  // Q4 Paste
  if (flowState === 'q4-paste') {
    return (
      <SectionLayout title="Part 2: Buyer Profile" progress={progress} logoUrl={logoUrl}>
        <PasteScreen
          questionNumber={4}
          totalQuestions={4}
          question="Describe your offer and how it compares"
          section="buyerProfile.q4_offer"
          variables={{ audienceAnswer: audienceAnswer, topDogName: answers.q1, salesCopy: answers.q3 }}
          aiProvider={selectedAI}
          isMultiField={false}
          field1Label="Your Offer Description"
          field1Placeholder="Paste your offer description here..."
          value1={answers.q4}
          onChange1={(val) => setAnswers(prev => ({ ...prev, q4: val }))}
          onSubmit={() => handlePasteSubmit(4)}
        />
      </SectionLayout>
    );
  }
  
  // Review
  if (flowState === 'review' && mode === 'update') {
    return (
      <SectionLayout
        title="Part 2: Buyer Profile"
        description="Review and update your buyer profile"
        progress={null}
        logoUrl={logoUrl}
      >
        {/* Action Buttons */}
        <div style={{ marginBottom: '20px', display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          {!isEditMode ? (
            <>
              <button
                onClick={() => {
                  if (!isJsonFormat) {
                    alert('Cannot edit legacy format. Please use "Redo from Start" to regenerate.');
                    return;
                  }
                  setIsEditMode(true);
                }}
                style={{
                  padding: '10px 20px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: isJsonFormat ? 'pointer' : 'not-allowed',
                  fontWeight: 600,
                  fontSize: '14px',
                  opacity: isJsonFormat ? 1 : 0.6
                }}
                disabled={!isJsonFormat}
              >
                ✏️ Edit
              </button>
              <button
                onClick={handleRedo}
                style={{
                  padding: '10px 20px',
                  background: 'white',
                  color: '#667eea',
                  border: '2px solid #667eea',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '14px'
                }}
              >
                🔄 Redo from Start
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  setIsEditMode(false);
                  setEditedJson(buyerProfileData);
                }}
                style={{
                  padding: '10px 20px',
                  background: 'white',
                  color: '#667eea',
                  border: '2px solid #667eea',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '14px'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleUpdate}
                style={{
                  padding: '10px 20px',
                  background: '#10b981',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '14px'
                }}
              >
                💾 Save Changes
              </button>
            </>
          )}
        </div>

        {/* Content Area */}
        {!buyerProfileData || !buyerProfileData.BuyerProfile ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '60px 20px',
            background: '#f8f9fd',
            borderRadius: '12px'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</div>
            <h3 style={{ color: '#1a1a2e', marginBottom: '12px' }}>No Buyer Profile Found</h3>
            <p style={{ color: '#6b6b7e' }}>Complete the onboarding to set your buyer profile.</p>
          </div>
        ) : isEditMode ? (
          /* EDIT MODE: JSON Editor */
          <div>
            {isJsonFormat ? (
              <>
                <div style={{ 
                  marginBottom: '20px', 
                  padding: '16px',
                  background: '#f0f7ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '8px',
                  color: '#1e40af',
                  fontSize: '14px'
                }}>
                  💡 <strong>Edit your buyer profile below.</strong> All fields auto-size as you type. Changes are saved when you click "Save Changes" above.
                </div>
                <JsonFieldEditor 
                  data={editedJson.BuyerProfile}
                  onChange={(updatedData) => {
                    setEditedJson({
                      ...editedJson,
                      BuyerProfile: updatedData
                    });
                  }}
                />
              </>
            ) : (
              <div style={{ 
                padding: '20px',
                background: '#fef3c7',
                border: '1px solid #fbbf24',
                borderRadius: '8px',
                color: '#92400e'
              }}>
                ⚠️ <strong>Legacy Format.</strong> Cannot edit. Please use "Redo from Start".
              </div>
            )}
          </div>
        ) : (
          /* VIEW MODE: Formatted Display */
          <div>
            {isJsonFormat ? (
              /* JSON Format - Show structured fields */
              <div style={{
                padding: '24px',
                background: '#f8f9fd',
                border: '2px solid #e5e7f5',
                borderRadius: '12px'
              }}>
                <JsonFieldDisplay 
                  data={buyerProfileData.BuyerProfile}
                />

                {/* Metadata */}
                <div style={{
                  paddingTop: '16px',
                  marginTop: '20px',
                  borderTop: '1px solid #e5e7f5',
                  fontSize: '12px',
                  color: '#6b6b7e'
                }}>
                  <div><strong>Source:</strong> {buyerProfileData.source || 'N/A'}</div>
                  {buyerProfileData.aiProvider && (
                    <div><strong>AI Provider:</strong> {buyerProfileData.aiProvider}</div>
                  )}
                  {buyerProfileData.generatedAt && (
                    <div><strong>Generated:</strong> {new Date(buyerProfileData.generatedAt).toLocaleString()}</div>
                  )}
                </div>
              </div>
            ) : (
              /* Legacy format */
              <div style={{
                padding: '20px',
                background: '#fef3c7',
                border: '1px solid #fbbf24',
                borderRadius: '8px',
                color: '#92400e'
              }}>
                ⚠️ <strong>Legacy Format.</strong> Use "Redo from Start" to update to new format.
              </div>
            )}
          </div>
        )}
      </SectionLayout>
    );
  }

  // Review mode for onboarding (simpler, just show completion)
  if (flowState === 'review' && mode === 'onboarding') {
    return (
      <SectionLayout title="Part 2: Buyer Profile" progress={progress} logoUrl={logoUrl}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px', textAlign: 'center' }}>
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>✅</div>
          <h2 style={{ fontSize: '28px', fontWeight: 600, color: '#1a1a2e', marginBottom: '16px' }}>
            Buyer Profile Complete!
          </h2>
          <p style={{ fontSize: '16px', color: '#6b6b7e', marginBottom: '32px' }}>
            Your buyer profile has been generated and saved. You can continue to the next section or redo this part.
          </p>
          
          {buyerProfileData && buyerProfileData.BuyerProfile && (
            <div style={{
              padding: '24px',
              background: '#f8f9fd',
              border: '2px solid #e5e7f5',
              borderRadius: '12px',
              marginBottom: '32px',
              textAlign: 'left'
            }}>
              <JsonFieldDisplay 
                data={buyerProfileData.BuyerProfile}
              />
            </div>
          )}
          
          {/* Button Group */}
          <div style={{
            display: 'flex',
            gap: '16px',
            justifyContent: 'center',
            alignItems: 'center'
          }}>
            {/* Redo Button */}
            <button
              onClick={handleRedo}
              style={{
                padding: '16px 32px',
                background: 'white',
                color: '#667eea',
                border: '2px solid #667eea',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.background = '#667eea';
                e.currentTarget.style.color = 'white';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.background = 'white';
                e.currentTarget.style.color = '#667eea';
              }}
            >
              🔄 Redo from Start
            </button>
            
            {/* Continue Button */}
            <button
              onClick={() => {
                if (onComplete) {
                  onComplete({
                    sectionId: 'buyerProfile',
                    data: buyerProfileData
                  });
                }
              }}
              style={{
                padding: '16px 48px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(102, 126, 234, 0.4)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
              }}
            >
              Continue to Next Section →
            </button>
          </div>

        </div>
      </SectionLayout>
    );
  }
  
  return null;
}

/**
 * AI Button Component
 */
function AIButton({ provider, onClick }) {
  const getProviderInfo = () => {
    const info = {
      'chatgpt': { name: 'ChatGPT', company: 'OpenAI', image: 'https://statics.myclickfunnels.com/workspace/erlRqn/image/19692037/file/64a860c0f47164e16c79c15111838613.png' },
      'claude': { name: 'Claude', company: 'Anthropic', image: 'https://statics.myclickfunnels.com/workspace/erlRqn/image/19692035/file/cddcafb9b756666327922d7ce273d756.png' },
      'gemini': { name: 'Gemini', company: 'Google', image: 'https://statics.myclickfunnels.com/workspace/erlRqn/image/19692036/file/82c86f59d5755c35f0898688b1283bb1.png' },
      'other': { name: 'Other', company: 'Any AI tool', image: 'https://statics.myclickfunnels.com/workspace/erlRqn/image/19802331/file/c48822c3a8201db9aadb0db5793109ec.png' }
    };
    return info[provider];
  };
  
  const info = getProviderInfo();
  
  return (
    <button
      onClick={onClick}
      style={{
        background: 'white',
        border: '2px solid #e5e7f5',
        borderRadius: '12px',
        padding: '16px',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        transition: 'all 0.2s'
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.borderColor = '#667eea';
        e.currentTarget.style.boxShadow = '0 4px 12px rgba(102,126,234,0.2)';
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.borderColor = '#e5e7f5';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      <img 
        src={info.image} 
        alt={info.name}
        style={{
          width: '40px',
          height: '40px',
          borderRadius: '8px',
          objectFit: 'contain'
        }}
      />
      <div style={{ textAlign: 'left' }}>
        <div style={{ fontSize: '15px', fontWeight: 600, color: '#2d2d44' }}>{info.name}</div>
        <div style={{ fontSize: '12px', color: '#9494a6' }}>{info.company}</div>
      </div>
    </button>
  );
}