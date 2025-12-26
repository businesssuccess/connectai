import React, { useState, useEffect } from 'react';
import SectionLayout from '../shared/SectionLayout';
import LoadingScreen from '../shared/LoadingScreen';
import AIProcessingScreen from '../shared/AIProcessingScreen';
import AISelectionScreen from '../shared/AISelectionScreen';
import JsonFieldEditor from '../shared/JsonFieldEditor';
import { debugLog } from '../../../utils/auth';

/**
 * BucketsSection Component - HYBRID APPROACH
 * 
 * Part 5 of 5 - Marketing Buckets
 * 
 * FLOW:
 * 1. Ask 3 context questions (with AI helpers)
 *    - Q1: End result you help them achieve
 *    - Q2: Big problems they face doing it themselves
 *    - Q3: What you do to help them (optional, can skip)
 * 2. N8N generates 6 buckets with hybrid prompt (30 sec)
 *    - Psychology-based + Full context
 *    - Emotional urgency ordering
 * 3. Review/edit all 6 buckets
 *    - Inline editing per bucket
 *    - "Refine All 6 with My AI" button (holistic refinement)
 *    - "Re-generate All 6" button
 * 4. Holistic refinement flow:
 *    - Opens AISelectionScreen with full context
 *    - User refines in their AI (Claude/ChatGPT)
 *    - Pastes back structured response
 *    - React parses and updates all 6 buckets
 * 5. Submit → saves JSON to Google Sheets
 * 
 * WEBHOOKS:
 * - Generate: /connect-ai-marketing-buckets-generate (30 sec)
 * - Save: /connect-ai-marketing-buckets-save (quick)
 */

