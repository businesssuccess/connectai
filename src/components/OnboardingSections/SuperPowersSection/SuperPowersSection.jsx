import React, { useState, useEffect, useRef } from 'react';
import SectionLayout from '../shared/SectionLayout';
import LoadingScreen from '../shared/LoadingScreen';
import AIProcessingScreen from '../shared/AIProcessingScreen';
import AISelectionScreen from '../shared/AISelectionScreen';
import JsonFieldEditor from '../shared/JsonFieldEditor';
import { debugLog } from '../../../utils/auth';

/**
 * SuperPowerSection Component - 4 Interview Questions with AI Assist
 * 
 * Part 3 of 5 - Superpower Discovery
 * 
 * FLOW:
 * 1. Load user data (audience, buyer profile) for context
 * 2. Ask 4 interview questions sequentially
 * 3. Each question has AI helper (personalized based on context)
 * 4. Q4 is special: AI suggests blind spots, user validates
 * 5. Submit all answers to n8n for synthesis
 * 6. Move to next section
 * 
 * NO MANUAL OPTION - Everyone gets AI assistance
 */

const INTERVIEW_QUESTIONS = [
  {
    number: 1,
    key: 'transformation',
    question: "If someone worked with you for 6 months, what would be different about them?",
    description: "Not just results (more clients, more revenue) - but who they'd BECOME.",
    subtext: [
      "What would they feel?",
      "How would they show up differently?",
      "What would they stop doing or start believing?"
    ],
    placeholder: "Describe the transformation you create...",
    example: "They'd go from feeling scattered and overwhelmed by strategies to having crystal-clear positioning and a sustainable, repeatable system. They'd show up with confidence knowing exactly who they serve and why they're the best choice. They'd stop second-guessing and start owning their unique value.",
    rows: 6,
    hasAIHelper: true,
    aiHelperText: "🤖 Need help describing this?",
    aiHelperKey: 'superPower.transformation'
  },
  {
    number: 2,
    key: 'proof',
    question: "Think of your proudest client transformation.",
    description: "What did YOU specifically do or bring that made the difference?",
    subtext: [
      "Not what they did - what YOU did that unlocked their success",
      "Could be how you explained something, a question you asked, a reframe you offered, or just how you showed up"
    ],
    placeholder: "Share the story and what you specifically did...",
    example: "I helped a coach see that her 'scattered' energy wasn't a flaw - it was her superpower of seeing connections others miss. I asked her 'What if the thing you're trying to fix is actually your biggest asset?' That one reframe unlocked everything. She went from hiding her complexity to building her entire positioning around being the 'connection spotter' for her niche.",
    rows: 6,
    hasAIHelper: true,
    aiHelperText: "🤖 Help me see the pattern",
    aiHelperKey: 'superPower.proof'
  },
  {
    number: 3,
    key: 'naturalGifts',
    question: "What comes naturally to you that others seem to struggle with?",
    description: "This could be a way of thinking, communicating, or being.",
    subtext: [
      "A way of thinking (seeing patterns, making connections)",
      "A way of communicating (making complex things simple)",
      "A way of being (creating safety, holding space, staying calm)",
      "Something that feels effortless to you but hard for others"
    ],
    placeholder: "Describe what feels effortless to you...",
    example: "Making complex positioning concepts simple. People always tell me 'You explained in 5 minutes what I've been trying to understand for months.' I can see the core pattern in someone's scattered ideas and reflect it back in a way that makes everything click. It feels obvious to me, but apparently it's not.",
    rows: 6,
    hasAIHelper: true,
    aiHelperText: "🤖 Help me see my gifts",
    aiHelperKey: 'superPower.naturalGifts'
  },
  {
    number: 4,
    key: 'blindSpotsIntro',
    type: 'intro', // NEW: Intro screen before AI generation
    question: "Now let's discover your blind spot superpowers",
    description: "These are gifts you're exceptional at but might not recognize as unique.",
    subtext: [
      "We'll analyze your answers and positioning",
      "AI will surface patterns you might not see",
      "Takes about 30 seconds"
    ]
  },
  {
    number: 4,
    key: 'blindSpots',
    type: 'validation', // Validation screen (auto-skipped if AI used)
    question: "Based on everything you've shared, here are your potential blind spot superpowers:",
    description: "These are things you're exceptional at but might not recognize as unique.",
    subtext: [
      "Check the ones that resonate",
      "Edit any that need adjustment",
      "Add others you're thinking of"
    ],
    hasAIHelper: true,
    aiHelperText: "🤔 Not sure about these?",
    aiHelperKey: 'superPower.blindSpots'
  }
];

