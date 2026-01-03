import React, { useState, useEffect } from 'react';
import SectionLayout from '../shared/SectionLayout';
import LoadingScreen from '../shared/LoadingScreen';
import AIProcessingScreen from '../shared/AIProcessingScreen';
import { debugLog } from '../../../utils/auth';

/**
 * BucketsSection Component - V2
 * 
 * Part 5 of 5 - Marketing Buckets
 * 
 * FLOW:
 * 1. Loading - Fetch existing data
 * 2. Welcome - Video + "Continue" button
 * 3. Context Questions (3)
 *    - Q1: End result you help them achieve (required)
 *    - Q2: Big problems they face (required)
 *    - Q3: What you do to help them (optional - can skip)
 *    - Each has AI helper option
 * 4. Generate Buckets - OUR AI creates first draft (30 sec)
 * 5. Review Screen - Inline editing of all 6 buckets
 *    Option A: "Save All 6 Buckets" → Done
 *    Option B: "Refine All 6 with My AI" → Popup → Paste → Update → Review → Save
 * 6. Viewing - JsonFieldDisplay (VIEW) or JsonFieldEditor (EDIT)
 * 
 * WEBHOOKS:
 * - Generate: /connect-ai-marketing-buckets-generate (30 sec)
 * - Save: /connect-ai-marketing-buckets-save
 * - Update: /update-marketing-buckets
 * 
 * STORAGE:
 * - Google Sheets column: MarketingBucketsJSON (V2 format)
 * - Google Sheets column: MarketingBuckets (V1 legacy format - read-only)
 */

// AI Provider options with images
const AI_OPTIONS = {
  'chatgpt': { 
    name: 'ChatGPT', 
    company: 'OpenAI', 
    image: 'https://statics.myclickfunnels.com/workspace/erlRqn/image/19692037/file/64a860c0f47164e16c79c15111838613.png' 
  },
  'claude': { 
    name: 'Claude', 
    company: 'Anthropic', 
    image: 'https://statics.myclickfunnels.com/workspace/erlRqn/image/19692035/file/cddcafb9b756666327922d7ce273d756.png' 
  },
  'gemini': { 
    name: 'Gemini', 
    company: 'Google', 
    image: 'https://statics.myclickfunnels.com/workspace/erlRqn/image/19692036/file/82c86f59d5755c35f0898688b1283bb1.png' 
  },
  'other': { 
    name: 'Other', 
    company: 'Any AI tool', 
    image: 'https://statics.myclickfunnels.com/workspace/erlRqn/image/19802331/file/c48822c3a8201db9aadb0db5793109ec.png' 
  }
};

