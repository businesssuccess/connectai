import React, { useState, useEffect } from 'react';
import SectionLayout from '../shared/SectionLayout';
import LoadingScreen from '../shared/LoadingScreen';
import AIProcessingScreen from '../shared/AIProcessingScreen';
import AISelectionScreen from '../shared/AISelectionScreen';
import JsonFieldEditor from '../shared/JsonFieldEditor';
import { debugLog } from '../../../utils/auth';

/**
 * VoiceSection Component - Enhanced Sample-First Flow
 * 
 * Part 4 of 5 - Your Voice
 * 
 * FLOW:
 * 1. Sample Upload (optional but recommended)
 * 2. AI Sample Analysis (if samples provided) → 30 seconds
 * 3. Voice Questions (10 + 2 for email signature)
 *    - Pre-filled if samples analyzed
 *    - AI helpers available (but hidden by default)
 * 4. Submit → AI generates full Voice Map JSON → 1-2 minutes
 * 5. Review/Edit (view highlights or edit JSON)
 * 
 * AI HELPERS:
 * - Hidden by default (samples already analyzed with AI)
 * - Can be enabled per question by setting showAIHelper: true
 * - Button appears below textarea when enabled
 * - Useful for questions that need different approach
 * 
 * WEBHOOKS:
 * - Sample Analysis: /connect-ai-voice-analyze-samples (30 sec)
 * - Final Voice Map: /connect-ai-voice-section-save (1-2 min)
 * 
 * STORAGE:
 * - Google Sheets column: YourVoice (JSON)
 * - Includes: samples, extracted patterns, answers, full voice map
 */