export default function SuperPowerSection({
  userEmail,
  onComplete,  // Changed from onNext - matches parent prop name
  onSave, // For update mode
  mode = 'onboarding',
  logoUrl
}) {
  // ===== STATE =====
  const [flowState, setFlowState] = useState('loading'); // loading, input, ai-helper, processing, viewing (for update mode)
  const [loadingMessage, setLoadingMessage] = useState('Loading your information...');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  
  // NEW: State for view/edit mode
  const [existingSuperPower, setExistingSuperPower] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedJson, setEditedJson] = useState('');
  
  // Context data from previous sections
  const [audienceAnswer, setAudienceAnswer] = useState('');
  const [topDogName, setTopDogName] = useState('');
  const [topDogDifferent, setTopDogDifferent] = useState('');
  const [buyerProfileData, setBuyerProfileData] = useState('');
  
  // Interview answers
  const [answers, setAnswers] = useState({
    transformation: '',
    proof: '',
    naturalGifts: '',
    blindSpotsValidated: [] // Array of validated blind spots
  });
  
  // AI Helper state
  const [aiHelperActive, setAiHelperActive] = useState(false);
  const [aiHelperQuestion, setAiHelperQuestion] = useState(null);
  
  // Blind spot suggestions (generated by AI for Q4)
  const [blindSpotSuggestions, setBlindSpotSuggestions] = useState([]);
  
  // Refs
  const textareaRefs = useRef({});

  /**
   * Load user context data on mount
   */
  useEffect(() => {
    loadContextData();
  }, [userEmail]);

  /**
   * Load context from previous sections (Audience + Buyer Profile)
   */
  const loadContextData = async () => {
    if (!userEmail) {
      setFlowState('input');
      return;
    }

    setFlowState('loading');
    setLoadingMessage('Loading your profile...');

    try {
      // Load user profile (has Audience field)
      const userProfileResponse = await fetch(
        `https://automation.connectingpieces.com/webhook/get-user-profile?email=${encodeURIComponent(userEmail)}`,
        { method: 'GET' }
      );

      if (userProfileResponse.ok) {
        const userProfileData = await userProfileResponse.json();
        console.log('=== USER PROFILE DATA ===');
        console.log('User Profile Response:', userProfileData);
        console.log('Type:', typeof userProfileData);
        console.log('Is Array?', Array.isArray(userProfileData));
        
        const keys = Array.isArray(userProfileData) && userProfileData.length > 0 
          ? Object.keys(userProfileData[0]) 
          : Object.keys(userProfileData);
        
        console.log('Keys:', keys);
        console.log('Available fields:', keys.join(', '));
        
        let audience = '';
        if (Array.isArray(userProfileData) && userProfileData.length > 0) {
          console.log('Processing as array, first item:', userProfileData[0]);
          console.log('First item keys:', Object.keys(userProfileData[0]));
          
          // Try multiple possible field names
          audience = userProfileData[0].Audience || 
                     userProfileData[0].audience || 
                     userProfileData[0].AudienceAnswer ||
                     userProfileData[0].audienceAnswer || '';
          
          console.log('Audience from array:', audience?.substring(0, 100));
        } else {
          console.log('Processing as object');
          console.log('Direct keys:', keys);
          
          // Try multiple possible field names
          audience = userProfileData.Audience || 
                     userProfileData.audience || 
                     userProfileData.AudienceAnswer ||
                     userProfileData.audienceAnswer || '';
          
          console.log('Audience from object:', audience?.substring(0, 100));
        }
        
        if (audience && audience.trim() && audience !== 'PLACEHOLDER') {
          setAudienceAnswer(audience);
          console.log('✅ Loaded audience - length:', audience.length);
        } else {
          console.log('⚠️ Audience not loaded:', {
            exists: !!audience,
            isEmpty: !audience?.trim(),
            isPlaceholder: audience === 'PLACEHOLDER',
            value: audience?.substring(0, 50),
            availableKeys: keys
          });
        }
        
        // NEW: Load existing SuperPower data if in update mode
        if (mode === 'update') {
          const superPowerData = Array.isArray(userProfileData) && userProfileData.length > 0
            ? userProfileData[0].SuperPower || userProfileData[0].superPower || ''
            : userProfileData.SuperPower || userProfileData.superPower || '';
          
          if (superPowerData && superPowerData.trim()) {
            try {
              // Try parsing as JSON
              const parsed = JSON.parse(superPowerData);
              setExistingSuperPower(parsed);
              setEditedJson(parsed); // Store as object for JsonFieldEditor
              console.log('✅ Loaded existing SuperPower (JSON format)');
            } catch (e) {
              // Plain text legacy format
              setExistingSuperPower(superPowerData);
              setEditedJson(superPowerData);
              console.log('✅ Loaded existing SuperPower (plain text format)');
            }
          } else {
            console.log('⚠️ No existing SuperPower data found');
          }
        }
      } else {
        console.log('❌ User profile fetch failed:', userProfileResponse.status);
      }

      // Load Buyer Profile data
      const buyerProfileResponse = await fetch(
        `https://automation.connectingpieces.com/webhook/connect-ai-buyer-profile-section-data?email=${encodeURIComponent(userEmail)}`,
        { method: 'GET' }
      );

      if (buyerProfileResponse.ok) {
        const data = await buyerProfileResponse.json();
        
        let buyerProfile = '';
        let guru = '';
        if (Array.isArray(data) && data.length > 0) {
          buyerProfile = data[0].BuyerProfile || data[0].buyerProfile || '';
          guru = data[0].Guru || data[0].guru || '';
        } else {
          buyerProfile = data.buyerProfile || data.BuyerProfile || '';
          guru = data.guru || data.Guru || '';
        }

        setBuyerProfileData(buyerProfile);
        
        // Extract top dog name and "different" section
        if (buyerProfile) {
          try {
            // Try parsing as JSON first
            const parsed = JSON.parse(buyerProfile);
            setTopDogName(parsed.q1 || '');
            setTopDogDifferent(parsed.q2?.different || '');
            console.log('✅ Loaded buyer profile context (JSON)');
          } catch (e) {
            // If not JSON, it might be plain text or from old format
            // Just use the guru field if available
            if (guru) {
              setTopDogName(guru);
              console.log('✅ Loaded top dog from Guru field');
            } else {
              console.warn('Buyer profile is not JSON and no Guru field available');
            }
          }
        }
        
        debugLog('Buyer Profile loaded:', { guru, topDogName });
      }

      // Set appropriate flow state based on mode
      if (mode === 'update') {
        setFlowState('viewing'); // Show view/edit screen
      } else {
        setFlowState('input'); // Show onboarding questions
      }
      
    } catch (error) {
      console.error('Error loading context data:', error);
      // Set state based on mode even if loading failed
      setFlowState(mode === 'update' ? 'viewing' : 'input');
    }
  };

  /**
   * Handle answer change for text questions
   */
  const handleAnswerChange = (key, value) => {
    setAnswers(prev => ({ ...prev, [key]: value }));
  };

  /**
   * Handle AI Helper click
   */
  const handleAIHelperClick = (question) => {
    setAiHelperQuestion(question);
    setAiHelperActive(true);
  };

  /**
   * Handle AI Helper completion
   */
  const handleAIHelperComplete = (aiResponse) => {
    if (!aiHelperQuestion) return;
    
    // For Q4 (blind spots), AI response is suggestions, not an answer
    if (aiHelperQuestion.key === 'blindSpots') {
      // Parse AI response into blind spot suggestions
      try {
        const suggestions = parseBlindSpotSuggestions(aiResponse);
        
        // Auto-validate all suggestions (user already reviewed them in AI screen)
        const validated = suggestions.map(s => ({ ...s, validated: true }));
        
        setBlindSpotSuggestions(validated);
        setAnswers(prev => ({ ...prev, blindSpotsValidated: validated }));
        
        console.log('=== BLIND SPOTS AUTO-VALIDATED ===');
        console.log('Validated suggestions:', validated);
        
        // Auto-submit after AI fills blind spots
        // IMPORTANT: Pass validated directly to avoid state timing issues
        setTimeout(() => handleSubmit(validated), 500);
        
      } catch (error) {
        console.error('Error parsing blind spot suggestions:', error);
        // Fallback: treat as text
        const fallback = [{
          name: 'AI-Suggested Superpower',
          evidence: aiResponse,
          whyItMatters: 'Needs validation',
          validated: true
        }];
        setBlindSpotSuggestions(fallback);
        setAnswers(prev => ({ ...prev, blindSpotsValidated: fallback }));
        setTimeout(() => handleSubmit(fallback), 500);
      }
    } else {
      // For Q1-Q3, set the answer directly
      setAnswers(prev => ({ ...prev, [aiHelperQuestion.key]: aiResponse }));
      
      // AUTO-ADVANCE: Move to next question after AI fills answer
      const nextIndex = currentQuestionIndex + 1;
      if (nextIndex < INTERVIEW_QUESTIONS.length) {
        setCurrentQuestionIndex(nextIndex);
        
        // Special: Trigger blind spot intro when entering Q4
        const nextQuestion = INTERVIEW_QUESTIONS[nextIndex];
        if (nextQuestion.type === 'intro') {
          // Will auto-advance through intro to AI generation
        }
      }
    }
    
    setAiHelperActive(false);
    setAiHelperQuestion(null);
  };

  /**
   * Parse AI response into blind spot suggestions
   * Handles both markdown (**Name**) and plain text formats
   */
  const parseBlindSpotSuggestions = (aiResponse) => {
    console.log('=== PARSING BLIND SPOTS ===');
    console.log('Input:', aiResponse.substring(0, 200));
    
    const suggestions = [];
    
    // Method 1: Try splitting by double newlines (plain text format)
    // Format: "Name\nEvidence: ...\nWhy it matters: ...\n\nNext Name..."
    const blocks = aiResponse.split(/\n\s*\n/).filter(text => text.trim());
    
    console.log('Split into blocks:', blocks.length);
    
    for (const block of blocks) {
      const lines = block.trim().split('\n');
      
      // First line is the name (skip if it starts with Evidence: or Why)
      let name = lines[0]?.trim();
      if (!name || name.startsWith('Evidence:') || name.startsWith('Why')) {
        console.log('Skipping invalid block:', block.substring(0, 50));
        continue;
      }
      
      // Remove markdown bold if present
      name = name.replace(/^\*\*(.+)\*\*$/, '$1').trim();
      
      // Extract Evidence and Why it matters
      const fullText = block;
      
      // More flexible regex - case insensitive, handles variations
      const evidenceMatch = fullText.match(/Evidence:\s*(.+?)(?=\n(?:Why it matters|Why It Matters|$))/si);
      const whyMatch = fullText.match(/Why (?:it matters|It Matters):\s*(.+?)$/si);
      
      if (evidenceMatch && whyMatch) {
        suggestions.push({
          name: name,
          evidence: evidenceMatch[1].trim(),
          whyItMatters: whyMatch[1].trim(),
          validated: false
        });
        console.log('✅ Parsed:', name);
      } else {
        console.log('⚠️ Missing evidence/why for:', name);
        console.log('Evidence match:', !!evidenceMatch);
        console.log('Why match:', !!whyMatch);
      }
    }
    
    // Fallback: If still no suggestions, wrap entire response
    if (suggestions.length === 0) {
      console.log('❌ Parsing failed, using fallback');
      suggestions.push({
        name: 'Review AI Suggestions',
        evidence: aiResponse,
        whyItMatters: 'Please review and edit',
        validated: false
      });
    }
    
    console.log('=== PARSE COMPLETE ===');
    console.log('Total parsed:', suggestions.length);
    console.log('Names:', suggestions.map(s => s.name));
    
    return suggestions;
  };

  /**
   * Handle Next button
   */
  const handleNext = async () => {
    const currentQuestion = INTERVIEW_QUESTIONS[currentQuestionIndex];
    const currentAnswer = answers[currentQuestion.key];
    
    // Special: Intro screen triggers AI immediately
    if (currentQuestion.type === 'intro') {
      // Trigger blind spot generation immediately (don't advance yet)
      await generateBlindSpotSuggestions();
      return;
    }
    
    // Validation for text input questions
    if (currentQuestion.type !== 'validation' && currentQuestion.type !== 'intro' && !currentAnswer?.trim()) {
      alert('Please answer the question before continuing.');
      return;
    }
    
    // Special handling for Q4 (blind spots validation)
    if (currentQuestion.key === 'blindSpots' && currentQuestion.type === 'validation') {
      // Check if at least one blind spot is validated
      const validatedSpots = blindSpotSuggestions.filter(s => s.validated);
      if (validatedSpots.length === 0 && blindSpotSuggestions.length > 0) {
        alert('Please check at least one blind spot superpower that resonates.');
        return;
      }
      setAnswers(prev => ({ ...prev, blindSpotsValidated: validatedSpots }));
      
      // Submit after validation
      await handleSubmit();
      return;
    }
    
    // Move to next question
    if (currentQuestionIndex < INTERVIEW_QUESTIONS.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      await handleSubmit();
    }
  };

  /**
   * Generate blind spot suggestions using AI (for Q4)
   */
  const generateBlindSpotSuggestions = async () => {
    console.log('=== GENERATING BLIND SPOT SUGGESTIONS ===');
    
    // Automatically trigger AI helper for blind spots
    const q4 = INTERVIEW_QUESTIONS.find(q => q.key === 'blindSpots');
    if (q4) {
      setAiHelperQuestion(q4);
      setAiHelperActive(true);
    }
  };

  /**
   * Handle Previous button
   */
  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  /**
   * Handle final submit
   * @param {Array} blindSpotsOverride - Optional: Pass blind spots directly to avoid state timing issues
   */
  const handleSubmit = async (blindSpotsOverride = null) => {
    setFlowState('processing');
    setLoadingMessage('Analyzing your superpowers...');

    try {
      // Use override if provided, otherwise use state
      const blindSpotsToSubmit = blindSpotsOverride || answers.blindSpotsValidated || [];
      
      // Submit to n8n webhook (using EXISTING webhook endpoint)
      const payload = {
        email: userEmail,
        transformation: answers.transformation,
        proof: answers.proof,
        naturalGifts: answers.naturalGifts,
        blindSpots: blindSpotsToSubmit,  // Use direct param if provided
        // Context for AI analysis (will be loaded by n8n from Google Sheets if empty)
        audience: audienceAnswer,
        topDog: topDogName,
        topDogDifferent: topDogDifferent,
        buyerProfile: buyerProfileData
      };

      console.log('=== SUBMITTING SUPERPOWER DATA ===');
      console.log('Payload:', payload);
      console.log('blindSpots count:', blindSpotsToSubmit.length);

      // Use EXISTING webhook endpoint
      const response = await fetch(
        'https://automation.connectingpieces.com/webhook/connect-ai-super-powers-section-save',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );

      if (response.ok) {
        console.log('✅ SuperPower section submitted successfully');
        
        // Parse response to verify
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
            console.log('Calling onComplete() to advance to Part 4 (Voice)...');
            onComplete();  // Simple call - parent handles the rest
            console.log('onComplete() called - parent should navigate now');
          } else {
            console.error('❌ onComplete is not defined! Cannot advance.');
            setFlowState('input');
          }
        } else {
          // Update mode - call onSave if provided
          console.log('In update mode - checking for onSave...');
          if (onSave) {
            console.log('Calling onSave...');
            onSave({ superPower: responseData });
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
      console.error('Error submitting superpower data:', error);
      alert('There was an error saving your answers. Please try again.');
      setFlowState('input');
    }
  };

  // ===== RENDER STATES =====

  /**
   * LOADING STATE
   */
  if (flowState === 'loading') {
    return <LoadingScreen message={loadingMessage} logoUrl={logoUrl} />;
  }

  /**
   * AI HELPER STATE
   */
  if (aiHelperActive && aiHelperQuestion) {
    const section = aiHelperQuestion.aiHelperKey;
    
    // Build context variables for AI
    const aiContext = {
      audienceAnswer,
      topDogName,
      topDogDifferent,
      transformationAnswer: answers.transformation,
      proofAnswer: answers.proof,
      giftsAnswer: answers.naturalGifts
    };
    
    return (
      <AISelectionScreen
        section={section}
        sectionTitle="Part 3: Superpowers"
        {...aiContext}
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
   * PROCESSING STATE
   */
  if (flowState === 'processing') {
    return (
      <AIProcessingScreen
        message={loadingMessage}
        logoUrl={logoUrl}
      />
    );
  }

  /**
   * VIEWING STATE (Update Mode - View/Edit)
   */
  if (flowState === 'viewing' && mode === 'update') {
    const isJsonFormat = existingSuperPower && typeof existingSuperPower === 'object';
    
    return (
      <SectionLayout
        title="SuperPower Profile"
        description="View and edit your SuperPower profile"
        progress={null}
        logoUrl={logoUrl}
      >
        <div style={{ maxWidth: '1600px', margin: '0 auto', width: '100%' }}>
          <div className="section-container" style={{ maxWidth: '100%' }}>
          {/* Header with Close and Edit/Save buttons */}
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            marginBottom: '30px',
            paddingBottom: '20px',
            borderBottom: '2px solid #e5e7f5'
          }}>
            <h2 style={{ margin: 0, color: '#1a1a2e' }}>Your SuperPower Profile</h2>
            <div style={{ display: 'flex', gap: '12px' }}>
              {/* Close Button */}
              <button
                onClick={() => {
                  if (onSave) onSave(); // Navigate back to profile
                }}
                style={{
                  padding: '12px 20px',
                  background: '#e5e7f5',
                  color: '#4a4a5e',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '14px'
                }}
              >
                ← Back to Profile
              </button>
              
              {/* Edit/Save Buttons */}
              {!isEditMode ? (
                <button
                  onClick={() => setIsEditMode(true)}
                  style={{
                    padding: '12px 24px',
                    background: '#667eea',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '14px'
                  }}
                >
                  ✏️ Edit
                </button>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setIsEditMode(false);
                      setEditedJson(existingSuperPower); // Reset to original
                    }}
                    style={{
                      padding: '12px 24px',
                      background: '#6b7280',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: 600,
                      fontSize: '14px'
                    }}
                  >
                    ❌ Cancel
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        // Check if legacy format
                        if (!isJsonFormat) {
                          alert('Cannot save legacy format. Please re-run the SuperPower onboarding to generate a new JSON profile, then you can edit it.');
                          return;
                        }
                        
                        // editedJson is now the actual object from JsonFieldEditor
                        const updated = editedJson;
                        
                        // Save to Google Sheets via webhook
                        const response = await fetch(
                          'https://automation.connectingpieces.com/webhook/update-superpower-profile',
                          {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              email: userEmail,
                              superPowerProfile: updated
                            })
                          }
                        );

                        if (response.ok) {
                          setExistingSuperPower(updated);
                          setIsEditMode(false);
                          alert('SuperPower profile updated successfully!');
                        } else {
                          throw new Error('Failed to save');
                        }
                      } catch (err) {
                        alert('Save failed: ' + err.message);
                      }
                    }}
                    style={{
                      padding: '12px 24px',
                      background: !isJsonFormat ? '#9ca3af' : '#10b981',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: !isJsonFormat ? 'not-allowed' : 'pointer',
                      fontWeight: 600,
                      fontSize: '14px',
                      opacity: !isJsonFormat ? 0.6 : 1
                    }}
                    disabled={!isJsonFormat}
                  >
                    💾 Save Changes
                  </button>
                </>
              )}
            </div>
          </div>

          {!existingSuperPower ? (
            /* No profile found */
            <div style={{ 
              textAlign: 'center', 
              padding: '60px 20px',
              background: '#f8f9fd',
              borderRadius: '12px'
            }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</div>
              <h3 style={{ color: '#1a1a2e', marginBottom: '12px' }}>No SuperPower Profile Found</h3>
              <p style={{ color: '#6b6b7e' }}>Complete the onboarding to generate your profile.</p>
            </div>
          ) : isEditMode ? (
            /* EDIT MODE: Dynamic Form Editor or Legacy Text Editor */
            <div>
              {isJsonFormat ? (
                // JSON Format - Use dynamic form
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
                    💡 <strong>Edit your profile below.</strong> All fields auto-size as you type. Changes are saved when you click "Save Changes" above.
                  </div>
                  <JsonFieldEditor 
                    data={editedJson}
                    onChange={(updated) => setEditedJson(updated)}
                  />
                </>
              ) : (
                // Legacy Plain Text Format - Simple textarea
                <>
                  <div style={{ 
                    marginBottom: '20px', 
                    padding: '16px',
                    background: '#fef3c7',
                    border: '1px solid #fbbf24',
                    borderRadius: '8px',
                    color: '#92400e',
                    fontSize: '14px',
                    lineHeight: '1.6'
                  }}>
                    ⚠️ <strong>Legacy Format Detected.</strong><br/><br/>
                    This profile was created before the JSON format update. You can view it below, but cannot save edits.<br/><br/>
                    <strong>To enable editing:</strong> Please re-run the SuperPower onboarding section to generate a new JSON-formatted profile. 
                    The new format provides a much better editing experience with individual fields instead of one large text block.
                  </div>
                  <textarea
                    value={editedJson}
                    readOnly
                    style={{
                      width: '100%',
                      minHeight: '600px',
                      padding: '16px',
                      fontFamily: 'monospace',
                      fontSize: '13px',
                      lineHeight: '1.6',
                      border: '2px solid #e5e7f5',
                      borderRadius: '8px',
                      resize: 'vertical',
                      background: '#f8f9fd',
                      cursor: 'not-allowed',
                      opacity: 0.7
                    }}
                  />
                </>
              )}
            </div>
          ) : isJsonFormat ? (
            /* VIEW MODE: Formatted JSON Display */
            <div>
              {/* Core Superpower */}
              <Section title="🎯 Core Superpower">
                <Field label="Name" value={existingSuperPower.coreSuperpower?.name} bold />
                <Field label="Description" value={existingSuperPower.coreSuperpower?.description} />
                <Field label="Pain It Solves" value={existingSuperPower.coreSuperpower?.buyerPainItSolves} />
                <Field label="Dream It Enables" value={existingSuperPower.coreSuperpower?.buyerDreamItEnables} />
                <Field label="vs Top Dog" value={existingSuperPower.coreSuperpower?.vsTopDog} />
                
                {existingSuperPower.coreSuperpower?.howToArticulate && (
                  <>
                    <h4 style={{ marginTop: '20px', marginBottom: '12px', color: '#1a1a2e' }}>
                      How to Articulate
                    </h4>
                    <Field label="Elevator Pitch" value={existingSuperPower.coreSuperpower.howToArticulate.elevator} />
                    <Field label="Sales Call" value={existingSuperPower.coreSuperpower.howToArticulate.salesCall} />
                    <Field label="Content Hook" value={existingSuperPower.coreSuperpower.howToArticulate.contentHook} />
                  </>
                )}
              </Section>

              {/* Supporting Superpowers */}
              {existingSuperPower.supportingSuperpowers && existingSuperPower.supportingSuperpowers.length > 0 && (
                <Section title="💪 Supporting Superpowers">
                  {existingSuperPower.supportingSuperpowers.map((sp, idx) => (
                    <div key={idx} style={{ 
                      padding: '16px', 
                      background: '#f8f9fd', 
                      borderRadius: '8px',
                      marginBottom: '12px'
                    }}>
                      <h4 style={{ margin: '0 0 8px 0', color: '#667eea' }}>{sp.name}</h4>
                      <Field label="Description" value={sp.description} />
                      <Field label="Buyer Alignment" value={sp.buyerAlignment} />
                      <Field label="Content Angle" value={sp.contentAngle} />
                    </div>
                  ))}
                </Section>
              )}

              {/* Content Bridges */}
              {existingSuperPower.contentBridges && (
                <Section title="🌉 Content Bridges">
                  <Field label="Who You Serve" value={existingSuperPower.contentBridges.whoYouServe} />
                  <Field label="Core Pain" value={existingSuperPower.contentBridges.corePain} />
                  <Field label="Core Desire" value={existingSuperPower.contentBridges.coreDesire} />
                  <Field label="Your Solution" value={existingSuperPower.contentBridges.yourSolution} />
                  <Field label="Unique Angle" value={existingSuperPower.contentBridges.uniqueAngle} />
                  <Field label="Transformation Promise" value={existingSuperPower.contentBridges.transformationPromise} />
                  
                  {existingSuperPower.contentBridges.proofPoints && (
                    <>
                      <h4 style={{ marginTop: '16px', marginBottom: '8px' }}>Proof Points:</h4>
                      <ul style={{ margin: 0, paddingLeft: '20px' }}>
                        {existingSuperPower.contentBridges.proofPoints.map((point, idx) => (
                          <li key={idx} style={{ marginBottom: '8px', color: '#4a4a5e' }}>{point}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </Section>
              )}

              {/* Positioning Angles */}
              {existingSuperPower.positioningAngles && existingSuperPower.positioningAngles.length > 0 && (
                <Section title="📐 Positioning Angles">
                  <ul style={{ margin: 0, paddingLeft: '20px' }}>
                    {existingSuperPower.positioningAngles.map((angle, idx) => (
                      <li key={idx} style={{ 
                        marginBottom: '12px', 
                        color: '#4a4a5e',
                        fontSize: '15px',
                        fontWeight: 500
                      }}>
                        {angle}
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              {/* Offer Foundation */}
              {existingSuperPower.offerFoundation && (
                <Section title="🏗️ Offer Foundation">
                  <Field label="What You Deliver" value={existingSuperPower.offerFoundation.whatYouDeliver} />
                  <Field label="How You Deliver It" value={existingSuperPower.offerFoundation.howYouDeliverIt} />
                  <Field label="Why It Works" value={existingSuperPower.offerFoundation.whyItWorks} />
                  <Field label="Who It's For" value={existingSuperPower.offerFoundation.whoItsFor} />
                  <Field label="Who It's NOT For" value={existingSuperPower.offerFoundation.whoItsNOTFor} />
                </Section>
              )}

              {/* Genius Statement */}
              {existingSuperPower.geniusStatement && (
                <Section title="✨ Genius Statement">
                  <div style={{
                    padding: '20px',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    borderRadius: '12px',
                    fontSize: '16px',
                    lineHeight: '1.6',
                    fontStyle: 'italic'
                  }}>
                    "{existingSuperPower.geniusStatement}"
                  </div>
                </Section>
              )}
            </div>
          ) : (
            /* VIEW MODE: Plain Text (Legacy) */
            <div style={{
              background: '#f8f9fd',
              padding: '20px',
              borderRadius: '8px',
              whiteSpace: 'pre-wrap',
              fontFamily: 'monospace',
              fontSize: '13px',
              lineHeight: '1.6'
            }}>
              {existingSuperPower}
            </div>
          )}
        </div>
        </div>
      </SectionLayout>
    );
  }

  /**
   * INPUT STATE (Interview Questions)
   */
  const currentQuestion = INTERVIEW_QUESTIONS[currentQuestionIndex];
  
  if (!currentQuestion) {
    return <LoadingScreen message="Loading..." logoUrl={logoUrl} />;
  }

  // Special rendering for Q4 INTRO screen
  if (currentQuestion.type === 'intro') {
    return (
      <SectionLayout
        title="Part 3. Superpowers"
        description=""
        progress={null}
        logoUrl={logoUrl}
      >
        <div className="section-container">
          {/* Question Header */}
          <div style={{ marginBottom: '32px', textAlign: 'center' }}>
            <div style={{ 
              fontSize: '14px', 
              fontWeight: 600, 
              color: '#667eea',
              marginBottom: '16px' 
            }}>
              Question {currentQuestion.number} of 4
            </div>
            <h2 style={{ 
              fontSize: '24px', 
              fontWeight: 600, 
              color: '#1a1a2e',
              marginBottom: '16px',
              lineHeight: '1.3'
            }}>
              {currentQuestion.question}
            </h2>
            <p style={{ 
              fontSize: '16px', 
              color: '#6b6b7e',
              marginBottom: '24px',
              maxWidth: '600px',
              margin: '0 auto 24px'
            }}>
              {currentQuestion.description}
            </p>
          </div>

          {/* Info Box */}
          <div style={{
            background: '#f8f9fd',
            padding: '24px',
            borderRadius: '12px',
            marginBottom: '32px',
            borderLeft: '4px solid #667eea'
          }}>
            <h3 style={{
              fontSize: '16px',
              fontWeight: 600,
              color: '#1a1a2e',
              marginBottom: '16px'
            }}>
              How this works:
            </h3>
            <ul style={{
              fontSize: '15px',
              color: '#4a4a5e',
              lineHeight: '1.8',
              marginLeft: '20px'
            }}>
              {currentQuestion.subtext && currentQuestion.subtext.map((item, idx) => (
                <li key={idx} style={{ marginBottom: '8px' }}>{item}</li>
              ))}
            </ul>
          </div>

          {/* Continue Button */}
          <div style={{ textAlign: 'center' }}>
            <button
              onClick={handleNext}
              style={{
                padding: '16px 48px',
                borderRadius: '10px',
                border: 'none',
                background: 'linear-gradient(to right, #667eea 0%, #764ba2 100%)',
                color: 'white',
                fontSize: '16px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: '0 4px 14px rgba(102, 126, 234, 0.4)'
              }}
              onMouseOver={(e) => {
                e.target.style.transform = 'translateY(-2px)';
                e.target.style.boxShadow = '0 6px 20px rgba(102, 126, 234, 0.5)';
              }}
              onMouseOut={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = '0 4px 14px rgba(102, 126, 234, 0.4)';
              }}
            >
              Discover My Blind Spots →
            </button>
          </div>

          {/* Progress Indicator */}
          <div style={{ 
            marginTop: '32px',
            textAlign: 'center',
            fontSize: '14px',
            color: '#8b8b9e'
          }}>
            3 of 4 questions complete
            <div style={{ 
              display: 'flex',
              gap: '8px',
              justifyContent: 'center',
              marginTop: '12px'
            }}>
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    background: n <= 3 ? '#667eea' : '#e5e7f5'
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </SectionLayout>
    );
  }

  // Special rendering for Q4 (blind spot validation)
  if (currentQuestion.type === 'validation') {
    return (
      <SectionLayout
        title="Part 3. Superpowers"
        description=""
        progress={null}
        logoUrl={logoUrl}
      >
        <div className="section-container">
          {/* Question Header */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ 
              fontSize: '14px', 
              fontWeight: 600, 
              color: '#667eea',
              marginBottom: '8px' 
            }}>
              Question {currentQuestion.number} of {INTERVIEW_QUESTIONS.length}
            </div>
            <h2 style={{ 
              fontSize: '20px', 
              fontWeight: 600, 
              color: '#1a1a2e',
              marginBottom: '12px'
            }}>
              {currentQuestion.question}
            </h2>
            <p style={{ 
              fontSize: '15px', 
              color: '#6b6b7e',
              marginBottom: '16px'
            }}>
              {currentQuestion.description}
            </p>
            {currentQuestion.subtext && (
              <ul style={{
                fontSize: '14px',
                color: '#8b8b9e',
                marginLeft: '20px',
                marginBottom: '20px'
              }}>
                {currentQuestion.subtext.map((item, idx) => (
                  <li key={idx} style={{ marginBottom: '4px' }}>{item}</li>
                ))}
              </ul>
            )}
          </div>

          {/* Blind Spot Suggestions */}
          <div style={{ marginBottom: '24px' }}>
            {blindSpotSuggestions.map((suggestion, index) => (
              <div
                key={index}
                style={{
                  border: '2px solid #e5e7f5',
                  borderRadius: '12px',
                  padding: '20px',
                  marginBottom: '16px',
                  backgroundColor: suggestion.validated ? '#f0f9ff' : 'white'
                }}
              >
                <label style={{ display: 'flex', alignItems: 'flex-start', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={suggestion.validated}
                    onChange={(e) => {
                      const updated = [...blindSpotSuggestions];
                      updated[index].validated = e.target.checked;
                      setBlindSpotSuggestions(updated);
                    }}
                    style={{ 
                      marginRight: '12px',
                      marginTop: '4px',
                      width: '18px',
                      height: '18px'
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ 
                      fontWeight: 600, 
                      fontSize: '16px',
                      color: '#1a1a2e',
                      marginBottom: '8px'
                    }}>
                      {suggestion.name}
                    </div>
                    {suggestion.evidence && (
                      <div style={{ 
                        fontSize: '14px',
                        color: '#4a4a5e',
                        marginBottom: '6px'
                      }}>
                        <strong>Evidence:</strong> {suggestion.evidence}
                      </div>
                    )}
                    {suggestion.whyItMatters && (
                      <div style={{ 
                        fontSize: '14px',
                        color: '#4a4a5e'
                      }}>
                        <strong>Why it matters:</strong> {suggestion.whyItMatters}
                      </div>
                    )}
                  </div>
                </label>
              </div>
            ))}
          </div>

          {/* AI Helper Button */}
          {currentQuestion.hasAIHelper && (
            <div style={{ marginBottom: '24px' }}>
              <button
                onClick={() => handleAIHelperClick(currentQuestion)}
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  padding: '12px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                  boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
                }}
                onMouseOver={(e) => {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 6px 16px rgba(102, 126, 234, 0.4)';
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
                }}
              >
                {currentQuestion.aiHelperText}
              </button>
            </div>
          )}

          {/* Navigation */}
          <div style={{ 
            display: 'flex', 
            gap: '12px',
            marginTop: '32px'
          }}>
            {currentQuestionIndex > 0 && (
              <button
                onClick={handlePrevious}
                style={{
                  padding: '16px 24px',
                  borderRadius: '10px',
                  border: '2px solid #e5e7f5',
                  background: 'white',
                  color: '#667eea',
                  fontSize: '16px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                ← Previous
              </button>
            )}
            <button
              onClick={handleNext}
              style={{
                flex: 1,
                padding: '16px 32px',
                borderRadius: '10px',
                border: 'none',
                background: 'linear-gradient(to right, #667eea 0%, #764ba2 100%)',
                color: 'white',
                fontSize: '16px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: '0 4px 14px rgba(102, 126, 234, 0.4)'
              }}
            >
              {currentQuestionIndex === INTERVIEW_QUESTIONS.length - 1 ? 'Complete Section →' : 'Next Question →'}
            </button>
          </div>

          {/* Progress Indicator */}
          <div style={{ 
            marginTop: '24px',
            textAlign: 'center',
            fontSize: '14px',
            color: '#8b8b9e'
          }}>
            {currentQuestion.number} of {INTERVIEW_QUESTIONS.length} questions answered
            <div style={{ 
              display: 'flex',
              gap: '8px',
              justifyContent: 'center',
              marginTop: '12px'
            }}>
              {INTERVIEW_QUESTIONS.map((q, idx) => (
                <div
                  key={idx}
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    background: idx <= currentQuestionIndex ? '#667eea' : '#e5e7f5'
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </SectionLayout>
    );
  }

  // Regular text question rendering (Q1-Q3)
  return (
    <SectionLayout
      title="Part 3. Superpowers"
      description=""
      progress={null}
      logoUrl={logoUrl}
    >
      <div className="section-container">
        {/* Question Header */}
        <div style={{ marginBottom: '12px' }}>
          <div style={{ 
            fontSize: '14px', 
            fontWeight: 600, 
            color: '#667eea',
            marginBottom: '8px' 
          }}>
            Question {currentQuestion.number} of {INTERVIEW_QUESTIONS.length}
          </div>
          <h2 style={{ 
            fontSize: '20px', 
            fontWeight: 600, 
            color: '#1a1a2e',
            marginBottom: '12px',
            lineHeight: '1.4'
          }}>
            {currentQuestion.question}
          </h2>
          <div style={{ 
            fontSize: '15px', 
            color: '#6b6b7e',
            marginBottom: '8px'
          }}>
            {currentQuestion.description}
          </div>
          {currentQuestion.subtext && (
            <ul style={{
              fontSize: '14px',
              color: '#8b8b9e',
              fontStyle: 'italic',
              marginLeft: '20px',
              marginBottom: '20px'
            }}>
              {currentQuestion.subtext.map((item, idx) => (
                <li key={idx} style={{ marginBottom: '4px' }}>{item}</li>
              ))}
            </ul>
          )}
        </div>

        {/* Example */}
        {currentQuestion.example && (
          <div style={{
            background: '#f8f9fd',
            padding: '16px',
            borderRadius: '8px',
            marginBottom: '20px',
            borderLeft: '3px solid #667eea'
          }}>
            <div style={{ 
              fontSize: '12px',
              fontWeight: 600,
              color: '#667eea',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Example:
            </div>
            <div style={{ 
              fontSize: '14px',
              color: '#4a4a5e',
              fontStyle: 'italic',
              lineHeight: '1.6'
            }}>
              {currentQuestion.example}
            </div>
          </div>
        )}

        {/* Textarea */}
        <div style={{ marginBottom: '20px' }}>
          <textarea
            ref={el => textareaRefs.current[currentQuestion.key] = el}
            value={answers[currentQuestion.key] || ''}
            onChange={(e) => handleAnswerChange(currentQuestion.key, e.target.value)}
            placeholder={currentQuestion.placeholder}
            rows={currentQuestion.rows}
            style={{
              width: '100%',
              padding: '16px',
              fontSize: '16px',
              lineHeight: '1.6',
              border: '2px solid #e5e7f5',
              borderRadius: '10px',
              fontFamily: 'inherit',
              resize: 'vertical',
              transition: 'border-color 0.2s',
              background: '#fafbff'
            }}
            onFocus={(e) => {
              e.target.style.borderColor = '#667eea';
              e.target.style.background = 'white';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = '#e5e7f5';
              e.target.style.background = '#fafbff';
            }}
          />
        </div>

        {/* AI Helper Button */}
        {currentQuestion.hasAIHelper && (
          <div style={{ marginBottom: '24px' }}>
            <button
              onClick={() => handleAIHelperClick(currentQuestion)}
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                padding: '12px 20px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'transform 0.2s, box-shadow 0.2s',
                boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
              }}
              onMouseOver={(e) => {
                e.target.style.transform = 'translateY(-2px)';
                e.target.style.boxShadow = '0 6px 16px rgba(102, 126, 234, 0.4)';
              }}
              onMouseOut={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
              }}
            >
              {currentQuestion.aiHelperText}
            </button>
          </div>
        )}

        {/* Navigation */}
        <div style={{ 
          display: 'flex', 
          gap: '12px',
          marginTop: '32px'
        }}>
          {currentQuestionIndex > 0 && (
            <button
              onClick={handlePrevious}
              style={{
                padding: '16px 24px',
                borderRadius: '10px',
                border: '2px solid #e5e7f5',
                background: 'white',
                color: '#667eea',
                fontSize: '16px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              ← Previous
            </button>
          )}
          <button
            onClick={handleNext}
            disabled={!answers[currentQuestion.key]?.trim()}
            style={{
              flex: 1,
              padding: '16px 32px',
              borderRadius: '10px',
              border: 'none',
              background: answers[currentQuestion.key]?.trim() 
                ? 'linear-gradient(to right, #667eea 0%, #764ba2 100%)'
                : '#e5e7f5',
              color: answers[currentQuestion.key]?.trim() ? 'white' : '#a0a0b0',
              fontSize: '16px',
              fontWeight: 600,
              cursor: answers[currentQuestion.key]?.trim() ? 'pointer' : 'not-allowed',
              transition: 'all 0.2s',
              boxShadow: answers[currentQuestion.key]?.trim() 
                ? '0 4px 14px rgba(102, 126, 234, 0.4)'
                : 'none'
            }}
          >
            Next Question →
          </button>
        </div>

        {/* Progress Indicator */}
        <div style={{ 
          marginTop: '24px',
          textAlign: 'center',
          fontSize: '14px',
          color: '#8b8b9e'
        }}>
          {currentQuestion.number} of {INTERVIEW_QUESTIONS.length} questions answered
          <div style={{ 
            display: 'flex',
            gap: '8px',
            justifyContent: 'center',
            marginTop: '12px'
          }}>
            {INTERVIEW_QUESTIONS.map((q, idx) => (
              <div
                key={idx}
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  background: idx <= currentQuestionIndex ? '#667eea' : '#e5e7f5'
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </SectionLayout>
  );
}

// Helper Components for View/Edit Mode
function Section({ title, children }) {
  return (
    <div style={{ marginBottom: '40px' }}>
      <h2 style={{ 
        fontSize: '24px', 
        fontWeight: 600, 
        color: '#1a1a2e',
        marginBottom: '20px',
        borderBottom: '2px solid #e5e7f5',
        paddingBottom: '12px'
      }}>
        {title}
      </h2>
      {children}
    </div>
  );
}

function Field({ label, value, bold }) {
  if (!value) return null;
  
  return (
    <div style={{ marginBottom: '16px' }}>
      <div style={{ 
        fontSize: '12px', 
        fontWeight: 700, 
        color: '#667eea',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        marginBottom: '6px'
      }}>
        {label}
      </div>
      <div style={{ 
        fontSize: '15px', 
        color: '#1a1a2e',
        lineHeight: '1.6',
        fontWeight: bold ? 600 : 400
      }}>
        {value}
      </div>
    </div>
  );
}