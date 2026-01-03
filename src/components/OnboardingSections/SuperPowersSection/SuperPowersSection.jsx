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
 * SuperPowersSection Component - V2
 * 
 * Multi-step guided process with AI assistance
 * 
 * FLOW:
 * 1. Loading - Fetch existing data (audience, buyer profile for context)
 * 2. Welcome - Video + AI selection (ONCE)
 * 3. Q1 Preview → Popup → Paste → Save Q1 (Transformation)
 * 4. Q2 Preview → Popup → Paste → Save Q2 (Proof)
 * 5. Q3 Preview → Popup → Paste → Save Q3 (Natural Gifts)
 * 6. Q4 Preview → Popup → Paste → Save Q4 (Blind Spots)
 * 7. Processing - n8n generates superPowerProfile
 * 8. Review - JsonFieldDisplay (VIEW) or JsonFieldEditor (EDIT)
 */

// AI Provider URLs
const AI_PROVIDER_URLS = {
  'chatgpt': 'https://chat.openai.com/',
  'claude': 'https://claude.ai/',
  'gemini': 'https://gemini.google.com/',
  'other': ''
};

export default function SuperPowersSection({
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
  console.log('🚀 SuperPowersSection V2 FIXED loaded - with clipboard + window fixes');
  
  // Flow States:
  // 'loading' | 'welcome' | 
  // 'q1-preview' | 'q1-popup' | 'q1-paste' |
  // 'q2-preview' | 'q2-popup' | 'q2-paste' |
  // 'q3-preview' | 'q3-popup' | 'q3-paste' |
  // 'q4-preview' | 'q4-popup' | 'q4-paste' |
  // 'processing' | 'review'
  
  const [flowState, setFlowState] = useState('loading');
  const [loadingMessage, setLoadingMessage] = useState('Loading your information...');
  
  // Answers (for questions)
  const [answers, setAnswers] = useState({
    transformation: '',
    proof: '',
    naturalGifts: '',
    blindSpots: ''
  });
  
  // Supporting data (for prompts)
  const [audienceAnswer, setAudienceAnswer] = useState('');
  const [topDogName, setTopDogName] = useState('');
  const [selectedAI, setSelectedAI] = useState('');
  
  // Review/Edit mode state
  const [superPowersData, setSuperPowersData] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedJson, setEditedJson] = useState(null);
  const [isJsonFormat, setIsJsonFormat] = useState(false);

  /**
   * LOAD DATA ON MOUNT
   */
  useEffect(() => {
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
      
      // 2. Get buyer profile data (for context)
      const buyerResponse = await fetch(
        `https://automation.connectingpieces.com/webhook/connect-ai-buyer-profile-section-data?email=${encodeURIComponent(userEmail)}`,
        { method: 'GET' }
      );
      
      if (buyerResponse.ok) {
        const buyerData = await buyerResponse.json();
        const data = Array.isArray(buyerData) && buyerData.length > 0
          ? buyerData[0]
          : buyerData;
        
        // Try to get buyer profile
        const buyerProfileJSON = data.BuyerProfileJSON || data.buyerProfileJSON || '';
        if (buyerProfileJSON && buyerProfileJSON !== 'PLACEHOLDER') {
          try {
            const parsed = JSON.parse(buyerProfileJSON);
            if (parsed.questions) {
              setTopDogName(parsed.questions.q1 || '');
            }
          } catch (e) {
            console.error('Error parsing buyer profile:', e);
          }
        } else {
          // Try legacy Guru field
          const guru = data.Guru || data.guru || '';
          if (guru) {
            setTopDogName(guru);
          }
        }
      }
      
      // 3. Get super powers data
      const superPowersResponse = await fetch(
        `https://automation.connectingpieces.com/webhook/connect-ai-super-powers-section-data?email=${encodeURIComponent(userEmail)}`,
        { method: 'GET' }
      );
      
      if (superPowersResponse.ok) {
        const superPowersData = await superPowersResponse.json();
        const data = Array.isArray(superPowersData) && superPowersData.length > 0
          ? superPowersData[0]
          : superPowersData;
        
        // Check for SuperPowerJSON (new format)
        const superPowerJSON = data.SuperPowerJSON || data.superPowerJSON || '';
        
        if (superPowerJSON && superPowerJSON !== 'PLACEHOLDER') {
          try {
            const parsed = JSON.parse(superPowerJSON);
            
            // Check if it has the expected structure
            if (parsed.superPowerProfile || parsed.questions) {
              setIsJsonFormat(true);
              setSuperPowersData(parsed);
              setEditedJson(parsed);
              
              // Pre-fill answers from questions if they exist (for Redo mode)
              if (parsed.questions) {
                setAnswers({
                  transformation: parsed.questions.transformation || '',
                  proof: parsed.questions.proof || '',
                  naturalGifts: parsed.questions.naturalGifts || '',
                  blindSpots: parsed.questions.blindSpots || ''
                });
              }
              
              // If we have processed superPowerProfile data, go to review
              if (parsed.superPowerProfile && Object.keys(parsed.superPowerProfile).length > 0) {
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
            console.error('Error parsing SuperPowerJSON:', e);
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
    }
  };

  /**
   * HANDLE AI SELECTION (goes directly to Q1)
   */
  const handleAISelect = (provider) => {
    console.log('🎯 handleAISelect called:', provider);
    setSelectedAI(provider);
    sessionManager.setSelectedAI(provider);
    setFlowState('q1-preview');
    console.log('→ Set flowState to q1-preview');
  };

  const handleManualSelect = () => {
    console.log('📝 Manual select');
    setSelectedAI('');
    setFlowState('q1-preview');
  };

  /**
   * QUESTION PREVIEW HANDLERS
   */
  const handleAnswerWithAI = (questionNumber) => {
    console.log('🤖 handleAnswerWithAI called for Q' + questionNumber);
    setFlowState(`q${questionNumber}-popup`);
    console.log('→ Set flowState to q' + questionNumber + '-popup');
  };

  const handleFillManually = (questionNumber) => {
    // Skip popup, go straight to paste
    setFlowState(`q${questionNumber}-paste`);
  };

  /**
   * POPUP HANDLERS
   */
  const handlePopupConfirm = async (questionNumber) => {
    try {
      // Get the prompt
      const section = getSection(questionNumber);
      const variables = getVariables(questionNumber);
      const prompt = getPrompt(section, selectedAI, variables);
      
      console.log('📋 Copying prompt to clipboard...', prompt.substring(0, 100));
      
      // Copy to clipboard
      try {
        await navigator.clipboard.writeText(prompt);
        console.log('✅ Prompt copied successfully');
      } catch (clipboardError) {
        console.error('❌ Clipboard error:', clipboardError);
        // Fallback: create temporary textarea
        const textArea = document.createElement('textarea');
        textArea.value = prompt;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        console.log('✅ Prompt copied using fallback method');
      }
      
      // Check if we should open window (only Q1 first time)
      const shouldOpen = sessionManager.shouldOpenWindow(selectedAI, section);
      console.log('🪟 Should open window?', shouldOpen, 'AI:', selectedAI, 'Section:', section);
      
      if (shouldOpen && selectedAI && selectedAI !== 'other') {
        const url = AI_PROVIDER_URLS[selectedAI];
        console.log('🔗 Opening URL:', url);
        if (url) {
          const newWindow = window.open(url, '_blank');
          if (newWindow) {
            console.log('✅ Window opened successfully');
            sessionManager.setWindowState(true, selectedAI, section);
          } else {
            console.warn('⚠️ Window blocked by popup blocker');
          }
        }
      } else {
        console.log('ℹ️ Not opening window (already opened or other AI)');
      }
      
      // Go to paste screen
      setFlowState(`q${questionNumber}-paste`);
    } catch (error) {
      console.error('❌ Error in handlePopupConfirm:', error);
      // Still go to paste screen even if there was an error
      setFlowState(`q${questionNumber}-paste`);
    }
  };

  const handlePopupCancel = (questionNumber) => {
    // User cancelled, back to preview
    setFlowState(`q${questionNumber}-preview`);
  };

  /**
   * HANDLE PASTE SUBMIT (validate answer and move to next question)
   */
  const handlePasteSubmit = (questionNumber) => {
    // Validate answer exists
    const answerKeys = {
      1: 'transformation',
      2: 'proof',
      3: 'naturalGifts',
      4: 'blindSpots'
    };
    
    const key = answerKeys[questionNumber];
    if (!answers[key]?.trim()) {
      alert('Please paste your answer before continuing.');
      return;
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
    console.log('📤 handleFinalSubmit called');
    console.log('📧 Email:', userEmail);
    console.log('📝 Answers:', answers);
    
    setFlowState('processing');
    
    try {
      // Build the complete structure to send
      const superPowerJSON = {
        sectionId: 'superPowers',
        version: '2.0',
        generatedAt: new Date().toISOString(),
        source: 'ai-assisted',
        aiProvider: selectedAI,
        sessionId: sessionManager.getSessionId(),
        questions: {
          transformation: answers.transformation,
          proof: answers.proof,
          naturalGifts: answers.naturalGifts,
          blindSpots: answers.blindSpots
        },
        superPowerProfile: {} // Will be filled by n8n
      };
      
      const webhookUrl = mode === 'update'
        ? 'https://automation.connectingpieces.com/webhook/connect-ai-super-powers-section-save'
        : 'https://automation.connectingpieces.com/webhook/connect-ai-super-powers-section-save';
      
      console.log('🌐 Webhook URL:', webhookUrl);
      console.log('📦 Payload:', {
        email: userEmail,
        firstName: userFirstName,
        mode: mode,
        superPowerJSON: superPowerJSON,
        superPower: answers
      });
      
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: userEmail,
          firstName: userFirstName,
          mode: mode,
          superPowerJSON: JSON.stringify(superPowerJSON),
          // Legacy support
          superPower: JSON.stringify(answers)
        })
      });
      
      console.log('📥 Response status:', response.status, response.statusText);
      
      if (response.ok) {
        const result = await response.json();
        console.log('✅ Response received:', result);
        
        // Parse the returned SuperPowerJSON
        if (result.SuperPowerJSON) {
          try {
            const parsed = JSON.parse(result.SuperPowerJSON);
            console.log('📊 Parsed SuperPowerJSON:', parsed);
            setSuperPowersData(parsed);
            setEditedJson(parsed);
            setIsJsonFormat(true);
          } catch (e) {
            console.error('❌ Error parsing returned JSON:', e);
          }
        } else {
          console.warn('⚠️ No SuperPowerJSON in response');
        }
        
        if (mode === 'update') {
          // Update mode - go back to review
          console.log('🔄 Update mode - returning to review');
          setFlowState('review');
          if (onSave) {
            onSave({
              sectionId: 'superPowers',
              data: result
            });
          }
        } else {
          // Onboarding mode - call onComplete
          console.log('✅ Onboarding mode - calling onComplete');
          if (onComplete) {
            onComplete({
              sectionId: 'superPowers',
              data: result
            });
          }
        }
      } else {
        console.error('❌ Response not OK:', response.status, response.statusText);
        const errorText = await response.text();
        console.error('❌ Error response:', errorText);
        throw new Error('Failed to save - status: ' + response.status);
      }
    } catch (error) {
      console.error('❌ Error saving:', error);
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
          'https://automation.connectingpieces.com/webhook/connect-ai-super-powers-section-update',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: userEmail,
              firstName: userFirstName,
              mode: mode,
              superPowerJSON: JSON.stringify(editedJson),
              superPower: JSON.stringify(editedJson.questions || {}) // Legacy
            })
          }
        );

        if (response.ok) {
          setSuperPowersData(editedJson);
          setIsEditMode(false);
          setFlowState('review');
          if (onSave) {
            onSave({
              sectionId: 'superPowers',
              data: editedJson
            });
          }
        } else {
          throw new Error('Failed to save');
        }
      } catch (error) {
        console.error('Error updating super powers:', error);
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
   * HELPER FUNCTIONS
   */
  const getSection = (questionNumber) => {
    const sections = {
      1: 'superPower.transformation',
      2: 'superPower.proof',
      3: 'superPower.naturalGifts',
      4: 'superPower.blindSpots'
    };
    return sections[questionNumber];
  };
  
  const getVariables = (questionNumber) => {
    const base = {
      audienceAnswer: audienceAnswer,
      topDogName: topDogName
    };
    
    // For Q4 (blind spots), include previous answers
    if (questionNumber === 4) {
      return {
        ...base,
        transformationAnswer: answers.transformation,
        proofAnswer: answers.proof,
        giftsAnswer: answers.naturalGifts
      };
    }
    
    return base;
  };

  /**
   * RENDER STATES
   */

  // Loading
  if (flowState === 'loading') {
    return <LoadingScreen message={loadingMessage} logoUrl={logoUrl} />;
  }

  // Processing
  if (flowState === 'processing') {
    return (
      <AIProcessingScreen
        message="Connect AI is analyzing your superpowers..."
        submessage="This may take 30-60 seconds"
        logoUrl={logoUrl}
      />
    );
  }

  // Welcome (AI Selection) - MATCHES BUYERPROFILE EXACTLY
  if (flowState === 'welcome') {
    return (
      <SectionLayout
        title="Part 3: Your Superpowers"
        description="Discover what makes you uniquely valuable to your audience"
        progress={progress}
        logoUrl={logoUrl}
        showBackButton={showBackButton}
        onBack={onBack}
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
      <SectionLayout title="Part 3: Your Superpowers" progress={progress} logoUrl={logoUrl}>
        <QuestionPreview
          questionNumber={1}
          totalQuestions={4}
          question="If someone worked with you for 6 months, what would be different about them?"
          example="They'd go from feeling scattered and overwhelmed to having crystal-clear positioning and a sustainable system. They'd show up with confidence, stop second-guessing, and finally feel proud saying 'This is my business, and it's working.'"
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
        <SectionLayout title="Part 3: Your Superpowers" progress={progress} logoUrl={logoUrl}>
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
      <SectionLayout title="Part 3: Your Superpowers" progress={progress} logoUrl={logoUrl}>
        <PasteScreen
          questionNumber={1}
          totalQuestions={4}
          question="If someone worked with you for 6 months, what would be different about them?"
          section="superPower.transformation"
          variables={getVariables(1)}
          aiProvider={selectedAI}
          isMultiField={false}
          field1Label="Your Answer"
          field1Placeholder="Describe the transformation you create..."
          value1={answers.transformation}
          onChange1={(val) => setAnswers(prev => ({ ...prev, transformation: val }))}
          onSubmit={() => handlePasteSubmit(1)}
        />
      </SectionLayout>
    );
  }

  // Q2 Preview
  if (flowState === 'q2-preview') {
    return (
      <SectionLayout title="Part 3: Your Superpowers" progress={progress} logoUrl={logoUrl}>
        <QuestionPreview
          questionNumber={2}
          totalQuestions={4}
          question="Think of your proudest client transformation. What did YOU specifically do or bring that made the difference?"
          example="I helped a coach see that her 'scattered' energy wasn't a flaw—it was her superpower of seeing connections others miss. I asked 'What if the thing you're trying to fix is actually your biggest asset?' That one reframe unlocked everything."
          aiProvider={selectedAI}
          onAnswerWithAI={() => handleAnswerWithAI(2)}
          onFillManually={() => handleFillManually(2)}
        />
      </SectionLayout>
    );
  }

  // Q2 Popup
  if (flowState === 'q2-popup') {
    return (
      <>
        <SectionLayout title="Part 3: Your Superpowers" progress={progress} logoUrl={logoUrl}>
          <div style={{ minHeight: '400px' }} />
        </SectionLayout>
        <AIPromptPopup
          isOpen={true}
          aiProvider={selectedAI}
          isMultiField={false}
          onConfirm={() => handlePopupConfirm(2)}
          onCancel={() => handlePopupCancel(2)}
        />
      </>
    );
  }

  // Q2 Paste
  if (flowState === 'q2-paste') {
    return (
      <SectionLayout title="Part 3: Your Superpowers" progress={progress} logoUrl={logoUrl}>
        <PasteScreen
          questionNumber={2}
          totalQuestions={4}
          question="Think of your proudest client transformation"
          section="superPower.proof"
          variables={getVariables(2)}
          aiProvider={selectedAI}
          isMultiField={false}
          field1Label="Your Answer"
          field1Placeholder="Share the story and what you specifically did..."
          value1={answers.proof}
          onChange1={(val) => setAnswers(prev => ({ ...prev, proof: val }))}
          onSubmit={() => handlePasteSubmit(2)}
        />
      </SectionLayout>
    );
  }

  // Q3 Preview
  if (flowState === 'q3-preview') {
    return (
      <SectionLayout title="Part 3: Your Superpowers" progress={progress} logoUrl={logoUrl}>
        <QuestionPreview
          questionNumber={3}
          totalQuestions={4}
          question="What comes naturally to you that others seem to struggle with?"
          example="Making complex positioning concepts simple. People always tell me 'You explained in 5 minutes what I've been trying to understand for months.' I can see the core pattern in someone's scattered ideas and reflect it back in a way that makes everything click."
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
        <SectionLayout title="Part 3: Your Superpowers" progress={progress} logoUrl={logoUrl}>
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
      <SectionLayout title="Part 3: Your Superpowers" progress={progress} logoUrl={logoUrl}>
        <PasteScreen
          questionNumber={3}
          totalQuestions={4}
          question="What comes naturally to you that others seem to struggle with?"
          section="superPower.naturalGifts"
          variables={getVariables(3)}
          aiProvider={selectedAI}
          isMultiField={false}
          field1Label="Your Answer"
          field1Placeholder="Describe what feels effortless to you..."
          value1={answers.naturalGifts}
          onChange1={(val) => setAnswers(prev => ({ ...prev, naturalGifts: val }))}
          onSubmit={() => handlePasteSubmit(3)}
        />
      </SectionLayout>
    );
  }

  // Q4 Preview
  if (flowState === 'q4-preview') {
    return (
      <SectionLayout title="Part 3: Your Superpowers" progress={progress} logoUrl={logoUrl}>
        <QuestionPreview
          questionNumber={4}
          totalQuestions={4}
          question="What blind spot superpowers might you have?"
          example="Gifts you're exceptional at but might not recognize as unique—things that feel obvious or effortless to you but are rare to others."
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
        <SectionLayout title="Part 3: Your Superpowers" progress={progress} logoUrl={logoUrl}>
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
      <SectionLayout title="Part 3: Your Superpowers" progress={progress} logoUrl={logoUrl}>
        <PasteScreen
          questionNumber={4}
          totalQuestions={4}
          question="What blind spot superpowers might you have?"
          section="superPower.blindSpots"
          variables={getVariables(4)}
          aiProvider={selectedAI}
          isMultiField={false}
          field1Label="Your Answer"
          field1Placeholder="Paste your AI response or type your answer..."
          value1={answers.blindSpots}
          onChange1={(val) => setAnswers(prev => ({ ...prev, blindSpots: val }))}
          onSubmit={() => handlePasteSubmit(4)}
        />
      </SectionLayout>
    );
  }

  // Review mode for update
  if (flowState === 'review' && mode === 'update') {
    return (
      <SectionLayout
        title="Part 3: Your Superpowers"
        description="Review and update your superpower profile"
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
                  setEditedJson(superPowersData);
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
        {!superPowersData || !superPowersData.superPowerProfile ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '60px 20px',
            background: '#f8f9fd',
            borderRadius: '12px'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</div>
            <h3 style={{ color: '#1a1a2e', marginBottom: '12px' }}>No Superpower Profile Found</h3>
            <p style={{ color: '#6b6b7e' }}>Complete the onboarding to discover your superpowers.</p>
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
                  💡 <strong>Edit your superpower profile below.</strong> All fields auto-size as you type. Changes are saved when you click "Save Changes" above.
                </div>
                <JsonFieldEditor 
                  data={editedJson.superPowerProfile}
                  onChange={(updatedData) => {
                    setEditedJson({
                      ...editedJson,
                      superPowerProfile: updatedData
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
                  data={superPowersData.superPowerProfile}
                />

                {/* Metadata */}
                <div style={{
                  paddingTop: '16px',
                  marginTop: '20px',
                  borderTop: '1px solid #e5e7f5',
                  fontSize: '12px',
                  color: '#6b6b7e'
                }}>
                  <div><strong>Source:</strong> {superPowersData.source || 'N/A'}</div>
                  {superPowersData.aiProvider && (
                    <div><strong>AI Provider:</strong> {superPowersData.aiProvider}</div>
                  )}
                  {superPowersData.generatedAt && (
                    <div><strong>Generated:</strong> {new Date(superPowersData.generatedAt).toLocaleString()}</div>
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
      <SectionLayout title="Part 3: Your Superpowers" progress={progress} logoUrl={logoUrl}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px', textAlign: 'center' }}>
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>✅</div>
          <h2 style={{ fontSize: '28px', fontWeight: 600, color: '#1a1a2e', marginBottom: '16px' }}>
            Superpower Profile Complete!
          </h2>
          <p style={{ fontSize: '16px', color: '#6b6b7e', marginBottom: '32px' }}>
            Your superpower profile has been generated and saved. You can continue to the next section or redo this part.
          </p>
          
          {superPowersData && superPowersData.superPowerProfile && (
            <div style={{
              padding: '24px',
              background: '#f8f9fd',
              border: '2px solid #e5e7f5',
              borderRadius: '12px',
              marginBottom: '32px',
              textAlign: 'left'
            }}>
              <JsonFieldDisplay 
                data={superPowersData.superPowerProfile}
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
                    sectionId: 'superPowers',
                    data: superPowersData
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
 * AI Button Component - MATCHES BUYERPROFILE STYLE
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