// Define 10 voice questions + 2 email questions
const VOICE_QUESTIONS = [
  {
    number: 1,
    key: 'q1_readerFeeling',
    question: "What do you want people to feel when they read or hear from you?",
    description: "The emotional response you want to create in your audience",
    example: "Calm, clear, and grounded · Inspired and motivated · Understood and supported",
    placeholder: "Describe the feeling or emotion you want to create...",
    hasAIHelper: true,
    showAIHelper: false, // Hidden since samples already analyzed
    aiHelperText: "🤖 Get AI suggestion based on your SuperPowers",
    aiHelperKey: 'voice.readerFeeling'
  },
  {
    number: 2,
    key: 'q2_voicePersonality',
    question: "How would you describe your communication style?",
    description: "The overall personality of your voice",
    example: "Warm and encouraging · Direct and challenging · Thoughtful and analytical",
    placeholder: "Choose the style that feels most natural to you...",
    hasAIHelper: true,
    showAIHelper: false,
    aiHelperText: "🤖 Get AI suggestion based on your work",
    aiHelperKey: 'voice.personality'
  },
  {
    number: 3,
    key: 'q3_energyRhythm',
    question: "What's your natural writing energy and rhythm?",
    description: "Sentence patterns and energy level",
    example: "Short punchy sentences with high energy · Flowing conversational with calm confidence · Mix of both",
    placeholder: "Describe your sentence style and energy...",
    hasAIHelper: true,
    showAIHelper: false,
    aiHelperText: "🤖 Analyze my writing samples",
    aiHelperKey: 'voice.energyRhythm'
  },
  {
    number: 4,
    key: 'q4_commonPhrases',
    question: "What words or phrases do you use often?",
    description: "Your signature phrases (3-5 examples)",
    example: "\"hasn't fully clicked yet\" · \"make sense of\" · \"the pieces are there\" · \"calm and connected\"",
    placeholder: "List 3-5 phrases you find yourself using repeatedly...",
    hasAIHelper: true,
    showAIHelper: false,
    aiHelperText: "🤖 Extract from my writing samples",
    aiHelperKey: 'voice.commonPhrases'
  },
  {
    number: 5,
    key: 'q5_metaphorPreference',
    question: "What comparisons or analogies do you naturally use?",
    description: "Your metaphor themes",
    example: "LEGO pieces and building · Journeys and paths · Before/after transformations",
    placeholder: "Describe the types of comparisons you make...",
    hasAIHelper: true,
    showAIHelper: false,
    aiHelperText: "🤖 Identify from my samples",
    aiHelperKey: 'voice.metaphors'
  },
  {
    number: 6,
    key: 'q6_formalityLevel',
    question: "Do you write like you're talking to a friend or a colleague?",
    description: "Your formality level",
    example: "Casual friend · Professional colleague · Professional but warm · Formal expert",
    placeholder: "Describe your level of formality...",
    hasAIHelper: true,
    showAIHelper: false,
    aiHelperText: "🤖 Analyze from samples",
    aiHelperKey: 'voice.formality'
  },
  {
    number: 7,
    key: 'q7_humorEdge',
    question: "Do you use humor, playfulness, or stay straightforward?",
    description: "Your humor and edge tolerance",
    example: "Playful and witty · Subtle relatable humor · Straightforward no jokes · Sarcastic with edge",
    placeholder: "Describe your approach to humor...",
    hasAIHelper: true,
    showAIHelper: false,
    aiHelperText: "🤖 Detect from samples",
    aiHelperKey: 'voice.humor'
  },
  {
    number: 8,
    key: 'q8_storytellingStyle',
    question: "How do you share stories or examples?",
    description: "Your storytelling approach",
    example: "Principle-driven with brief examples · Personal stories upfront · Skip stories, go straight to advice",
    placeholder: "Describe your storytelling style...",
    hasAIHelper: true,
    showAIHelper: false,
    aiHelperText: "🤖 Identify from samples",
    aiHelperKey: 'voice.storytelling'
  },
  {
    number: 9,
    key: 'q9_vulnerabilityLevel',
    question: "How personal do you get in your writing?",
    description: "Your vulnerability level",
    example: "Honest but not oversharing · Very personal and vulnerable · Professional with minimal personal",
    placeholder: "Describe how much you share personally...",
    hasAIHelper: true,
    showAIHelper: false,
    aiHelperText: "🤖 Analyze from samples",
    aiHelperKey: 'voice.vulnerability'
  },
  {
    number: 10,
    key: 'q10_reassuranceLine',
    question: "If your ideal client was struggling, what would you say to reassure them?",
    description: "Your signature reassurance (10-second message)",
    example: "\"You're not behind - your business just needs the pieces connected\" · \"Everyone feels this way at first\"",
    placeholder: "Write your reassurance message...",
    hasAIHelper: true,
    showAIHelper: false,
    aiHelperText: "🤖 Suggest based on my SuperPowers",
    aiHelperKey: 'voice.reassurance'
  }
];

const EMAIL_QUESTIONS = [
  {
    number: 11,
    key: 'q11_signOff',
    question: "Choose your email sign-off",
    example: "Warmly · Best · Cheers · Kind regards · Sincerely",
    placeholder: "e.g., Warmly, Best, Cheers"
  },
  {
    number: 12,
    key: 'q12_signOffName',
    question: "Choose your sign-off name",
    example: "Your first name, full name, or nickname",
    placeholder: "e.g., Adam, Adam Boag"
  }
];

const ALL_QUESTIONS = [...VOICE_QUESTIONS, ...EMAIL_QUESTIONS];