export default function BucketsSection({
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
  // ===== STATE =====
  const [flowState, setFlowState] = useState('loading'); // loading | questions | generating | review | viewing
  const [loadingMessage, setLoadingMessage] = useState('Loading your information...');
  
  // Context questions (3)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [contextAnswers, setContextAnswers] = useState({
    endResult: '',
    bigProblems: '',
    solutions: ''
  });
  
  // AI helper state
  const [aiHelperActive, setAiHelperActive] = useState(false);
  const [aiHelperQuestion, setAiHelperQuestion] = useState(null);
  
  // Generated buckets
  const [buckets, setBuckets] = useState([]);
  const [metadata, setMetadata] = useState(null);
  
  // Context data from previous sections
  const [audienceAnswer, setAudienceAnswer] = useState('');
  const [topDogName, setTopDogName] = useState('');
  const [buyerProfileData, setBuyerProfileData] = useState(null);
  const [superPowerData, setSuperPowerData] = useState(null);
  const [voiceData, setVoiceData] = useState(null);
  
  // View/edit existing
  const [existingBuckets, setExistingBuckets] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedJson, setEditedJson] = useState('');

  /**
   * Load user profile data on mount
   */
  useEffect(() => {
    loadUserProfile();
  }, [userEmail]);

  const loadUserProfile = async () => {
    try {
      debugLog('=== Loading Buckets Section Data ===');
      const response = await fetch(
        `https://automation.connectingpieces.com/webhook/get-user-profile?email=${encodeURIComponent(userEmail)}`,
        { method: 'GET' }
      );

      if (!response.ok) {
        throw new Error(`Failed to load profile: ${response.status}`);
      }

      const data = await response.json();
      console.log('Profile data loaded:', data);

      // Extract context data
      if (data.Audience) {
        setAudienceAnswer(data.Audience);
      }
      if (data.Guru) {
        setTopDogName(data.Guru);
      }
      
      // Parse JSON fields with error handling
      if (data.BuyerProfile) {
        try {
          const buyerProfile = typeof data.BuyerProfile === 'string'
            ? JSON.parse(data.BuyerProfile)
            : data.BuyerProfile;
          setBuyerProfileData(buyerProfile);
          console.log('✅ Loaded BuyerProfile');
        } catch (error) {
          console.warn('⚠️ BuyerProfile is not JSON:', error.message);
          setBuyerProfileData(null);
        }
      }
      
      if (data.SuperPower) {
        try {
          const superPower = typeof data.SuperPower === 'string'
            ? JSON.parse(data.SuperPower)
            : data.SuperPower;
          setSuperPowerData(superPower);
          console.log('✅ Loaded SuperPower');
        } catch (error) {
          console.warn('⚠️ SuperPower is not JSON:', error.message);
          setSuperPowerData(null);
        }
      }
      
      if (data.YourVoice) {
        try {
          const voice = typeof data.YourVoice === 'string'
            ? JSON.parse(data.YourVoice)
            : data.YourVoice;
          setVoiceData(voice);
          console.log('✅ Loaded Voice');
        } catch (error) {
          console.warn('⚠️ Voice is not JSON:', error.message);
          setVoiceData(null);
        }
      }

      // Check for existing buckets
      if (data.MarketingBuckets) {
        try {
          const bucketsData = typeof data.MarketingBuckets === 'string'
            ? JSON.parse(data.MarketingBuckets)
            : data.MarketingBuckets;
          
          setExistingBuckets(bucketsData);

          if (mode === 'update') {
            // Update mode - show view/edit screen
            setFlowState('viewing');
          } else {
            // Onboarding mode - start fresh
            setFlowState('questions');
          }
        } catch (error) {
          console.warn('⚠️ MarketingBuckets is not JSON:', error.message);
          setFlowState('questions');
        }
      } else {
        // No existing data - start with questions
        setFlowState('questions');
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      alert('Failed to load your information. Please try again.');
      setFlowState('questions');
    }
  };

  /**
   * Handle context answer changes
   */
  const handleAnswerChange = (key, value) => {
    setContextAnswers(prev => ({
      ...prev,
      [key]: value
    }));
  };

  /**
   * Handle AI helper click for context questions
   */
  const handleAIHelperClick = (questionKey) => {
    setAiHelperQuestion({ key: questionKey });
    setAiHelperActive(true);
  };

  /**
   * Handle AI helper completion for context questions
   * Automatically advances to next question or generates buckets
   */
  const handleAIHelperComplete = (aiResponse) => {
    const cleaned = aiResponse.trim();
    
    // Update the answer
    setContextAnswers(prev => ({
      ...prev,
      [aiHelperQuestion.key]: cleaned
    }));
    
    // Close AI helper
    setAiHelperActive(false);
    setAiHelperQuestion(null);
    
    // Automatically advance to next question or generate buckets
    const questionKeys = ['endResult', 'bigProblems', 'solutions'];
    const currentIndex = questionKeys.indexOf(aiHelperQuestion.key);
    
    if (currentIndex < 2) {
      // Q1 or Q2 - advance to next question
      setCurrentQuestionIndex(currentIndex + 1);
    } else {
      // Q3 - generate buckets automatically
      handleGenerateBuckets();
    }
  };

  /**
   * Navigate context questions
   */
  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    } else if (onBack) {
      onBack();
    }
  };

  const handleNextQuestion = () => {
    const currentKey = ['endResult', 'bigProblems', 'solutions'][currentQuestionIndex];
    const currentAnswer = contextAnswers[currentKey];

    // Q1 and Q2 required
    if (currentQuestionIndex < 2 && !currentAnswer.trim()) {
      alert(`Please answer this question or use the AI helper.`);
      return;
    }

    if (currentQuestionIndex < 2) {
      // Move to next question
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      // Q3 answered or skipped - generate buckets
      handleGenerateBuckets();
    }
  };

  const handleSkipQuestion = () => {
    // Only Q3 can be skipped
    if (currentQuestionIndex === 2) {
      handleGenerateBuckets();
    }
  };

  /**
   * Generate buckets with AI (Hybrid approach)
   */
  const handleGenerateBuckets = async () => {
    setFlowState('generating');
    setLoadingMessage('Connect AI is analyzing your business and generating 6 marketing buckets...');

    try {
      const payload = {
        email: userEmail,
        contextQuestions: contextAnswers,
        context: {
          audience: audienceAnswer,
          topDog: topDogName,
          buyerProfile: buyerProfileData,
          superPowers: superPowerData,
          voice: voiceData
        }
      };

      console.log('=== GENERATING BUCKETS (HYBRID) ===');
      console.log('Payload:', payload);

      const response = await fetch(
        'https://automation.connectingpieces.com/webhook/connect-ai-marketing-buckets-generate',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );

      if (response.ok) {
        const result = await response.json();
        console.log('Buckets generated:', result);
        
        // Add number to each bucket if not present
        const numberedBuckets = (result.buckets || []).map((bucket, idx) => ({
          ...bucket,
          number: bucket.number || (idx + 1)
        }));
        
        setBuckets(numberedBuckets);
        setMetadata(result.metadata || null);
        
        setFlowState('review');
      } else {
        throw new Error(`Generation failed: ${response.status}`);
      }
    } catch (error) {
      console.error('Error generating buckets:', error);
      alert('Failed to generate marketing buckets. Please try again.');
      setFlowState('questions');
      setCurrentQuestionIndex(0);
    }
  };

  /**
   * Handle bucket field changes (manual edit)
   */
  const handleBucketChange = (index, field, value) => {
    setBuckets(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: value
      };
      return updated;
    });
  };

  /**
   * Start holistic refinement with user's AI
   */
  const handleRefineAllWithAI = () => {
    // Debug: Log what we're passing
    console.log('=== HOLISTIC REFINEMENT DEBUG ===');
    console.log('Buckets:', buckets);
    console.log('Context Answers:', contextAnswers);
    console.log('Audience:', audienceAnswer);
    console.log('SuperPowers:', superPowerData);
    console.log('BuyerProfile:', buyerProfileData);
    
    setAiHelperQuestion({ 
      key: 'holistic-refinement',
      allBuckets: buckets
    });
    setAiHelperActive(true);
  };

  /**
   * Handle completion of holistic refinement
   * Returns user to review screen where they can manually copy/paste any refinements
   */
  const handleHolisticRefinementComplete = (aiResponse) => {
    // User copied prompt to their AI and got response
    // Return them to review screen where they can manually copy/paste
    // any refinements they want to individual bucket fields
    setAiHelperActive(false);
    setFlowState('review');
  };

  /**
   * Re-generate all 6 buckets (REMOVED - no longer used)
   * Keeping handleRegenerateAll but it's not exposed in UI
   */
  const handleRegenerateAll = () => {
    // eslint-disable-next-line no-restricted-globals
    if (confirm('This will regenerate all 6 buckets from scratch. Continue?')) {
      handleGenerateBuckets();
    }
  };

  /**
   * Submit all buckets
   */
  const handleSubmit = async () => {
    setFlowState('generating');
    setLoadingMessage('Saving your marketing buckets...');

    try {
      const payload = {
        email: userEmail,
        contextQuestions: contextAnswers,
        buckets: buckets,
        metadata: metadata
      };

      console.log('=== SUBMITTING BUCKETS ===');
      console.log('Payload:', payload);

      const response = await fetch(
        'https://automation.connectingpieces.com/webhook/connect-ai-marketing-buckets-save',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );

      if (response.ok) {
        console.log('✅ Buckets saved successfully');
        
        // In onboarding mode, complete onboarding
        if (mode === 'onboarding') {
          console.log('Onboarding complete - calling onComplete...');
          if (onComplete) {
            onComplete();
          }
        } else {
          // Update mode
          if (onSave) {
            onSave({ marketingBuckets: payload });
          }
          setFlowState('viewing');
        }
      } else {
        throw new Error(`Submission failed: ${response.status}`);
      }
    } catch (error) {
      console.error('Error submitting buckets:', error);
      alert('Failed to save marketing buckets. Please try again.');
      setFlowState('review');
    }
  };

  /**
   * Handle re-run from viewing mode
   */
  const handleRerun = () => {
    setFlowState('questions');
    setCurrentQuestionIndex(0);
    setContextAnswers({ endResult: '', bigProblems: '', solutions: '' });
    setBuckets([]);
    setMetadata(null);
  };

  // ===== RENDER STATES =====

  /**
   * LOADING STATE
   */
  if (flowState === 'loading') {
    return (
      <LoadingScreen
        message={loadingMessage}
        logoUrl={logoUrl}
      />
    );
  }

  /**
   * GENERATING STATE
   */
  if (flowState === 'generating') {
    return (
      <AIProcessingScreen
        message={loadingMessage}
        subMessage="This usually takes about 30 seconds..."
        logoUrl={logoUrl}
      />
    );
  }

  /**
   * AI HELPER ACTIVE
   */
  if (aiHelperActive && aiHelperQuestion) {
    // Context question helpers
    if (aiHelperQuestion.key === 'endResult') {
      return (
        <AISelectionScreen
          section="buckets.endResult"
          sectionTitle="Part 5: Marketing Buckets"
          superPowerData={superPowerData}
          buyerProfileData={buyerProfileData}
          audienceAnswer={audienceAnswer}
          questionContext={{
            question: "What's the ultimate end result you help your clients achieve?",
            description: "The transformation or outcome they experience after working with you"
          }}
          onComplete={handleAIHelperComplete}
          onSkip={() => {
            setAiHelperActive(false);
            setAiHelperQuestion(null);
          }}
          logoUrl={logoUrl}
        />
      );
    }
    
    if (aiHelperQuestion.key === 'bigProblems') {
      return (
        <AISelectionScreen
          section="buckets.bigProblems"
          sectionTitle="Part 5: Marketing Buckets"
          buyerProfileData={buyerProfileData}
          audienceAnswer={audienceAnswer}
          questionContext={{
            question: "What are the big problems they face trying to achieve this themselves?",
            description: "The obstacles or challenges that stop them from getting the result on their own"
          }}
          onComplete={handleAIHelperComplete}
          onSkip={() => {
            setAiHelperActive(false);
            setAiHelperQuestion(null);
          }}
          logoUrl={logoUrl}
        />
      );
    }
    
    if (aiHelperQuestion.key === 'solutions') {
      return (
        <AISelectionScreen
          section="buckets.solutions"
          sectionTitle="Part 5: Marketing Buckets"
          superPowerData={superPowerData}
          audienceAnswer={audienceAnswer}
          questionContext={{
            question: "What are some of the things you do to help them reach this end result?",
            description: "Your approach, methodology, or what makes your help effective"
          }}
          onComplete={handleAIHelperComplete}
          onSkip={() => {
            setAiHelperActive(false);
            setAiHelperQuestion(null);
          }}
          logoUrl={logoUrl}
        />
      );
    }
    
    // Holistic refinement
    if (aiHelperQuestion.key === 'holistic-refinement') {
      return (
        <AISelectionScreen
          section="buckets.holisticRefinement"
          sectionTitle="Part 5: Marketing Buckets"
          allBuckets={aiHelperQuestion.allBuckets}
          superPowerData={superPowerData}
          buyerProfileData={buyerProfileData}
          audienceAnswer={audienceAnswer}
          contextAnswers={contextAnswers}
          skipPasteScreen={true}  // Skip Step 2 - they'll manually copy/paste into review screen
          questionContext={{
            question: "Refine All 6 Buckets",
            description: "Review for overlaps, urgency, and clarity"
          }}
          onComplete={handleHolisticRefinementComplete}
          onSkip={() => {
            setAiHelperActive(false);
            setAiHelperQuestion(null);
          }}
          logoUrl={logoUrl}
        />
      );
    }
  }

  /**
   * VIEW/EDIT EXISTING BUCKETS
   */
  if (flowState === 'viewing' && existingBuckets) {
    if (isEditMode) {
      return (
        <div className="App">
          <SectionLayout
            title="Edit Marketing Buckets (JSON)"
            logoUrl={logoUrl}
            progress={progress}
          >
            <JsonFieldEditor
              value={editedJson}
              onChange={setEditedJson}
              onSave={async () => {
                try {
                  const parsed = JSON.parse(editedJson);
                  setExistingBuckets(parsed);
                  setIsEditMode(false);
                  alert('Buckets updated!');
                } catch (error) {
                  alert('Invalid JSON format');
                }
              }}
              onCancel={() => setIsEditMode(false)}
              fieldName="Marketing Buckets"
            />
          </SectionLayout>
        </div>
      );
    }

    const bucketsList = existingBuckets.buckets || [];

    return (
      <div className="App">
        <SectionLayout
          title="Part 5: Marketing Buckets"
          subtitle="Your 6 Marketing Themes"
          logoUrl={logoUrl}
          progress={progress}
        >
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            
            {bucketsList.map((bucket, idx) => (
              <div key={idx} style={{
                background: '#f8f9fd',
                padding: '20px',
                borderRadius: '12px',
                marginBottom: '16px'
              }}>
                <h3 style={{ fontSize: '18px', marginBottom: '8px' }}>
                  {bucket.number}. {bucket.name}
                </h3>
                <p style={{ color: '#4a4a5e', margin: '0 0 8px 0' }}>
                  {bucket.description || bucket.summary}
                </p>
                {bucket.rationale && (
                  <p style={{ color: '#667eea', fontSize: '14px', margin: 0 }}>
                    <strong>Why:</strong> {bucket.rationale}
                  </p>
                )}
              </div>
            ))}

            <div style={{
              display: 'flex',
              gap: '12px',
              justifyContent: 'center',
              marginTop: '32px'
            }}>
              <button
                onClick={() => {
                  setEditedJson(JSON.stringify(existingBuckets, null, 2));
                  setIsEditMode(true);
                }}
                style={{
                  padding: '12px 24px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}
              >
                📝 View/Edit JSON
              </button>
              <button
                onClick={handleRerun}
                style={{
                  padding: '12px 24px',
                  background: '#10b981',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}
              >
                🔄 Re-run Generation
              </button>
            </div>
          </div>
        </SectionLayout>
      </div>
    );
  }

  /**
   * CONTEXT QUESTIONS STATE (3 questions)
   */
  if (flowState === 'questions') {
    const questionConfigs = [
      {
        key: 'endResult',
        title: "What's the ultimate end result you help your clients achieve?",
        description: "The transformation or outcome they experience after working with you",
        example: "A sustainable, aligned business that consistently attracts ideal clients without burnout or guesswork",
        aiHelperText: "🤖 Get AI suggestion based on my SuperPowers",
        required: true
      },
      {
        key: 'bigProblems',
        title: "What are the big problems they face trying to achieve this themselves?",
        description: "The obstacles or challenges that stop them from getting the result on their own",
        example: "Unclear positioning, offers that don't convert, inconsistent lead generation, overwhelm from conflicting advice",
        aiHelperText: "🤖 Suggest based on my Buyer Profile",
        required: true
      },
      {
        key: 'solutions',
        title: "What are some of the things you do to help them reach this end result?",
        description: "Your approach, methodology, or what makes your help effective",
        example: "Help them test offers before building, connect their existing pieces in the right order, provide clear positioning frameworks",
        aiHelperText: "🤖 Suggest based on my approach",
        required: true  // Changed from false - Q3 should be answered
      }
    ];

    const currentConfig = questionConfigs[currentQuestionIndex];
    const currentAnswer = contextAnswers[currentConfig.key];

    return (
      <div className="App">
        <SectionLayout
          title="Part 5: Marketing Buckets"
          subtitle={`Question ${currentQuestionIndex + 1} of 3`}
          logoUrl={logoUrl}
          progress={progress}
        >
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            
            <h2 style={{ fontSize: '24px', marginBottom: '12px' }}>
              {currentConfig.title}
            </h2>
            <p style={{ color: '#4a4a5e', marginBottom: '16px' }}>
              {currentConfig.description}
            </p>
            
            <div style={{
              background: '#f8f9fd',
              padding: '16px',
              borderRadius: '8px',
              marginBottom: '24px'
            }}>
              <p style={{ fontSize: '14px', color: '#667eea', fontWeight: 600, marginBottom: '8px' }}>
                Example:
              </p>
              <p style={{ fontSize: '14px', color: '#4a4a5e', fontStyle: 'italic', margin: 0 }}>
                {currentConfig.example}
              </p>
            </div>

            <div style={{ marginBottom: '16px', textAlign: 'center' }}>
              <button
                onClick={() => handleAIHelperClick(currentConfig.key)}
                style={{
                  padding: '12px 24px',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  cursor: 'pointer',
                  marginRight: currentConfig.required ? '0' : '12px'
                }}
              >
                {currentConfig.aiHelperText}
              </button>
              {!currentConfig.required && (
                <button
                  onClick={handleSkipQuestion}
                  style={{
                    padding: '12px 24px',
                    background: '#e5e7f5',
                    color: '#4a4a5e',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '14px',
                    cursor: 'pointer'
                  }}
                >
                  Skip this question
                </button>
              )}
            </div>

            <div style={{ marginBottom: '32px' }}>
              <textarea
                value={currentAnswer}
                onChange={(e) => handleAnswerChange(currentConfig.key, e.target.value)}
                placeholder={`Describe ${currentConfig.key === 'endResult' ? 'the end result' : currentConfig.key === 'bigProblems' ? 'the big problems' : 'what you do'}...`}
                rows={6}
                style={{
                  width: '100%',
                  padding: '16px',
                  fontSize: '16px',
                  borderRadius: '8px',
                  border: '2px solid #e5e7f5',
                  fontFamily: 'inherit'
                }}
              />
              <div style={{ fontSize: '14px', color: '#9ca3af', marginTop: '8px' }}>
                {currentAnswer.length} characters
              </div>
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'space-between'
            }}>
              <button
                onClick={handlePreviousQuestion}
                style={{
                  padding: '12px 24px',
                  background: '#e5e7f5',
                  color: '#4a4a5e',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}
              >
                ← Previous
              </button>
              <button
                onClick={handleNextQuestion}
                disabled={currentConfig.required && !currentAnswer.trim()}
                style={{
                  padding: '12px 24px',
                  background: (currentConfig.required && !currentAnswer.trim())
                    ? '#d1d5db'
                    : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: (currentConfig.required && !currentAnswer.trim()) ? 'not-allowed' : 'pointer',
                  opacity: (currentConfig.required && !currentAnswer.trim()) ? 0.6 : 1
                }}
              >
                {currentQuestionIndex < 2 ? 'Next →' : '✨ Generate Buckets'}
              </button>
            </div>
          </div>
        </SectionLayout>
      </div>
    );
  }

  /**
   * REVIEW/EDIT ALL 6 BUCKETS STATE
   */
  if (flowState === 'review') {
    return (
      <div className="App">
        <SectionLayout
          title="Part 5: Marketing Buckets"
          subtitle="Review & Edit Your 6 Marketing Themes"
          logoUrl={logoUrl}
          progress={progress}
        >
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            
            {/* All 6 buckets */}
            {buckets.map((bucket, idx) => (
              <div key={idx} style={{
                background: '#f8f9fd',
                padding: '24px',
                borderRadius: '12px',
                marginBottom: '20px',
                border: '2px solid #e5e7f5'
              }}>
                <h3 style={{
                  fontSize: '16px',
                  fontWeight: 600,
                  color: '#667eea',
                  marginBottom: '12px'
                }}>
                  Bucket {bucket.number}
                </h3>

                <div style={{ marginBottom: '16px' }}>
                  <label style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: 600,
                    marginBottom: '8px'
                  }}>
                    Name
                  </label>
                  <input
                    type="text"
                    value={bucket.name}
                    onChange={(e) => handleBucketChange(idx, 'name', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px',
                      fontSize: '16px',
                      borderRadius: '8px',
                      border: '2px solid #e5e7f5'
                    }}
                  />
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <label style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: 600,
                    marginBottom: '8px'
                  }}>
                    Description
                  </label>
                  <textarea
                    value={bucket.description || bucket.summary || ''}
                    onChange={(e) => handleBucketChange(idx, 'description', e.target.value)}
                    rows={3}
                    style={{
                      width: '100%',
                      padding: '12px',
                      fontSize: '14px',
                      borderRadius: '8px',
                      border: '2px solid #e5e7f5',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                {bucket.rationale && (
                  <div style={{ marginBottom: '16px' }}>
                    <label style={{
                      display: 'block',
                      fontSize: '14px',
                      fontWeight: 600,
                      marginBottom: '8px'
                    }}>
                      Rationale
                    </label>
                    <textarea
                      value={bucket.rationale}
                      onChange={(e) => handleBucketChange(idx, 'rationale', e.target.value)}
                      rows={2}
                      style={{
                        width: '100%',
                        padding: '12px',
                        fontSize: '14px',
                        borderRadius: '8px',
                        border: '2px solid #e5e7f5',
                        fontFamily: 'inherit'
                      }}
                    />
                  </div>
                )}
              </div>
            ))}

            {/* Refine All 6 button */}
            <div style={{ 
              textAlign: 'center', 
              margin: '32px 0'
            }}>
              <button
                onClick={handleRefineAllWithAI}
                style={{
                  padding: '14px 32px',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '15px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)'
                }}
              >
                🤖 Refine All 6 with My AI
              </button>
            </div>

            {/* Navigation */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: '32px'
            }}>
              <button
                onClick={() => {
                  setFlowState('questions');
                  setCurrentQuestionIndex(2);
                }}
                style={{
                  padding: '12px 24px',
                  background: '#e5e7f5',
                  color: '#4a4a5e',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}
              >
                ← Back to Questions
              </button>
              <button
                onClick={handleSubmit}
                style={{
                  padding: '12px 24px',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '16px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                ✅ Save All 6 Buckets
              </button>
            </div>
          </div>
        </SectionLayout>
      </div>
    );
  }

  // Fallback
  return (
    <LoadingScreen
      message="Loading..."
      logoUrl={logoUrl}
    />
  );
}