// Define the 3 context questions
const CONTEXT_QUESTIONS = [
  {
    number: 1,
    key: 'endResult',
    question: "What's the end result you help people achieve?",
    description: "The transformation or outcome they get from working with you",
    example: "Clear positioning and messaging that attracts ideal clients consistently",
    required: true,
    aiHelperText: "💡 Get AI Help"
  },
  {
    number: 2,
    key: 'bigProblems',
    question: "What are the big problems they face trying to do this themselves?",
    description: "The struggles and roadblocks that stop them from getting results alone",
    example: "Scattered marketing efforts, unclear messaging, inconsistent lead generation",
    required: true,
    aiHelperText: "💡 Get AI Help"
  },
  {
    number: 3,
    key: 'solutions',
    question: "What do you specifically do to help them?",
    description: "Your approach, methodology, or unique way of delivering results",
    example: "One-on-one clarity sessions that simplify positioning and messaging",
    required: false,
    aiHelperText: "💡 Get AI Help"
  }
];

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
  console.log('🚀 BucketsSection V2 loaded');
  
  // Flow States: loading | welcome | questions | generating | ai-refine | ai-refine-paste | review | viewing
  const [flowState, setFlowState] = useState('loading');
  const [loadingMessage, setLoadingMessage] = useState('Loading your information...');
  
  // Ref to track if initial load has completed
  const hasLoadedRef = React.useRef(false);
  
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
  const [selectedAI, setSelectedAI] = useState(null);
  const [persistedAI, setPersistedAI] = useState(null); // Remember AI choice across questions
  const [aiPrompt, setAiPrompt] = useState('');
  const [copyButtonText, setCopyButtonText] = useState('📋 Copy'); // For copy button feedback
  
  // Refine All 6 state
  const [refinePrompt, setRefinePrompt] = useState('');
  const [refinePastedResponse, setRefinePastedResponse] = useState('');
  const [editableRefinedBuckets, setEditableRefinedBuckets] = useState([]); // For editing before applying
  
  // Generated buckets
  const [buckets, setBuckets] = useState([]);
  const [metadata, setMetadata] = useState(null);
  
  // Context data from previous sections
  const [audienceAnswer, setAudienceAnswer] = useState('');
  const [topDogName, setTopDogName] = useState('');
  const [buyerProfileData, setBuyerProfileData] = useState(null);
  const [superPowerData, setSuperPowerData] = useState(null);
  const [voiceData, setVoiceData] = useState(null);
  
  // View/edit mode
  const [existingBuckets, setExistingBuckets] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedJson, setEditedJson] = useState(null);
  const [isJsonFormat, setIsJsonFormat] = useState(false);

  /**
   * LOAD DATA ON MOUNT
   */
  useEffect(() => {
    // Only load once
    if (hasLoadedRef.current) return;
    
    loadUserProfile();
  }, [userEmail]);

  /**
   * DEBUG: Log flowState changes
   */
  useEffect(() => {
    console.log('⚡ FlowState changed to:', flowState);
  }, [flowState]);

  /**
   * Load user profile data
   */
  const loadUserProfile = async () => {
    try {
      console.log('📂 Loading Buckets section data for:', userEmail);
      
      const response = await fetch(
        `https://automation.connectingpieces.com/webhook/get-user-profile?email=${encodeURIComponent(userEmail)}`,
        { method: 'GET' }
      );

      console.log('📡 Fetch response status:', response.status, response.statusText);

      if (!response.ok) {
        throw new Error(`Failed to load profile: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Profile data loaded successfully');
      console.log('📊 Raw data keys:', Object.keys(data));

      // Extract context data
      if (data.Audience) {
        setAudienceAnswer(data.Audience);
      }
      if (data.Guru) {
        setTopDogName(data.Guru);
      }
      
      // Handle BuyerProfile (multiple case variations)
      const buyerProfileJSON = data.BuyerProfileJSON || data.buyerProfileJSON || data.BuyerProfile || '';
      if (buyerProfileJSON && buyerProfileJSON !== 'PLACEHOLDER') {
        try {
          const buyerProfile = typeof buyerProfileJSON === 'string'
            ? JSON.parse(buyerProfileJSON)
            : buyerProfileJSON;
          setBuyerProfileData(buyerProfile);
        } catch (error) {
          console.warn('⚠️ BuyerProfile is not JSON');
          setBuyerProfileData(null);
        }
      }
      
      // Handle SuperPower (multiple case variations)
      const superPowerJSON = data.SuperPowerJSON || data.superPowerJSON || data.SuperPower || '';
      if (superPowerJSON && superPowerJSON !== 'PLACEHOLDER') {
        try {
          const superPower = typeof superPowerJSON === 'string'
            ? JSON.parse(superPowerJSON)
            : superPowerJSON;
          setSuperPowerData(superPower);
        } catch (error) {
          console.warn('⚠️ SuperPower is not JSON');
          setSuperPowerData(null);
        }
      }
      
      // Handle Voice (multiple case variations)
      const voiceJSON = data.VoiceJSON || data.VoiceJson || data.voiceJSON || data.YourVoice || data.yourVoice || '';
      if (voiceJSON && voiceJSON !== 'PLACEHOLDER') {
        try {
          const voice = typeof voiceJSON === 'string'
            ? JSON.parse(voiceJSON)
            : voiceJSON;
          setVoiceData(voice);
        } catch (error) {
          console.warn('⚠️ Voice is not JSON');
          setVoiceData(null);
        }
      }

      // Check for existing buckets
      // Try multiple case variations
      // Priority order: BucketsJSON (current) > MarketingBucketsJSON (future V2) > MarketingBuckets (legacy V1)
      const bucketsJSON = data.BucketsJSON || data.bucketsJSON || 
                         data.MarketingBucketsJSON || data.marketingBucketsJSON || '';
      const bucketsLegacy = data.MarketingBuckets || data.marketingBuckets || '';
      
      console.log('📂 Checking for buckets data...');
      console.log('  BucketsJSON:', !!data.BucketsJSON, 'bucketsJSON:', !!data.bucketsJSON);
      console.log('  MarketingBucketsJSON:', !!data.MarketingBucketsJSON, 'marketingBucketsJSON:', !!data.marketingBucketsJSON);
      console.log('  MarketingBuckets:', !!data.MarketingBuckets, 'marketingBuckets:', !!data.marketingBuckets);
      
      // Priority 1: MarketingBucketsJSON (V2 format)
      if (bucketsJSON && bucketsJSON !== 'PLACEHOLDER') {
        try {
          const parsed = typeof bucketsJSON === 'string'
            ? JSON.parse(bucketsJSON)
            : bucketsJSON;
          
          console.log('✅ Found MarketingBucketsJSON (V2 format)');
          console.log('  Data structure:', parsed);
          
          // V2 format has nested structure: { questions: {...}, buckets: [...] }
          // Store the FULL object (includes questions for redo + buckets for display)
          setExistingBuckets(parsed);
          setEditedJson(parsed);
          setIsJsonFormat(true);  // V2 format - can edit

          // If data exists, show it (regardless of mode)
          setFlowState('viewing');
        } catch (error) {
          console.error('❌ Error parsing MarketingBucketsJSON:', error);
          setFlowState('welcome');
        }
      }
      // Priority 2: MarketingBuckets (V1 legacy format)
      else if (bucketsLegacy && bucketsLegacy !== 'PLACEHOLDER') {
        try {
          const bucketsData = typeof bucketsLegacy === 'string'
            ? JSON.parse(bucketsLegacy)
            : bucketsLegacy;
          
          console.log('⚠️ Found MarketingBuckets (V1 legacy) - VIEW + REDO only (no EDIT)');
          setExistingBuckets(bucketsData);
          setEditedJson(bucketsData);
          setIsJsonFormat(false);  // V1 format - VIEW + REDO only

          // If data exists, show it (regardless of mode)
          setFlowState('viewing');
        } catch (error) {
          console.error('❌ Error parsing MarketingBuckets:', error);
          setFlowState('welcome');
        }
      } else {
        // No existing data - start with welcome
        console.log('ℹ️ No existing buckets data found - starting fresh');
        setFlowState('welcome');
      }
    } catch (error) {
      console.error('❌ Error loading profile:', error);
      setFlowState('welcome'); // Fallback to welcome
    } finally {
      // Mark that initial load has completed
      hasLoadedRef.current = true;
    }
  };

  /**
   * WELCOME SCREEN HANDLERS
   */
  const handleContinue = () => {
    console.log('➡️ Continue to questions');
    setFlowState('questions');
    setCurrentQuestionIndex(0);
  };

  /**
   * QUESTION HANDLERS
   */
  const handleAnswerChange = (key, value) => {
    setContextAnswers(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleAIHelperClick = (questionKey) => {
    console.log('💡 AI helper clicked for:', questionKey);
    setAiHelperQuestion({ key: questionKey });
    setAiHelperActive(true);
    
    // If they already chose an AI, use it automatically
    if (persistedAI) {
      console.log('🤖 Using previously selected AI:', persistedAI);
      setSelectedAI(persistedAI);
      const currentQuestion = CONTEXT_QUESTIONS.find(q => q.key === questionKey);
      const prompt = generateQuestionPrompt(currentQuestion);
      setAiPrompt(prompt);
    }
  };

  const handleAISelection = (aiProvider) => {
    console.log('🤖 AI selected:', aiProvider);
    setSelectedAI(aiProvider);
    setPersistedAI(aiProvider); // Remember this choice for future questions
    
    // Generate prompt for this question
    const currentQuestion = CONTEXT_QUESTIONS[currentQuestionIndex];
    const prompt = generateQuestionPrompt(currentQuestion);
    setAiPrompt(prompt);
    setCopyButtonText('📋 Copy'); // Reset copy button text
  };

  const generateQuestionPrompt = (question) => {
    let prompt = `Based on what you know about me, my audience, and what I do, help me answer this question:\n\n`;
    prompt += `Question: ${question.question}\n\n`;
    
    if (audienceAnswer) {
      prompt += `My Audience: ${audienceAnswer}\n\n`;
    }
    
    if (question.key === 'endResult') {
      prompt += `Given your understanding of my business and the people I serve, what specific end result or transformation do I help my clients achieve? Be as clear and specific as possible.`;
    } else if (question.key === 'bigProblems') {
      prompt += `Based on what you know about my audience and what I help them achieve, what are the biggest problems, frustrations, or roadblocks they face when trying to do this on their own? What stops them from getting the results they want?`;
    } else if (question.key === 'solutions') {
      prompt += `Knowing my expertise and approach, what do I specifically do to help my clients overcome these problems and achieve their desired results? What's my unique methodology or process?`;
    }
    
    return prompt;
  };

  const handleAIPaste = (pastedText) => {
    console.log('📋 AI response pasted');
    const cleaned = pastedText.trim();
    
    // Update the answer
    setContextAnswers(prev => ({
      ...prev,
      [aiHelperQuestion.key]: cleaned
    }));
    
    // Close AI helper
    setAiHelperActive(false);
    setAiHelperQuestion(null);
    setSelectedAI(null);
    setAiPrompt('');
  };

  const handleAICancel = () => {
    console.log('❌ AI helper cancelled');
    setAiHelperActive(false);
    setAiHelperQuestion(null);
    setSelectedAI(null);
    setAiPrompt('');
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    } else if (onBack) {
      onBack();
    }
  };

  const handleNextQuestion = () => {
    const currentConfig = CONTEXT_QUESTIONS[currentQuestionIndex];
    const currentAnswer = contextAnswers[currentConfig.key];

    // Check if required question is answered
    if (currentConfig.required && !currentAnswer.trim()) {
      alert('Please answer this question or use the AI helper.');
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
   * GENERATE BUCKETS
   */
  const handleGenerateBuckets = async () => {
    console.log('🎨 Generating buckets with OUR AI...');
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

      console.log('📤 Payload:', payload);

      const response = await fetch(
        'https://automation.connectingpieces.com/webhook/connect-ai-marketing-buckets-generate',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );

      if (!response.ok) {
        throw new Error('Failed to generate buckets');
      }

      const result = await response.json();
      console.log('✅ Buckets generated:', result);
      
      // Add number to each bucket if not present
      const numberedBuckets = (result.buckets || []).map((bucket, idx) => ({
        ...bucket,
        number: bucket.number || (idx + 1)
      }));
      
      setBuckets(numberedBuckets);
      setMetadata(result.metadata || null);
      
      setFlowState('review');
    } catch (error) {
      console.error('❌ Error generating buckets:', error);
      alert('Failed to generate marketing buckets. Please try again.');
      setFlowState('questions');
      setCurrentQuestionIndex(0);
    }
  };

  /**
   * REVIEW SCREEN HANDLERS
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
   * REFINE ALL 6 WITH AI
   */
  const handleRefineAllWithAI = () => {
    console.log('🤖 Refine All 6 with My AI');
    
    // Generate prompt with current buckets + context
    const prompt = generateRefinePrompt();
    setRefinePrompt(prompt);
    
    setFlowState('ai-refine');
  };

  const generateRefinePrompt = () => {
    let prompt = `Based on everything you know about me, my business, and the people I serve, I need your help refining these 6 marketing buckets.\n\n`;
    
    prompt += `Here's the context:\n\n`;
    
    // Add context
    if (audienceAnswer) {
      prompt += `My Audience: ${audienceAnswer}\n\n`;
    }
    
    if (contextAnswers.endResult) {
      prompt += `The End Result I Help Them Achieve: ${contextAnswers.endResult}\n\n`;
    }
    
    if (contextAnswers.bigProblems) {
      prompt += `The Big Problems They Face: ${contextAnswers.bigProblems}\n\n`;
    }
    
    if (buyerProfileData?.buyerProfile) {
      prompt += `Buyer Profile Insights:\n${JSON.stringify(buyerProfileData.buyerProfile, null, 2)}\n\n`;
    }
    
    if (superPowerData?.superPowerProfile) {
      prompt += `My Unique SuperPower:\n${JSON.stringify(superPowerData.superPowerProfile, null, 2)}\n\n`;
    }
    
    // Add current buckets
    prompt += `Here are the 6 marketing buckets I've created:\n\n`;
    buckets.forEach((bucket, idx) => {
      prompt += `Bucket ${idx + 1}: ${bucket.name}\n`;
      prompt += `Description: ${bucket.description || bucket.summary || ''}\n`;
      if (bucket.rationale) {
        prompt += `Rationale: ${bucket.rationale}\n`;
      }
      prompt += `\n`;
    });
    
    prompt += `Given your deep understanding of me, my audience, and what I do, please suggest 6 marketing buckets that would resonate most powerfully with my ideal clients. Consider:\n`;
    prompt += `- What topics would address their biggest pains and desires?\n`;
    prompt += `- What themes would showcase my unique expertise?\n`;
    prompt += `- What content would move them closer to working with me?\n\n`;
    
    prompt += `Return your suggestions in this exact JSON format:\n\n`;
    prompt += `{\n`;
    prompt += `  "buckets": [\n`;
    prompt += `    {\n`;
    prompt += `      "number": 1,\n`;
    prompt += `      "name": "Bucket Name",\n`;
    prompt += `      "description": "Brief description",\n`;
    prompt += `      "rationale": "Why this bucket works for your audience"\n`;
    prompt += `    }\n`;
    prompt += `  ]\n`;
    prompt += `}\n`;
    
    return prompt;
  };

  const handleRefineAISelection = (aiProvider) => {
    console.log('🤖 Refine AI selected:', aiProvider);
    setSelectedAI(aiProvider);
  };

  const handleRefinePaste = (pastedText) => {
    console.log('📋 Refine response pasted');
    setRefinePastedResponse(pastedText);
    setFlowState('ai-refine-paste');
  };

  const handleRefineCancel = () => {
    console.log('❌ Refine cancelled');
    setRefinePrompt('');
    setRefinePastedResponse('');
    setSelectedAI(null);
    setFlowState('review');
  };

  const handleApplyRefinements = () => {
    console.log('✅ Applying refinements...');
    
    try {
      // Use the edited refined buckets from state
      if (editableRefinedBuckets && editableRefinedBuckets.length > 0) {
        // Add numbers if not present
        const numberedBuckets = editableRefinedBuckets.map((bucket, idx) => ({
          ...bucket,
          number: bucket.number || (idx + 1)
        }));
        
        setBuckets(numberedBuckets);
        console.log('✅ Buckets updated from AI refinement');
      } else {
        throw new Error('No refined buckets available');
      }
      
      // Clear refine state and return to review
      setRefinePastedResponse('');
      setRefinePrompt('');
      setSelectedAI(null);
      setEditableRefinedBuckets([]); // Reset editable state
      setFlowState('review');
    } catch (error) {
      console.error('❌ Error applying refinements:', error);
      alert('Could not apply the refinements. Please try again.');
    }
  };

  const handleSkipRefinements = () => {
    console.log('⏭️ Skipping refinements');
    setRefinePastedResponse('');
    setRefinePrompt('');
    setSelectedAI(null);
    setEditableRefinedBuckets([]); // Reset editable state
    setFlowState('review');
  };

  /**
   * SUBMIT BUCKETS
   */
  const handleSubmit = async () => {
    console.log('💾 Saving buckets...');
    setFlowState('generating');
    setLoadingMessage('Saving your marketing buckets...');

    try {
      const payload = {
        email: userEmail,
        firstName: userFirstName,
        mode: mode,
        contextQuestions: contextAnswers,
        buckets: buckets,
        metadata: metadata
      };

      console.log('📤 Submit payload:', payload);

      const response = await fetch(
        'https://automation.connectingpieces.com/webhook/connect-ai-marketing-buckets-save',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );

      if (!response.ok) {
        throw new Error('Failed to save buckets');
      }

      const result = await response.json();
      console.log('✅ Buckets saved:', result);

      // Parse and store the buckets data
      // Try multiple case variations
      const bucketsJSON = result.BucketsJSON || result.bucketsJSON ||
                         result.MarketingBucketsJSON || result.marketingBucketsJSON || 
                         result.MarketingBuckets || result.marketingBuckets || '';
      
      if (bucketsJSON) {
        try {
          const bucketsData = typeof bucketsJSON === 'string'
            ? JSON.parse(bucketsJSON)
            : bucketsJSON;
          
          console.log('✅ Received buckets data');
          setExistingBuckets(bucketsData);
          setEditedJson(bucketsData);
          setIsJsonFormat(true);  // Newly generated = V2 format
        } catch (error) {
          console.error('❌ Error parsing buckets data:', error);
        }
      }

      if (mode === 'update') {
        setFlowState('viewing');
        if (onSave) {
          onSave({
            sectionId: 'buckets',
            data: result
          });
        }
      } else {
        // Onboarding mode - also go to viewing to show completion screen
        setFlowState('viewing');
      }
    } catch (error) {
      console.error('❌ Error saving buckets:', error);
      alert('Failed to save marketing buckets. Please try again.');
      setFlowState('review');
    }
  };

  /**
   * VIEW/EDIT HANDLERS
   */
  const handleEdit = () => {
    setIsEditMode(true);
  };

  const handleCancelEdit = () => {
    setEditedJson(existingBuckets);
    setIsEditMode(false);
  };

  const handleSaveEdit = async () => {
    console.log('💾 Saving edits...');
    console.log('📦 Data being saved:', editedJson);
    console.log('  Has questions:', !!editedJson?.questions);
    console.log('  Has buckets:', !!editedJson?.buckets);
    
    try {
      const payload = {
        email: userEmail,
        bucketsData: JSON.stringify(editedJson)
      };
      
      console.log('📤 Payload:', payload);
      
      const response = await fetch(
        'https://automation.connectingpieces.com/webhook/connect-ai-buckets-section-update',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );

      if (!response.ok) {
        throw new Error('Failed to save');
      }

      console.log('✅ Edits saved successfully');
      setExistingBuckets(editedJson);
      setIsEditMode(false);
      
      if (onSave) {
        onSave({
          sectionId: 'buckets',
          data: { BucketsJSON: editedJson }
        });
      }
    } catch (error) {
      console.error('❌ Error saving:', error);
      alert('Failed to save changes. Please try again.');
    }
  };

  const handleRedo = () => {
    console.log('🔄 Redo from start');
    
    // Pre-populate from existing data if available
    // Check for 'questions' (new V2 format) or 'contextQuestions' (old format)
    const questionsData = existingBuckets?.questions || existingBuckets?.contextQuestions;
    
    if (questionsData) {
      console.log('📝 Pre-filling answers from previous submission');
      setContextAnswers(questionsData);
    } else {
      setContextAnswers({
        endResult: '',
        bigProblems: '',
        solutions: ''
      });
    }
    
    setBuckets([]);
    setMetadata(null);
    setCurrentQuestionIndex(0);
    setFlowState('welcome');
  };

  /**
   * RENDER STATES
   */

  // Loading
  if (flowState === 'loading') {
    return <LoadingScreen message={loadingMessage} logoUrl={logoUrl} />;
  }

  // Generating
  if (flowState === 'generating') {
    return (
      <AIProcessingScreen
        message={loadingMessage}
        submessage="This may take up to 30 seconds"
        logoUrl={logoUrl}
      />
    );
  }

  // Welcome Screen
  if (flowState === 'welcome') {
    return (
      <SectionLayout
        title="Part 5: Marketing Buckets"
        description="Discover your 6 core marketing themes"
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
          
          {/* Info Right */}
          <div style={{ flex: 1 }}>
            <div style={{ background: '#f8f9fd', borderRadius: '12px', padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <span style={{ fontSize: '32px' }}>🎨</span>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#1a1a2e', margin: 0 }}>
                  Let's create your 6 marketing buckets
                </h3>
              </div>
              
              <p style={{ color: '#667eea', fontSize: '14px', fontWeight: 500, marginBottom: '16px' }}>
                Watch the short video first — to see exactly how this works!
              </p>
              
              <div style={{ background: 'white', borderRadius: '8px', padding: '16px', marginBottom: '20px' }}>
                <p style={{ fontSize: '14px', fontWeight: 600, color: '#2d2d44', marginBottom: '12px' }}>
                  Here's what you'll do:
                </p>
                <ol style={{ fontSize: '14px', color: '#6b6b7e', lineHeight: '1.8', paddingLeft: '20px', margin: 0 }}>
                  <li>Answer 3 simple questions about your business</li>
                  <li>Our AI generates your first draft of 6 buckets</li>
                  <li>Review and edit them inline</li>
                  <li>Optionally refine with your own AI for a second opinion</li>
                  <li>Save and start using them in your marketing!</li>
                </ol>
              </div>
              
              <div style={{ background: '#fff9e6', padding: '12px', borderRadius: '8px', display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '20px' }}>
                <span style={{ fontSize: '16px' }}>💡</span>
                <p style={{ fontSize: '13px', color: '#856404', margin: 0, lineHeight: '1.5' }}>
                  <strong>Pro tip:</strong> These 6 buckets will become the foundation of all your content and messaging!
                </p>
              </div>
              
              <button
                onClick={handleContinue}
                style={{
                  width: '100%',
                  padding: '16px 32px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '17px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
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
                Continue →
              </button>
            </div>
          </div>
        </div>
      </SectionLayout>
    );
  }

  // AI Helper for Questions (Popup + Paste)
  if (aiHelperActive && aiHelperQuestion && aiHelperQuestion.key !== 'refine') {
    const currentQuestion = CONTEXT_QUESTIONS.find(q => q.key === aiHelperQuestion.key);
    
    // Step 1: AI Selection
    if (!selectedAI) {
      return (
        <SectionLayout
          title="Part 5: Marketing Buckets"
          subtitle={currentQuestion.question}
          logoUrl={logoUrl}
          progress={progress}
        >
          <div style={{ maxWidth: '1000px', margin: '0 auto', textAlign: 'center' }}>
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{ fontSize: '24px', marginBottom: '12px', fontWeight: 600 }}>Choose Your AI</h3>
              <p style={{ fontSize: '16px', color: '#6b6b7e' }}>
                Which AI would you like to use for help with this question?
              </p>
            </div>

            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
              gap: '20px', 
              marginBottom: '32px',
              maxWidth: '900px',
              margin: '0 auto 32px auto'
            }}>
              {Object.entries(AI_OPTIONS).map(([key, ai]) => (
                <button
                  key={key}
                  onClick={() => handleAISelection(key)}
                  style={{
                    padding: '24px 20px',
                    background: 'white',
                    border: '2px solid #e5e7f5',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '12px'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.borderColor = '#667eea';
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.boxShadow = '0 8px 16px rgba(102, 126, 234, 0.2)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7f5';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <img 
                    src={ai.image} 
                    alt={ai.name}
                    style={{ 
                      width: '64px', 
                      height: '64px', 
                      objectFit: 'contain' 
                    }}
                  />
                  <div>
                    <div style={{ fontSize: '18px', fontWeight: 600, color: '#1a1a2e', marginBottom: '4px' }}>
                      {ai.name}
                    </div>
                    <div style={{ fontSize: '13px', color: '#6b6b7e' }}>
                      {ai.company}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <button
              onClick={handleAICancel}
              style={{
                padding: '12px 24px',
                background: '#e5e7f5',
                color: '#4a4a5e',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              Cancel
            </button>
          </div>
        </SectionLayout>
      );
    }

    // Step 2: Show Prompt
    if (!refinePastedResponse && selectedAI) {
      const aiUrls = {
        chatgpt: 'https://chat.openai.com',
        claude: 'https://claude.ai',
        gemini: 'https://gemini.google.com'
      };

      return (
        <SectionLayout
          title="Part 5: Marketing Buckets"
          subtitle={currentQuestion.question}
          logoUrl={logoUrl}
          progress={progress}
        >
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '18px', marginBottom: '12px' }}>Step 1: Copy this prompt</h3>
              <div style={{
                background: '#f8f9fd',
                padding: '16px',
                borderRadius: '8px',
                position: 'relative',
                marginBottom: '16px'
              }}>
                <pre style={{
                  whiteSpace: 'pre-wrap',
                  wordWrap: 'break-word',
                  fontFamily: 'monospace',
                  fontSize: '14px',
                  margin: 0
                }}>
                  {aiPrompt}
                </pre>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(aiPrompt);
                    setCopyButtonText('✅ Copied!');
                    setTimeout(() => setCopyButtonText('📋 Copy'), 2000);
                  }}
                  style={{
                    position: 'absolute',
                    top: '16px',
                    right: '16px',
                    padding: '8px 16px',
                    background: copyButtonText === '✅ Copied!' ? '#10b981' : '#667eea',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    transition: 'background 0.2s'
                  }}
                >
                  {copyButtonText}
                </button>
              </div>
            </div>

            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '18px', marginBottom: '12px' }}>
                Step 2: Open your existing {AI_OPTIONS[selectedAI]?.name} window
              </h3>
              <p style={{ fontSize: '14px', color: '#6b6b7e', marginBottom: '12px' }}>
                Or click the button below to open a new chat
              </p>
              <button
                onClick={() => window.open(aiUrls[selectedAI], '_blank')}
                style={{
                  padding: '12px 24px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '16px',
                  fontWeight: 600
                }}
              >
                Open New {AI_OPTIONS[selectedAI]?.name} Chat →
              </button>
            </div>

            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '18px', marginBottom: '12px' }}>Step 3: Paste the response here</h3>
              <textarea
                placeholder="Paste the AI's response here..."
                rows={10}
                style={{
                  width: '100%',
                  padding: '16px',
                  fontSize: '14px',
                  borderRadius: '8px',
                  border: '2px solid #e5e7f5',
                  fontFamily: 'monospace'
                }}
                onChange={(e) => handleAIPaste(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={handleAICancel}
                style={{
                  padding: '12px 24px',
                  background: '#e5e7f5',
                  color: '#4a4a5e',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </SectionLayout>
      );
    }
  }

  // AI Refine Flow - Step 1: AI Selection
  if (flowState === 'ai-refine' && !selectedAI) {
    return (
      <SectionLayout
        title="Part 5: Marketing Buckets"
        subtitle="Refine All 6 with Your AI"
        logoUrl={logoUrl}
        progress={progress}
      >
        <div style={{ maxWidth: '1000px', margin: '0 auto', textAlign: 'center' }}>
          <div style={{ marginBottom: '32px' }}>
            <h3 style={{ fontSize: '24px', marginBottom: '12px', fontWeight: 600 }}>Choose Your AI</h3>
            <p style={{ fontSize: '16px', color: '#6b6b7e' }}>
              Get a second opinion from your AI about these 6 buckets
            </p>
          </div>

          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '20px', 
            marginBottom: '32px',
            maxWidth: '900px',
            margin: '0 auto 32px auto'
          }}>
            {Object.entries(AI_OPTIONS).map(([key, ai]) => (
              <button
                key={key}
                onClick={() => handleRefineAISelection(key)}
                style={{
                  padding: '24px 20px',
                  background: 'white',
                  border: '2px solid #e5e7f5',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.borderColor = '#667eea';
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.boxShadow = '0 8px 16px rgba(102, 126, 234, 0.2)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.borderColor = '#e5e7f5';
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <img 
                  src={ai.image} 
                  alt={ai.name}
                  style={{ 
                    width: '64px', 
                    height: '64px', 
                    objectFit: 'contain' 
                  }}
                />
                <div>
                  <div style={{ fontSize: '18px', fontWeight: 600, color: '#1a1a2e', marginBottom: '4px' }}>
                    {ai.name}
                  </div>
                  <div style={{ fontSize: '13px', color: '#6b6b7e' }}>
                    {ai.company}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <button
            onClick={handleRefineCancel}
            style={{
              padding: '12px 24px',
              background: '#e5e7f5',
              color: '#4a4a5e',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            Cancel
          </button>
        </div>
      </SectionLayout>
    );
  }

  // AI Refine Flow - Step 2: Show Prompt + Paste
  if (flowState === 'ai-refine' && selectedAI) {
    const aiUrls = {
      chatgpt: 'https://chat.openai.com',
      claude: 'https://claude.ai',
      gemini: 'https://gemini.google.com'
    };

    return (
      <SectionLayout
        title="Part 5: Marketing Buckets"
        subtitle="Refine All 6 with Your AI"
        logoUrl={logoUrl}
        progress={progress}
      >
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '18px', marginBottom: '12px' }}>Step 1: Copy this prompt</h3>
            <div style={{
              background: '#f8f9fd',
              padding: '16px',
              borderRadius: '8px',
              position: 'relative',
              marginBottom: '16px',
              maxHeight: '400px',
              overflowY: 'auto'
            }}>
              <pre style={{
                whiteSpace: 'pre-wrap',
                wordWrap: 'break-word',
                fontFamily: 'monospace',
                fontSize: '13px',
                margin: 0
              }}>
                {refinePrompt}
              </pre>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(refinePrompt);
                  setCopyButtonText('✅ Copied!');
                  setTimeout(() => setCopyButtonText('📋 Copy'), 2000);
                }}
                style={{
                  position: 'absolute',
                  top: '16px',
                  right: '16px',
                  padding: '8px 16px',
                  background: copyButtonText === '✅ Copied!' ? '#10b981' : '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  transition: 'background 0.2s'
                }}
              >
                {copyButtonText}
              </button>
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '18px', marginBottom: '12px' }}>
              Step 2: Open your existing {AI_OPTIONS[selectedAI]?.name} window
            </h3>
            <p style={{ fontSize: '14px', color: '#6b6b7e', marginBottom: '12px' }}>
              Or click the button below to open a new chat
            </p>
            <button
              onClick={() => window.open(aiUrls[selectedAI], '_blank')}
              style={{
                padding: '12px 24px',
                background: '#667eea',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '16px',
                fontWeight: 600
              }}
            >
              Open New {AI_OPTIONS[selectedAI]?.name} Chat →
            </button>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '18px', marginBottom: '12px' }}>Step 3: Paste the response here</h3>
            <textarea
              value={refinePastedResponse}
              onChange={(e) => setRefinePastedResponse(e.target.value)}
              placeholder="Paste the AI's response here (should be JSON format)..."
              rows={12}
              style={{
                width: '100%',
                padding: '16px',
                fontSize: '13px',
                borderRadius: '8px',
                border: '2px solid #e5e7f5',
                fontFamily: 'monospace'
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button
              onClick={handleRefineCancel}
              style={{
                padding: '12px 24px',
                background: '#e5e7f5',
                color: '#4a4a5e',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
            <button
              onClick={() => setFlowState('ai-refine-paste')}
              disabled={!refinePastedResponse.trim()}
              style={{
                padding: '12px 24px',
                background: refinePastedResponse.trim() 
                  ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                  : '#d1d5db',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: refinePastedResponse.trim() ? 'pointer' : 'not-allowed',
                fontSize: '16px',
                fontWeight: 600
              }}
            >
              Continue →
            </button>
          </div>
        </div>
      </SectionLayout>
    );
  }

  // AI Refine Flow - Step 3: Paste Screen (Preview + Apply)
  if (flowState === 'ai-refine-paste') {
    // Try to parse the AI's response
    let refinedBuckets = null;
    let parseError = false;
    
    try {
      const cleaned = refinePastedResponse.trim();
      let jsonText = cleaned;
      
      // Remove markdown code blocks if present
      if (cleaned.startsWith('```json')) {
        jsonText = cleaned.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      } else if (cleaned.startsWith('```')) {
        jsonText = cleaned.replace(/```\n?/g, '');
      }
      
      const parsed = JSON.parse(jsonText);
      
      if (parsed.buckets && Array.isArray(parsed.buckets)) {
        refinedBuckets = parsed.buckets;
        
        // Initialize editable refined buckets if not already set
        if (editableRefinedBuckets.length === 0) {
          setEditableRefinedBuckets(refinedBuckets);
        }
      } else {
        parseError = true;
      }
    } catch (error) {
      parseError = true;
    }
    
    // Handler for editing refined buckets
    const handleRefinedBucketChange = (index, field, value) => {
      setEditableRefinedBuckets(prev => {
        const updated = [...prev];
        updated[index] = {
          ...updated[index],
          [field]: value
        };
        return updated;
      });
    };
    
    return (
      <SectionLayout
        title="Part 5: Marketing Buckets"
        subtitle="Compare Original vs AI Refined"
        logoUrl={logoUrl}
        progress={progress}
      >
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ marginBottom: '24px', padding: '16px', background: '#e7f5ff', borderRadius: '8px' }}>
            <p style={{ margin: 0, color: '#1971c2', fontSize: '14px' }}>
              ℹ️ <strong>Compare and edit the AI's suggestions.</strong> You can edit the refined buckets on the right before applying. Click "Apply Refinements" when ready, or "Skip" to keep your original buckets.
            </p>
          </div>

          {parseError ? (
            /* Show error if JSON parsing failed */
            <div style={{
              background: '#fff5f5',
              border: '2px solid #feb2b2',
              borderRadius: '8px',
              padding: '20px',
              marginBottom: '24px'
            }}>
              <h3 style={{ fontSize: '16px', color: '#c53030', marginBottom: '12px' }}>
                ⚠️ Could not parse AI response
              </h3>
              <p style={{ fontSize: '14px', color: '#742a2a', marginBottom: '16px' }}>
                The response doesn't appear to be valid JSON. Please check the format and try again.
              </p>
              <div style={{
                background: '#f8f9fd',
                padding: '16px',
                borderRadius: '8px',
                maxHeight: '300px',
                overflowY: 'auto'
              }}>
                <pre style={{
                  whiteSpace: 'pre-wrap',
                  wordWrap: 'break-word',
                  fontFamily: 'monospace',
                  fontSize: '13px',
                  margin: 0
                }}>
                  {refinePastedResponse}
                </pre>
              </div>
            </div>
          ) : (
            /* Show side-by-side comparison with editable right side */
            <div style={{ marginBottom: '24px' }}>
              {buckets.map((originalBucket, idx) => {
                const refinedBucket = editableRefinedBuckets[idx] || refinedBuckets?.[idx];
                
                return (
                  <div key={idx} style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '20px',
                    marginBottom: '24px',
                    padding: '20px',
                    background: 'white',
                    borderRadius: '12px',
                    border: '2px solid #e5e7f5'
                  }}>
                    {/* Original Bucket (Left - Read Only) */}
                    <div style={{
                      padding: '16px',
                      background: '#f8f9fd',
                      borderRadius: '8px',
                      border: '2px solid #e5e7f5'
                    }}>
                      <div style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        color: '#667eea',
                        marginBottom: '12px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}>
                        Original Bucket {originalBucket.number}
                      </div>
                      
                      <h4 style={{
                        fontSize: '18px',
                        fontWeight: 600,
                        color: '#1a1a2e',
                        marginBottom: '12px'
                      }}>
                        {originalBucket.name}
                      </h4>
                      
                      <p style={{
                        fontSize: '14px',
                        color: '#4a4a5e',
                        lineHeight: '1.6',
                        marginBottom: '12px'
                      }}>
                        {originalBucket.description || originalBucket.summary || ''}
                      </p>
                      
                      {originalBucket.rationale && (
                        <div style={{
                          padding: '12px',
                          background: 'white',
                          borderRadius: '6px',
                          fontSize: '13px',
                          color: '#6b6b7e'
                        }}>
                          <strong>Why:</strong> {originalBucket.rationale}
                        </div>
                      )}
                    </div>

                    {/* Refined Bucket (Right - Editable) */}
                    <div style={{
                      padding: '16px',
                      background: '#f0fdf4',
                      borderRadius: '8px',
                      border: '2px solid #86efac'
                    }}>
                      <div style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        color: '#059669',
                        marginBottom: '12px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}>
                        <span>AI Refined Bucket {refinedBucket?.number || idx + 1}</span>
                        <span style={{ fontSize: '11px', fontWeight: 500, color: '#10b981' }}>✏️ Editable</span>
                      </div>
                      
                      {/* Editable Name */}
                      <div style={{ marginBottom: '12px' }}>
                        <input
                          type="text"
                          value={refinedBucket?.name || ''}
                          onChange={(e) => handleRefinedBucketChange(idx, 'name', e.target.value)}
                          placeholder="Bucket name..."
                          style={{
                            width: '100%',
                            fontSize: '18px',
                            fontWeight: 600,
                            color: '#1a1a2e',
                            padding: '8px',
                            border: '2px solid #d1fae5',
                            borderRadius: '6px',
                            background: 'white',
                            fontFamily: 'inherit'
                          }}
                        />
                      </div>
                      
                      {/* Editable Description */}
                      <div style={{ marginBottom: '12px' }}>
                        <textarea
                          value={refinedBucket?.description || refinedBucket?.summary || ''}
                          onChange={(e) => handleRefinedBucketChange(idx, 'description', e.target.value)}
                          placeholder="Bucket description..."
                          rows={4}
                          style={{
                            width: '100%',
                            fontSize: '14px',
                            color: '#4a4a5e',
                            lineHeight: '1.6',
                            padding: '8px',
                            border: '2px solid #d1fae5',
                            borderRadius: '6px',
                            background: 'white',
                            fontFamily: 'inherit',
                            resize: 'vertical'
                          }}
                        />
                      </div>
                      
                      {/* Editable Rationale */}
                      <div>
                        <div style={{
                          fontSize: '13px',
                          fontWeight: 600,
                          color: '#059669',
                          marginBottom: '6px'
                        }}>
                          Why (Rationale):
                        </div>
                        <textarea
                          value={refinedBucket?.rationale || ''}
                          onChange={(e) => handleRefinedBucketChange(idx, 'rationale', e.target.value)}
                          placeholder="Why this bucket works for your audience..."
                          rows={2}
                          style={{
                            width: '100%',
                            fontSize: '13px',
                            color: '#6b6b7e',
                            padding: '8px',
                            border: '2px solid #d1fae5',
                            borderRadius: '6px',
                            background: 'white',
                            fontFamily: 'inherit',
                            resize: 'vertical'
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button
              onClick={handleSkipRefinements}
              style={{
                padding: '12px 24px',
                background: '#e5e7f5',
                color: '#4a4a5e',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '16px',
                fontWeight: 600
              }}
            >
              Skip (Keep Current)
            </button>
            <button
              onClick={handleApplyRefinements}
              disabled={parseError}
              style={{
                padding: '12px 24px',
                background: parseError 
                  ? '#d1d5db'
                  : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: 600,
                cursor: parseError ? 'not-allowed' : 'pointer',
                opacity: parseError ? 0.6 : 1
              }}
            >
              ✅ Apply Refinements
            </button>
          </div>
        </div>
      </SectionLayout>
    );
  }

  // Questions Screen
  if (flowState === 'questions') {
    const currentConfig = CONTEXT_QUESTIONS[currentQuestionIndex];
    const currentAnswer = contextAnswers[currentConfig.key];

    return (
      <SectionLayout
        title="Part 5: Marketing Buckets"
        subtitle={`Question ${currentConfig.number} of 3`}
        logoUrl={logoUrl}
        progress={progress}
        showBackButton={currentQuestionIndex === 0 && showBackButton}
        onBack={currentQuestionIndex === 0 ? onBack : null}
      >
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '24px', marginBottom: '12px' }}>
              {currentConfig.question}
            </h2>
            <p style={{ fontSize: '16px', color: '#6b6b7e', marginBottom: '8px' }}>
              {currentConfig.description}
            </p>
            {currentConfig.example && (
              <div style={{
                background: '#f8f9fd',
                padding: '12px',
                borderRadius: '8px',
                borderLeft: '3px solid #667eea'
              }}>
                <p style={{ fontSize: '13px', color: '#667eea', margin: '0 0 4px 0', fontWeight: 600 }}>
                  Example:
                </p>
                <p style={{ fontSize: '14px', color: '#2d2d44', margin: 0 }}>
                  {currentConfig.example}
                </p>
              </div>
            )}
          </div>

          {/* AI Helper Button */}
          <div style={{ textAlign: 'center', marginBottom: '16px' }}>
            <button
              onClick={() => handleAIHelperClick(currentConfig.key)}
              style={{
                padding: '12px 24px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '15px',
                fontWeight: 600,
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
    );
  }

  // Review Screen
  if (flowState === 'review') {
    return (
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
                <div>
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
    );
  }

  // Viewing Screen (VIEW or EDIT mode)
  if (flowState === 'viewing' && existingBuckets) {
    // Log what we're displaying
    console.log('👀 Viewing mode - Data structure:', {
      hasBuckets: !!existingBuckets.buckets,
      hasQuestions: !!(existingBuckets.questions || existingBuckets.contextQuestions),
      isJsonFormat: isJsonFormat,
      displayingBucketsOnly: true  // Only showing buckets, questions hidden
    });
  // Onboarding mode completion screen
  if (mode === 'onboarding') {
    return (
      <SectionLayout title="Part 5: Marketing Buckets" progress={progress} logoUrl={logoUrl}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px', textAlign: 'center' }}>
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>✅</div>
          <h2 style={{ fontSize: '28px', fontWeight: 600, color: '#1a1a2e', marginBottom: '16px' }}>
            Marketing Buckets Complete!
          </h2>
          <p style={{ fontSize: '16px', color: '#6b6b7e', marginBottom: '32px' }}>
            Your marketing buckets have been generated and saved. You can continue to complete onboarding or redo this part.
          </p>
          
          {existingBuckets && existingBuckets.buckets && (
            <div style={{
              padding: '24px',
              background: '#f8f9fd',
              border: '2px solid #e5e7f5',
              borderRadius: '12px',
              marginBottom: '32px',
              textAlign: 'left'
            }}>
              {/* Display each bucket as a card */}
              {(existingBuckets?.buckets || existingBuckets || []).map((bucket, index) => (
                <div key={index} style={{
                  marginBottom: index < ((existingBuckets?.buckets || existingBuckets).length - 1) ? '24px' : '0',
                  padding: '24px',
                  background: 'white',
                  border: '2px solid #e5e7f5',
                  borderRadius: '12px'
                }}>
                  {/* Bucket Number */}
                  <div style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#667eea',
                    marginBottom: '8px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    Bucket {bucket.number || index + 1}
                  </div>
                  
                  {/* Bucket Name */}
                  <h3 style={{
                    fontSize: '20px',
                    fontWeight: 600,
                    color: '#1a1a2e',
                    marginBottom: '16px'
                  }}>
                    {bucket.name}
                  </h3>
                  
                  {/* Description */}
                  {bucket.description && (
                    <div style={{ marginBottom: '16px' }}>
                      <div style={{
                        fontSize: '13px',
                        fontWeight: 600,
                        color: '#667eea',
                        marginBottom: '8px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}>
                        Description
                      </div>
                      <p style={{
                        fontSize: '14px',
                        color: '#4a4a5e',
                        lineHeight: '1.7',
                        margin: 0
                      }}>
                        {bucket.description}
                      </p>
                    </div>
                  )}
                  
                  {/* Rationale */}
                  {bucket.rationale && (
                    <div style={{
                      padding: '16px',
                      background: '#f8f9fd',
                      borderRadius: '8px'
                    }}>
                      <div style={{
                        fontSize: '13px',
                        fontWeight: 600,
                        color: '#667eea',
                        marginBottom: '8px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}>
                        Why This Works
                      </div>
                      <p style={{
                        fontSize: '14px',
                        color: '#6b6b7e',
                        lineHeight: '1.7',
                        margin: 0
                      }}>
                        {bucket.rationale}
                      </p>
                    </div>
                  )}
                </div>
              ))}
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
                    sectionId: 'buckets',
                    data: existingBuckets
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
              Complete Onboarding →
            </button>
          </div>
        </div>
      </SectionLayout>
    );
  }

  // Update mode - existing functionality
  if (mode === 'update') {
    
    return (
      <SectionLayout
        title="Part 5: Marketing Buckets"
        description="Review and update your marketing buckets"
        progress={null}
        logoUrl={logoUrl}
      >
        {/* Action Buttons */}
        <div style={{ marginBottom: '20px', display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          {!isEditMode ? (
            <>
              {isJsonFormat && (  /* Only show Edit button for V2 format */
                <button
                  onClick={handleEdit}
                  style={{
                    padding: '10px 20px',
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
              )}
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
                onClick={handleCancelEdit}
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
                onClick={handleSaveEdit}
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
        {isEditMode ? (
          /* EDIT MODE: Inline Card Editing - Same visual style as view mode */
          <div>
            <div style={{ 
              marginBottom: '20px', 
              padding: '16px',
              background: '#f0f7ff',
              border: '1px solid #bfdbfe',
              borderRadius: '8px',
              color: '#1e40af',
              fontSize: '14px'
            }}>
              💡 <strong>Edit your 6 Marketing Buckets below.</strong> Click into any field to edit. All changes are saved when you click "Save Changes" above.
            </div>
            
            {/* Display each bucket as an editable card */}
            {(editedJson?.buckets || editedJson || []).map((bucket, index) => (
              <div key={index} style={{
                marginBottom: '24px',
                padding: '24px',
                background: 'white',
                border: '2px solid #667eea',
                borderRadius: '12px'
              }}>
                {/* Bucket Number (Read-only) */}
                <div style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#667eea',
                  marginBottom: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Bucket {bucket.number || index + 1}
                </div>
                
                {/* Editable Bucket Name */}
                <div style={{ marginBottom: '16px' }}>
                  <input
                    type="text"
                    value={bucket.name || ''}
                    onChange={(e) => {
                      const updatedBuckets = [...(editedJson?.buckets || editedJson)];
                      updatedBuckets[index] = {
                        ...updatedBuckets[index],
                        name: e.target.value
                      };
                      setEditedJson({
                        ...(existingBuckets || {}),
                        buckets: updatedBuckets
                      });
                    }}
                    placeholder="Bucket name..."
                    style={{
                      width: '100%',
                      fontSize: '20px',
                      fontWeight: 600,
                      color: '#1a1a2e',
                      lineHeight: '1.3',
                      padding: '8px',
                      border: '2px solid #d1d5f5',
                      borderRadius: '6px',
                      background: '#f8f9fd',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>
                
                {/* Editable Description */}
                <div style={{ marginBottom: '16px' }}>
                  <div style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#667eea',
                    marginBottom: '8px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    Description
                  </div>
                  <textarea
                    value={bucket.description || ''}
                    onChange={(e) => {
                      const updatedBuckets = [...(editedJson?.buckets || editedJson)];
                      updatedBuckets[index] = {
                        ...updatedBuckets[index],
                        description: e.target.value
                      };
                      setEditedJson({
                        ...(existingBuckets || {}),
                        buckets: updatedBuckets
                      });
                    }}
                    placeholder="Bucket description..."
                    rows={4}
                    style={{
                      width: '100%',
                      fontSize: '15px',
                      color: '#4a4a5e',
                      lineHeight: '1.7',
                      padding: '12px',
                      border: '2px solid #d1d5f5',
                      borderRadius: '6px',
                      background: '#f8f9fd',
                      fontFamily: 'inherit',
                      resize: 'vertical'
                    }}
                  />
                </div>
                
                {/* Editable Rationale */}
                <div style={{
                  padding: '16px',
                  background: '#f0f7ff',
                  borderRadius: '8px',
                  border: '2px solid #bfdbfe'
                }}>
                  <div style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#667eea',
                    marginBottom: '8px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    Why This Works
                  </div>
                  <textarea
                    value={bucket.rationale || ''}
                    onChange={(e) => {
                      const updatedBuckets = [...(editedJson?.buckets || editedJson)];
                      updatedBuckets[index] = {
                        ...updatedBuckets[index],
                        rationale: e.target.value
                      };
                      setEditedJson({
                        ...(existingBuckets || {}),
                        buckets: updatedBuckets
                      });
                    }}
                    placeholder="Why this bucket works for your audience..."
                    rows={3}
                    style={{
                      width: '100%',
                      fontSize: '14px',
                      color: '#6b6b7e',
                      lineHeight: '1.7',
                      padding: '12px',
                      border: '2px solid #bfdbfe',
                      borderRadius: '6px',
                      background: 'white',
                      fontFamily: 'inherit',
                      resize: 'vertical'
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* VIEW MODE: Custom Buckets Display - No array indices */
          <div>
            {/* Display each bucket as a card */}
            {(existingBuckets?.buckets || existingBuckets || []).map((bucket, index) => (
              <div key={index} style={{
                marginBottom: '24px',
                padding: '24px',
                background: 'white',
                border: '2px solid #e5e7f5',
                borderRadius: '12px'
              }}>
                {/* Bucket Number */}
                <div style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#667eea',
                  marginBottom: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Bucket {bucket.number || index + 1}
                </div>
                
                {/* Bucket Name */}
                <h3 style={{
                  fontSize: '20px',
                  fontWeight: 600,
                  color: '#1a1a2e',
                  marginBottom: '16px',
                  lineHeight: '1.3'
                }}>
                  {bucket.name}
                </h3>
                
                {/* Description */}
                {bucket.description && (
                  <div style={{ marginBottom: '16px' }}>
                    <div style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#667eea',
                      marginBottom: '8px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      Description
                    </div>
                    <p style={{
                      fontSize: '15px',
                      color: '#4a4a5e',
                      lineHeight: '1.7',
                      margin: 0
                    }}>
                      {bucket.description}
                    </p>
                  </div>
                )}
                
                {/* Rationale */}
                {bucket.rationale && (
                  <div style={{
                    padding: '16px',
                    background: '#f8f9fd',
                    borderRadius: '8px',
                    border: '1px solid #e5e7f5'
                  }}>
                    <div style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#667eea',
                      marginBottom: '8px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      Why This Works
                    </div>
                    <p style={{
                      fontSize: '14px',
                      color: '#6b6b7e',
                      lineHeight: '1.7',
                      margin: 0
                    }}>
                      {bucket.rationale}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </SectionLayout>
    );
  }

  // Fallback
  return <LoadingScreen message="Loading..." logoUrl={logoUrl} />;
  }
}