export default function VoiceSection({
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
  const [flowState, setFlowState] = useState('loading'); // loading | samples | analyzing | input | ai-helper | processing | viewing
  const [loadingMessage, setLoadingMessage] = useState('Loading your information...');
  
  // Sample upload state
  const [samples, setSamples] = useState({
    email: '',
    social: '',
    group: '',
    other: ''
  });
  const [samplesProvided, setSamplesProvided] = useState(false);
  const [extractedFromSamples, setExtractedFromSamples] = useState(null);
  
  // Question state
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  
  // AI helper state
  const [aiHelperActive, setAiHelperActive] = useState(false);
  const [aiHelperQuestion, setAiHelperQuestion] = useState(null);
  
  // Context data
  const [audienceAnswer, setAudienceAnswer] = useState('');
  const [topDogName, setTopDogName] = useState('');
  const [topDogDifferent, setTopDogDifferent] = useState('');
  const [buyerProfileData, setBuyerProfileData] = useState(null);
  const [superPowerData, setSuperPowerData] = useState(null);
  
  // View/edit mode
  const [existingVoice, setExistingVoice] = useState(null);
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
      debugLog('=== Loading Voice Section Data ===');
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
      if (data.GuruDifferent) {
        setTopDogDifferent(data.GuruDifferent);
      }
      // Handle BuyerProfile (JSON or old text format)
      if (data.BuyerProfile) {
        try {
          const buyerProfile = typeof data.BuyerProfile === 'string'
            ? JSON.parse(data.BuyerProfile)
            : data.BuyerProfile;
          setBuyerProfileData(buyerProfile);
          console.log('✅ Loaded BuyerProfile (JSON format)');
        } catch (error) {
          console.warn('⚠️ BuyerProfile is not JSON (probably old text format):', error.message);
          console.log('BuyerProfile value:', data.BuyerProfile.substring(0, 100) + '...');
          // Set to null - Voice section will work without it
          setBuyerProfileData(null);
        }
      }
      
      // Handle SuperPower (JSON or old text format)
      if (data.SuperPower) {
        try {
          const superPower = typeof data.SuperPower === 'string'
            ? JSON.parse(data.SuperPower)
            : data.SuperPower;
          setSuperPowerData(superPower);
          console.log('✅ Loaded SuperPower (JSON format)');
        } catch (error) {
          console.warn('⚠️ SuperPower is not JSON (probably old text format):', error.message);
          console.log('SuperPower value:', data.SuperPower.substring(0, 100) + '...');
          // Set to null - Voice section will work without it
          setSuperPowerData(null);
        }
      }

      // Check for existing voice data
      if (data.YourVoice) {
        const voiceData = typeof data.YourVoice === 'string'
          ? JSON.parse(data.YourVoice)
          : data.YourVoice;
        
        setExistingVoice(voiceData);

        if (mode === 'update') {
          // Update mode - show view/edit screen
          setFlowState('viewing');
        } else {
          // Onboarding mode - start fresh
          setFlowState('samples');
        }
      } else {
        // No existing data - start with samples
        setFlowState('samples');
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      alert('Failed to load your information. Please try again.');
      setFlowState('samples'); // Fallback to samples screen
    }
  };

  /**
   * Handle sample input changes
   */
  const handleSampleChange = (key, value) => {
    setSamples(prev => ({
      ...prev,
      [key]: value
    }));
  };

  /**
   * Skip samples - go straight to questions
   */
  const handleSkipSamples = () => {
    setSamplesProvided(false);
    setFlowState('input');
  };

  /**
   * Analyze samples with AI
   */
  const handleAnalyzeSamples = async () => {
    // Check if at least one sample provided
    const hasSamples = Object.values(samples).some(s => s.trim());
    
    if (!hasSamples) {
      alert('Please provide at least one writing sample to analyze.');
      return;
    }

    setFlowState('analyzing');
    setLoadingMessage('Analyzing your writing samples...');

    try {
      const payload = {
        email: userEmail,
        samples: samples,
        context: {
          audience: audienceAnswer,
          topDog: topDogName,
          superPowers: superPowerData,
          buyerProfile: buyerProfileData
        }
      };

      console.log('=== ANALYZING SAMPLES ===');
      console.log('Payload:', payload);

      const response = await fetch(
        'https://automation.connectingpieces.com/webhook/connect-ai-voice-analyze-samples',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );

      if (response.ok) {
        const result = await response.json();
        console.log('Sample analysis result:', result);
        
        // Store extracted patterns
        setExtractedFromSamples(result.extractedPatterns || result.extractedFromSamples || result);
        setSamplesProvided(true);
        
        // Pre-fill answers from suggestedAnswers (if provided)
        if (result.suggestedAnswers) {
          console.log('✅ Using suggested answers from webhook');
          setAnswers({
            q1_readerFeeling: result.suggestedAnswers.q1_readerFeeling || '',
            q2_voicePersonality: result.suggestedAnswers.q2_voicePersonality || '',
            q3_energyRhythm: result.suggestedAnswers.q3_energyRhythm || '',
            q4_commonPhrases: result.suggestedAnswers.q4_commonPhrases || '',
            q5_metaphorPreference: result.suggestedAnswers.q5_metaphorPreference || '',
            q6_formalityLevel: result.suggestedAnswers.q6_formalityLevel || '',
            q7_humorEdge: result.suggestedAnswers.q7_humorEdge || '',
            q8_storytellingStyle: result.suggestedAnswers.q8_storytellingStyle || '',
            q9_vulnerabilityLevel: result.suggestedAnswers.q9_vulnerabilityLevel || '',
            q10_reassuranceLine: result.suggestedAnswers.q10_reassuranceLine || '',
            q11_signOff: '',  // User fills
            q12_signOffName: userFirstName  // Pre-fill with first name
          });
        } else if (result.extractedFromSamples || result.extractedPatterns) {
          // Fallback: Build answers from extracted patterns (old format)
          console.log('⚠️ Using extracted patterns (old format)');
          const extracted = result.extractedFromSamples || result.extractedPatterns || result;
          setAnswers({
            q1_readerFeeling: extracted.desiredFeeling || '',
            q2_voicePersonality: extracted.tonePersonality || '',
            q3_energyRhythm: extracted.energyLevel 
              ? `${extracted.sentenceRhythm || ''} with ${extracted.energyLevel}`
              : extracted.sentenceRhythm || '',
            q4_commonPhrases: Array.isArray(extracted.commonPhrases) 
              ? extracted.commonPhrases.join(' · ') 
              : extracted.commonPhrases || '',
            q5_metaphorPreference: Array.isArray(extracted.metaphorThemes)
              ? extracted.metaphorThemes.join(' · ')
              : extracted.metaphorThemes || '',
            q6_formalityLevel: extracted.formalityLevel || '',
            q7_humorEdge: extracted.humorStyle || '',
            q8_storytellingStyle: extracted.storytellingApproach || '',
            q9_vulnerabilityLevel: extracted.vulnerabilityLevel || '',
            q10_reassuranceLine: '',  // Leave blank for user
            q11_signOff: '',
            q12_signOffName: userFirstName
          });
        }

        setFlowState('input');
      } else {
        throw new Error(`Analysis failed: ${response.status}`);
      }
    } catch (error) {
      console.error('Error analyzing samples:', error);
      alert('Failed to analyze samples. Please try again or skip to questions.');
      setFlowState('samples');
    }
  };

  /**
   * Handle answer changes
   */
  const handleAnswerChange = (key, value) => {
    setAnswers(prev => ({
      ...prev,
      [key]: value
    }));
  };

  /**
   * Navigate to previous question
   */
  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    } else if (onBack) {
      onBack();
    }
  };

  /**
   * Navigate to next question or submit
   */
  const handleNext = () => {
    const currentQuestion = ALL_QUESTIONS[currentQuestionIndex];
    const answer = answers[currentQuestion.key];

    // Validate answer
    if (!answer || !answer.trim()) {
      alert('Please provide an answer before continuing.');
      return;
    }

    // If last question, submit
    if (currentQuestionIndex === ALL_QUESTIONS.length - 1) {
      handleSubmit();
    } else {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  /**
   * Handle AI helper click
   */
  const handleAIHelperClick = () => {
    const currentQuestion = ALL_QUESTIONS[currentQuestionIndex];
    setAiHelperQuestion(currentQuestion);
    setAiHelperActive(true);
  };

  /**
   * Handle AI helper completion
   */
  const handleAIHelperComplete = (aiResponse) => {
    const currentQuestion = aiHelperQuestion;
    
    // Clean and set answer
    const cleaned = aiResponse.trim();
    setAnswers(prev => ({
      ...prev,
      [currentQuestion.key]: cleaned
    }));

    // Close AI helper
    setAiHelperActive(false);
    setAiHelperQuestion(null);
  };

  /**
   * Submit all answers to generate voice map
   */
  const handleSubmit = async () => {
    setFlowState('processing');
    setLoadingMessage('Connect AI is building your voice map... This will take 1-2 minutes.');

    try {
      const payload = {
        email: userEmail,
        samples: samples,
        extractedFromSamples: extractedFromSamples,
        questionAnswers: answers,
        context: {
          audience: audienceAnswer,
          topDog: topDogName,
          topDogDifferent: topDogDifferent,
          buyerProfile: buyerProfileData,
          superPowers: superPowerData
        }
      };

      console.log('=== SUBMITTING VOICE DATA ===');
      console.log('Payload:', payload);

      const response = await fetch(
        'https://automation.connectingpieces.com/webhook/connect-ai-voice-section-save',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );

      if (response.ok) {
        console.log('✅ Voice section submitted successfully');
        
        const responseData = await response.json();
        console.log('Response from webhook:', responseData);

        console.log('=== NAVIGATION DEBUG ===');
        console.log('mode:', mode);
        console.log('onComplete exists?', !!onComplete);
        console.log('onSave exists?', !!onSave);

        // In onboarding mode, call onComplete to advance to next section
        if (mode === 'onboarding') {
          console.log('In onboarding mode - calling onComplete...');
          if (onComplete) {
            console.log('Calling onComplete() to advance to Part 5 (Buckets)...');
            onComplete();
            console.log('onComplete() called - parent should navigate now');
          } else {
            console.error('❌ onComplete is not defined! Cannot advance.');
            setFlowState('input');
          }
        } else {
          // Update mode - show viewing screen
          console.log('In update mode - checking for onSave...');
          if (onSave) {
            console.log('Calling onSave...');
            onSave({ yourVoice: responseData });
            console.log('onSave called');
            setFlowState('viewing');
          } else {
            setFlowState('input');
          }
        }

        console.log('=== NAVIGATION DEBUG END ===');
      } else {
        throw new Error(`Submission failed: ${response.status}`);
      }
    } catch (error) {
      console.error('Error submitting voice data:', error);
      alert('There was an error saving your answers. Please try again.');
      setFlowState('input');
    }
  };

  /**
   * Handle re-run from viewing mode
   */
  const handleRerun = () => {
    setFlowState('samples');
    setCurrentQuestionIndex(0);
    setSamples({ email: '', social: '', group: '', other: '' });
    setExtractedFromSamples(null);
    setAnswers({});
  };

  /**
   * Handle edit JSON
   */
  const handleEditJson = () => {
    setEditedJson(JSON.stringify(existingVoice, null, 2));
    setIsEditMode(true);
  };

  /**
   * Handle save edited JSON
   */
  const handleSaveEditedJson = async () => {
    try {
      const parsed = JSON.parse(editedJson);
      
      // Save to webhook
      const response = await fetch(
        'https://automation.connectingpieces.com/webhook/update-voice-profile',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: userEmail,
            yourVoice: parsed
          })
        }
      );

      if (response.ok) {
        setExistingVoice(parsed);
        setIsEditMode(false);
        alert('Voice profile updated successfully!');
      } else {
        throw new Error('Failed to save');
      }
    } catch (error) {
      console.error('Error saving JSON:', error);
      alert('Error saving changes. Please check your JSON format.');
    }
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
   * SAMPLE ANALYSIS STATE
   */
  if (flowState === 'analyzing') {
    return (
      <AIProcessingScreen
        message={loadingMessage}
        subMessage="This usually takes about 30 seconds..."
        logoUrl={logoUrl}
      />
    );
  }

  /**
   * FINAL PROCESSING STATE
   */
  if (flowState === 'processing') {
    return (
      <AIProcessingScreen
        message={loadingMessage}
        subMessage="⏱️ This usually takes 1-2 minutes"
        warningMessage="⚠️ Please don't close this window"
        logoUrl={logoUrl}
      />
    );
  }

  /**
   * VIEW/EDIT MODE
   */
  if (flowState === 'viewing' && existingVoice) {
    if (isEditMode) {
      return (
        <div className="App">
          <SectionLayout
            title="Edit Voice Profile (JSON)"
            logoUrl={logoUrl}
            progress={progress}
          >
            <JsonFieldEditor
              value={editedJson}
              onChange={setEditedJson}
              onSave={handleSaveEditedJson}
              onCancel={() => setIsEditMode(false)}
              fieldName="Voice Profile"
            />
          </SectionLayout>
        </div>
      );
    }

    // View mode - show highlights
    const voiceMap = existingVoice.voiceMap || {};
    const coreVoice = voiceMap.coreVoice || {};
    const lexicon = voiceMap.signatureLexicon || {};
    const examples = voiceMap.voiceExamples || [];

    return (
      <div className="App">
        <SectionLayout
          title="Part 4: Your Voice"
          subtitle="Voice Profile Generated"
          logoUrl={logoUrl}
          progress={progress}
        >
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            
            {/* Core Voice */}
            <div style={{
              background: '#f8f9fd',
              padding: '24px',
              borderRadius: '12px',
              marginBottom: '24px'
            }}>
              <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>✨ Your Voice Identity</h3>
              <p><strong>Desired Feeling:</strong> {coreVoice.desiredReaderFeeling}</p>
              <p><strong>Personality:</strong> {coreVoice.voicePersonality}</p>
              <p><strong>Energy:</strong> {coreVoice.energyLevel}</p>
              <p><strong>Formality:</strong> {coreVoice.formalityLevel}</p>
            </div>

            {/* Signature Phrases */}
            {lexicon.commonPhrases && lexicon.commonPhrases.length > 0 && (
              <div style={{
                background: '#f8f9fd',
                padding: '24px',
                borderRadius: '12px',
                marginBottom: '24px'
              }}>
                <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>💬 Your Signature Phrases</h3>
                <ul>
                  {lexicon.commonPhrases.map((phrase, idx) => (
                    <li key={idx}>{phrase}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Example Transformations */}
            {examples.length > 0 && (
              <div style={{
                background: '#f8f9fd',
                padding: '24px',
                borderRadius: '12px',
                marginBottom: '24px'
              }}>
                <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>📝 Example Transformations</h3>
                {examples.slice(0, 2).map((ex, idx) => (
                  <div key={idx} style={{ marginBottom: '16px' }}>
                    <p><strong>{ex.contentType}:</strong></p>
                    <p style={{ color: '#666', fontSize: '14px' }}>Generic: "{ex.generic}"</p>
                    <p style={{ color: '#10b981', fontSize: '14px' }}>Yours: "{ex.yours}"</p>
                  </div>
                ))}
              </div>
            )}

            {/* Action Buttons */}
            <div style={{
              display: 'flex',
              gap: '12px',
              justifyContent: 'center',
              marginTop: '32px'
            }}>
              <button
                onClick={handleEditJson}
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
                🔄 Re-run Analysis
              </button>
              {mode === 'onboarding' && onComplete && (
                <button
                  onClick={onComplete}
                  style={{
                    padding: '12px 24px',
                    background: '#764ba2',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer'
                  }}
                >
                  Continue to Buckets →
                </button>
              )}
            </div>
          </div>
        </SectionLayout>
      </div>
    );
  }

  /**
   * AI HELPER ACTIVE
   */
  if (aiHelperActive && aiHelperQuestion) {
    return (
      <AISelectionScreen
        section={aiHelperQuestion.aiHelperKey}
        sectionTitle="Part 4: Your Voice"
        topDogName={topDogName}
        audienceAnswer={audienceAnswer}
        samples={samples}
        superPowerData={superPowerData}
        buyerProfileData={buyerProfileData}
        questionContext={{
          question: aiHelperQuestion.question,
          description: aiHelperQuestion.description,
          example: aiHelperQuestion.example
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

  /**
   * SAMPLE UPLOAD SCREEN
   */
  if (flowState === 'samples') {
    return (
      <div className="App">
        <SectionLayout
          title="Part 4: Your Voice"
          subtitle="Get the Most Accurate Voice Map"
          logoUrl={logoUrl}
          progress={progress}
        >
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            
            {/* Info Card */}
            <div style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              padding: '24px',
              borderRadius: '12px',
              marginBottom: '32px',
              textAlign: 'center'
            }}>
              <h3 style={{ fontSize: '20px', marginBottom: '12px' }}>
                🎯 Want the most accurate voice map?
              </h3>
              <p style={{ fontSize: '16px', margin: 0 }}>
                Upload 2-4 samples of your actual writing so AI can analyze your real voice - not what you think your voice is.
              </p>
            </div>

            {/* Sample Upload Fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              
              {/* Email Sample */}
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '16px',
                  fontWeight: 600,
                  marginBottom: '8px'
                }}>
                  📧 Email Sample
                </label>
                <textarea
                  value={samples.email}
                  onChange={(e) => handleSampleChange('email', e.target.value)}
                  placeholder="Paste a sample email you've sent to clients or prospects..."
                  rows={6}
                  style={{
                    width: '100%',
                    padding: '12px',
                    fontSize: '14px',
                    borderRadius: '8px',
                    border: '2px solid #e5e7f5'
                  }}
                />
              </div>

              {/* Social Media Sample */}
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '16px',
                  fontWeight: 600,
                  marginBottom: '8px'
                }}>
                  📱 Social Media Post
                </label>
                <textarea
                  value={samples.social}
                  onChange={(e) => handleSampleChange('social', e.target.value)}
                  placeholder="Paste a social media post (LinkedIn, Instagram, Facebook, etc.)"
                  rows={6}
                  style={{
                    width: '100%',
                    padding: '12px',
                    fontSize: '14px',
                    borderRadius: '8px',
                    border: '2px solid #e5e7f5'
                  }}
                />
              </div>

              {/* Group Post Sample */}
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '16px',
                  fontWeight: 600,
                  marginBottom: '8px'
                }}>
                  💬 Group Post or Comment
                </label>
                <textarea
                  value={samples.group}
                  onChange={(e) => handleSampleChange('group', e.target.value)}
                  placeholder="Paste a post or comment from a group, forum, or community..."
                  rows={6}
                  style={{
                    width: '100%',
                    padding: '12px',
                    fontSize: '14px',
                    borderRadius: '8px',
                    border: '2px solid #e5e7f5'
                  }}
                />
              </div>

              {/* Other Sample (Optional) */}
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '16px',
                  fontWeight: 600,
                  marginBottom: '8px'
                }}>
                  📄 Other (Optional)
                </label>
                <textarea
                  value={samples.other}
                  onChange={(e) => handleSampleChange('other', e.target.value)}
                  placeholder="Any other writing sample (newsletter, article, etc.)"
                  rows={6}
                  style={{
                    width: '100%',
                    padding: '12px',
                    fontSize: '14px',
                    borderRadius: '8px',
                    border: '2px solid #e5e7f5'
                  }}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{
              display: 'flex',
              gap: '16px',
              justifyContent: 'center',
              marginTop: '32px'
            }}>
              <button
                onClick={handleSkipSamples}
                style={{
                  padding: '16px 32px',
                  background: '#6b7280',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '16px',
                  cursor: 'pointer'
                }}
              >
                Skip Samples - Start Fresh
              </button>
              <button
                onClick={handleAnalyzeSamples}
                style={{
                  padding: '16px 32px',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '16px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                ✅ Analyze My Samples
              </button>
            </div>
          </div>
        </SectionLayout>
      </div>
    );
  }

  /**
   * QUESTIONS INPUT STATE
   */
  if (flowState === 'input') {
    const currentQuestion = ALL_QUESTIONS[currentQuestionIndex];
    const currentAnswer = answers[currentQuestion.key] || '';
    const isLastQuestion = currentQuestionIndex === ALL_QUESTIONS.length - 1;

    return (
      <div className="App">
        <SectionLayout
          title="Part 4: Your Voice"
          subtitle={`Question ${currentQuestion.number} of ${ALL_QUESTIONS.length}`}
          logoUrl={logoUrl}
          progress={progress}
        >
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            
            {/* Question */}
            <div style={{ marginBottom: '24px' }}>
              <h2 style={{
                fontSize: '24px',
                fontWeight: 600,
                color: '#1a1a2e',
                marginBottom: '12px'
              }}>
                {currentQuestion.question}
              </h2>
              
              {currentQuestion.description && (
                <p style={{
                  fontSize: '16px',
                  color: '#4a4a5e',
                  marginBottom: '16px'
                }}>
                  {currentQuestion.description}
                </p>
              )}

              {/* Example */}
              <div style={{
                background: '#f8f9fd',
                padding: '16px',
                borderRadius: '8px',
                marginBottom: '16px'
              }}>
                <p style={{
                  fontSize: '14px',
                  color: '#667eea',
                  fontWeight: 600,
                  marginBottom: '8px'
                }}>
                  Example:
                </p>
                <p style={{
                  fontSize: '14px',
                  color: '#4a4a5e',
                  fontStyle: 'italic',
                  margin: 0
                }}>
                  {currentQuestion.example}
                </p>
              </div>

              {/* Show if pre-filled from samples - MOVED HERE */}
              {samplesProvided && currentAnswer && (
                <div style={{
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: 'white',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  marginBottom: '16px',
                  fontSize: '14px',
                  fontWeight: 500,
				  textAlign: 'center'
                }}>
                  ✨ Based on your writing samples, we've pre-filled this answer for you. <br /> Feel free to edit or update as needed.
                </div>
              )}
            </div>

            {/* Answer Input */}
            <div style={{ marginBottom: '32px' }}>
              <textarea
                value={currentAnswer}
                onChange={(e) => handleAnswerChange(currentQuestion.key, e.target.value)}
                placeholder={currentQuestion.placeholder}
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
              <div style={{
                fontSize: '14px',
                color: '#9ca3af',
                marginTop: '8px'
              }}>
                {currentAnswer.length} characters
              </div>

              {/* AI Helper Button - Only show if enabled for this question */}
              {currentQuestion.hasAIHelper && currentQuestion.showAIHelper && (
                <div style={{ marginTop: '16px', textAlign: 'center' }}>
                  <button
                    onClick={handleAIHelperClick}
                    style={{
                      padding: '12px 24px',
                      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '14px',
                      cursor: 'pointer'
                    }}
                  >
                    {samplesProvided && currentAnswer
                      ? "🤖 Get different AI suggestion"
                      : currentQuestion.aiHelperText
                    }
                  </button>
                </div>
              )}
            </div>

            {/* Navigation Buttons */}
            <div style={{
              display: 'flex',
              gap: '16px',
              justifyContent: 'space-between'
            }}>
              <button
                onClick={handlePrevious}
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
                onClick={handleNext}
                disabled={!currentAnswer.trim()}
                style={{
                  padding: '12px 24px',
                  background: currentAnswer.trim()
                    ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                    : '#d1d5db',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: currentAnswer.trim() ? 'pointer' : 'not-allowed',
                  opacity: currentAnswer.trim() ? 1 : 0.6
                }}
              >
                {isLastQuestion ? '✅ Submit' : 'Next →'}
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