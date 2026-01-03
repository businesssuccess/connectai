import React, { useState, useEffect } from 'react';
import SectionLayout from '../shared/SectionLayout';
import LoadingScreen from '../shared/LoadingScreen';
import AIProcessingScreen from '../shared/AIProcessingScreen';
import JsonFieldEditor from '../shared/JsonFieldEditor';
import JsonFieldDisplay from '../shared/JsonFieldDisplay';
import { debugLog } from '../../../utils/auth';

/**
 * VoiceSection Component - V2
 * 
 * Part 4 of 5 - Your Voice
 * 
 * FLOW:
 * 1. Loading - Fetch existing data
 * 2. Welcome - Video + "Continue to Samples" button
 * 3. Sample Upload (optional but recommended)
 * 4. AI Sample Analysis (if samples provided) → 30 seconds
 * 5. Voice Questions (10 + 2 for email signature)
 *    - Pre-filled if samples analyzed
 * 6. Submit → AI generates full Voice Map JSON → 1-2 minutes
 * 7. Review/Edit (JsonFieldDisplay VIEW or JsonFieldEditor EDIT)
 * 
 * WEBHOOKS:
 * - Sample Analysis: /connect-ai-voice-analyze-samples (30 sec)
 * - Final Voice Map: /connect-ai-voice-section-save (1-2 min)
 * - Update: /update-voice-profile
 * 
 * STORAGE:
 * - Google Sheets column: VoiceJSON (or VoiceJson/voiceJSON) - V2 format
 * - Google Sheets column: YourVoice (or yourVoice) - V1 legacy format (read-only)
 */

// Define 10 voice questions + 2 email questions
const VOICE_QUESTIONS = [
  {
    number: 1,
    key: 'q1_readerFeeling',
    question: "What do you want people to feel when they read or hear from you?",
    description: "The emotional response you want to create in your audience",
    example: "Calm, clear, and grounded · Inspired and motivated · Understood and supported",
    placeholder: "Describe the feeling or emotion you want to create..."
  },
  {
    number: 2,
    key: 'q2_voicePersonality',
    question: "How would you describe your communication style?",
    description: "The overall personality of your voice",
    example: "Warm and encouraging · Direct and challenging · Thoughtful and analytical",
    placeholder: "Choose the style that feels most natural to you..."
  },
  {
    number: 3,
    key: 'q3_energyRhythm',
    question: "What's your natural writing energy and rhythm?",
    description: "Sentence patterns and energy level",
    example: "Short punchy sentences with high energy · Flowing conversational with calm confidence · Mix of both",
    placeholder: "Describe your sentence style and energy..."
  },
  {
    number: 4,
    key: 'q4_commonPhrases',
    question: "What words or phrases do you use often?",
    description: "Your signature phrases (3-5 examples)",
    example: "\"hasn't fully clicked yet\" · \"make sense of\" · \"the pieces are there\" · \"calm and connected\"",
    placeholder: "List 3-5 phrases you find yourself using repeatedly..."
  },
  {
    number: 5,
    key: 'q5_metaphorPreference',
    question: "What comparisons or analogies do you naturally use?",
    description: "Your metaphor themes",
    example: "LEGO pieces and building · Journeys and paths · Before/after transformations",
    placeholder: "Describe the types of comparisons you make..."
  },
  {
    number: 6,
    key: 'q6_formalityLevel',
    question: "Do you write like you're talking to a friend or a colleague?",
    description: "Your formality level",
    example: "Casual friend · Professional colleague · Professional but warm · Formal expert",
    placeholder: "Describe your level of formality..."
  },
  {
    number: 7,
    key: 'q7_humorEdge',
    question: "Do you use humor, playfulness, or stay straightforward?",
    description: "Your humor and edge tolerance",
    example: "Playful and witty · Subtle relatable humor · Straightforward no jokes · Sarcastic with edge",
    placeholder: "Describe your approach to humor..."
  },
  {
    number: 8,
    key: 'q8_storytellingStyle',
    question: "How do you share stories or examples?",
    description: "Your storytelling approach",
    example: "Principle-driven with brief examples · Personal stories upfront · Skip stories, go straight to advice",
    placeholder: "Describe your storytelling style..."
  },
  {
    number: 9,
    key: 'q9_vulnerabilityLevel',
    question: "How personal do you get in your writing?",
    description: "Your vulnerability level",
    example: "Honest but not oversharing · Very personal and vulnerable · Professional with minimal personal",
    placeholder: "Describe how much you share personally..."
  },
  {
    number: 10,
    key: 'q10_reassuranceLine',
    question: "If your ideal client was struggling, what would you say to reassure them?",
    description: "Your signature reassurance (10-second message)",
    example: "\"You're not behind - your business just needs the pieces connected\" · \"Everyone feels this way at first\"",
    placeholder: "Write your reassurance message..."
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
  console.log('🚀 VoiceSection V2 loaded');
  
  // Flow States: loading | welcome | samples | analyzing | input | processing | viewing
  const [flowState, setFlowState] = useState('loading');
  const [loadingMessage, setLoadingMessage] = useState('Loading your information...');
  
  // Ref to track if initial load has completed
  const hasLoadedRef = React.useRef(false);
  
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
  const [answers, setAnswers] = useState({});
  
  // Context data
  const [audienceAnswer, setAudienceAnswer] = useState('');
  const [topDogName, setTopDogName] = useState('');
  const [topDogDifferent, setTopDogDifferent] = useState('');
  const [buyerProfileData, setBuyerProfileData] = useState(null);
  const [superPowerData, setSuperPowerData] = useState(null);
  
  // View/edit mode
  const [existingVoice, setExistingVoice] = useState(null);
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
      console.log('📂 Loading Voice section data for:', userEmail);
      
      const response = await fetch(
        `https://automation.connectingpieces.com/webhook/get-user-profile?email=${encodeURIComponent(userEmail)}`,
        { method: 'GET' }
      );

      if (!response.ok) {
        throw new Error(`Failed to load profile: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Profile data loaded');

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
        } catch (error) {
          console.warn('⚠️ BuyerProfile is not JSON');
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
        } catch (error) {
          console.warn('⚠️ SuperPower is not JSON');
          setSuperPowerData(null);
        }
      }

      // Check for existing voice data
      // Try multiple case variations for field names
      const voiceJSON = data.VoiceJSON || data.VoiceJson || data.voiceJSON || '';
      const yourVoice = data.YourVoice || data.yourVoice || '';
      
      console.log('📂 Checking for voice data...');
      console.log('  VoiceJSON:', !!data.VoiceJSON, 'VoiceJson:', !!data.VoiceJson, 'voiceJSON:', !!data.voiceJSON);
      console.log('  YourVoice:', !!data.YourVoice, 'yourVoice:', !!data.yourVoice);
      
      // Priority 1: VoiceJSON (V2 format)
      if (voiceJSON && voiceJSON !== 'PLACEHOLDER') {
        try {
          const voiceData = typeof voiceJSON === 'string'
            ? JSON.parse(voiceJSON)
            : voiceJSON;
          
          console.log('✅ Found VoiceJSON (V2 format) - Full functionality');
          setExistingVoice(voiceData);
          setEditedJson(voiceData);
          setIsJsonFormat(true);  // V2 format - full functionality (VIEW/EDIT/REDO)

          // If data exists, show it (regardless of mode)
          setFlowState('viewing');
        } catch (error) {
          console.error('❌ Error parsing VoiceJSON:', error);
          setFlowState('welcome');
        }
      }
      // Priority 2: YourVoice (V1 legacy format)
      else if (yourVoice && yourVoice !== 'PLACEHOLDER') {
        try {
          const voiceData = typeof yourVoice === 'string'
            ? JSON.parse(yourVoice)
            : yourVoice;
          
          console.log('⚠️ Found YourVoice (V1 legacy) - VIEW + REDO only (no EDIT)');
          setExistingVoice(voiceData);
          setEditedJson(voiceData);
          setIsJsonFormat(false);  // V1 format - VIEW + REDO only (no EDIT)

          // If data exists, show it (regardless of mode)
          setFlowState('viewing');
        } catch (error) {
          console.error('❌ Error parsing YourVoice:', error);
          setFlowState('welcome');
        }
      } else {
        // No existing data - start with welcome
        console.log('ℹ️ No existing voice data found - starting fresh');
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
  const handleContinueToSamples = () => {
    console.log('➡️ Continue to samples');
    setFlowState('samples');
  };

  /**
   * SAMPLE SCREEN HANDLERS
   */
  const handleSampleChange = (key, value) => {
    setSamples(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSkipSamples = () => {
    console.log('⏭️ Skipping samples');
    setSamplesProvided(false);
    setFlowState('input');
  };

  const handleAnalyzeSamples = async () => {
    // Check if at least one sample provided
    const hasSamples = Object.values(samples).some(s => s.trim());
    
    if (!hasSamples) {
      alert('Please provide at least one writing sample to analyze.');
      return;
    }

    console.log('🔍 Analyzing samples...');
    setFlowState('analyzing');
    setLoadingMessage('Analyzing your writing samples...');

    try {
      const payload = {
        email: userEmail,
        samples: samples,
        audience: audienceAnswer,
        topDog: topDogName,
        buyerProfile: buyerProfileData,
        superPower: superPowerData
      };

      const response = await fetch(
        'https://automation.connectingpieces.com/webhook/connect-ai-voice-analyze-samples',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );

      if (!response.ok) {
        throw new Error('Failed to analyze samples');
      }

      const result = await response.json();
      console.log('✅ Sample analysis complete:', result);

      // Store extracted patterns
      setExtractedFromSamples(result.extractedPatterns || {});
      
      // Pre-fill answers if AI suggested them
      if (result.suggestedAnswers) {
        console.log('✅ Using suggested answers from AI');
        setAnswers(result.suggestedAnswers);
      }
      
      setSamplesProvided(true);
      setFlowState('input');
    } catch (error) {
      console.error('❌ Error analyzing samples:', error);
      alert('Failed to analyze samples. You can still continue and answer questions manually.');
      setFlowState('input');
    }
  };

  /**
   * INPUT SCREEN HANDLERS
   */
  const handleAnswerChange = (key, value) => {
    setAnswers(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSubmitAnswers = async () => {
    // Validate all questions are answered
    const allAnswered = ALL_QUESTIONS.every(q => {
      const answer = answers[q.key];
      return answer && answer.trim();
    });

    if (!allAnswered) {
      alert('Please answer all questions before continuing.');
      return;
    }

    console.log('📤 Submitting answers...');
    setFlowState('processing');
    setLoadingMessage('Generating your Voice Map...');

    try {
      const payload = {
        email: userEmail,
        firstName: userFirstName,
        mode: mode,
        samples: samplesProvided ? samples : null,
        extractedPatterns: extractedFromSamples,
        answers: answers,
        audience: audienceAnswer,
        topDog: topDogName,
        buyerProfile: buyerProfileData,
        superPower: superPowerData
      };

      const response = await fetch(
        'https://automation.connectingpieces.com/webhook/connect-ai-voice-section-save',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );

      if (!response.ok) {
        throw new Error('Failed to generate Voice Map');
      }

      const result = await response.json();
      console.log('✅ Voice Map generated:', result);

      // Parse and store the voice data
      // Try multiple case variations for field names
      const voiceJSON = result.VoiceJSON || result.VoiceJson || result.voiceJSON || '';
      const yourVoice = result.YourVoice || result.yourVoice || '';
      
      // Priority 1: VoiceJSON (V2 format)
      if (voiceJSON) {
        try {
          const voiceData = typeof voiceJSON === 'string'
            ? JSON.parse(voiceJSON)
            : voiceJSON;
          
          console.log('✅ Received VoiceJSON (V2 format)');
          setExistingVoice(voiceData);
          setEditedJson(voiceData);
          setIsJsonFormat(true);  // V2 format - can edit
        } catch (error) {
          console.error('❌ Error parsing VoiceJSON:', error);
        }
      }
      // Priority 2: YourVoice (V1 legacy format)
      else if (yourVoice) {
        try {
          const voiceData = typeof yourVoice === 'string'
            ? JSON.parse(yourVoice)
            : yourVoice;
          
          console.log('⚠️ Received YourVoice (V1 format) - upgrading to V2');
          setExistingVoice(voiceData);
          setEditedJson(voiceData);
          setIsJsonFormat(true);  // Treat as V2 since we just generated it
        } catch (error) {
          console.error('❌ Error parsing YourVoice:', error);
        }
      }

      if (mode === 'update') {
        setFlowState('viewing');
        if (onSave) {
          onSave({
            sectionId: 'voice',
            data: result
          });
        }
      } else {
        // Onboarding mode - also go to viewing to show completion screen
        setFlowState('viewing');
      }
    } catch (error) {
      console.error('❌ Error generating Voice Map:', error);
      alert('Failed to generate Voice Map. Please try again.');
      setFlowState('input');
    }
  };

  /**
   * VIEW/EDIT HANDLERS
   */
  const handleEdit = () => {
    setIsEditMode(true);
  };

  const handleCancelEdit = () => {
    // Reset editedJson to original
    setEditedJson(existingVoice);
    setIsEditMode(false);
  };

  const handleSaveEdit = async () => {
    console.log('💾 Saving edits...');
    
    try {
      const response = await fetch(
        'https://automation.connectingpieces.com/webhook/connect-ai-voice-section--update',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: userEmail,
            voiceData: JSON.stringify(editedJson)  // Save entire structure (samples, questions, voiceMap)
          })
        }
      );

      if (!response.ok) {
        throw new Error('Failed to save');
      }

      console.log('✅ Edits saved');
      setExistingVoice(editedJson);
      setIsEditMode(false);
      
      if (onSave) {
        onSave({
          sectionId: 'voice',
          data: { VoiceJSON: editedJson }
        });
      }
    } catch (error) {
      console.error('❌ Error saving:', error);
      alert('Failed to save changes. Please try again.');
    }
  };

  /**
   * Handle voiceMap-only editing (preserve samples and questions)
   */
  const handleVoiceMapChange = (updatedVoiceMap) => {
    setEditedJson({
      ...editedJson,
      voiceMap: updatedVoiceMap
    });
  };

  const handleRedo = () => {
    console.log('🔄 Redo from start');
    
    // Pre-populate from existing data if available
    if (existingVoice?.questions) {
      console.log('📝 Pre-filling answers from previous submission');
      setAnswers(existingVoice.questions);
    } else {
      setAnswers({});
    }
    
    if (existingVoice?.samples) {
      console.log('📝 Pre-filling samples from previous submission');
      setSamples(existingVoice.samples);
    } else {
      setSamples({ email: '', social: '', group: '', other: '' });
    }
    
    setSamplesProvided(false);
    setExtractedFromSamples(null);
    setFlowState('welcome');
  };

  /**
   * RENDER STATES
   */

  // Loading
  if (flowState === 'loading') {
    return <LoadingScreen message={loadingMessage} logoUrl={logoUrl} />;
  }

  // Analyzing samples
  if (flowState === 'analyzing') {
    return (
      <AIProcessingScreen
        message="Analyzing your writing samples..."
        submessage="This will take about 30 seconds"
        logoUrl={logoUrl}
      />
    );
  }

  // Processing final voice map
  if (flowState === 'processing') {
    return (
      <AIProcessingScreen
        message="Generating your Voice Map..."
        submessage="This may take 1-2 minutes"
        logoUrl={logoUrl}
      />
    );
  }

  // Welcome Screen
  if (flowState === 'welcome') {
    return (
      <SectionLayout
        title="Part 4: Your Voice"
        description="Discover your unique communication style and voice patterns"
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
                <span style={{ fontSize: '32px' }}>🎥</span>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#1a1a2e', margin: 0 }}>
                  Let's discover your unique voice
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
                  <li>Upload 2-4 writing samples (optional but recommended)</li>
                  <li>AI will analyze your natural voice patterns</li>
                  <li>Answer 12 simple questions about your style</li>
                  <li>AI generates your complete Voice Map</li>
                  <li>Use it for all your content creation!</li>
                </ol>
              </div>
              
              <div style={{ background: '#fff9e6', padding: '12px', borderRadius: '8px', display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '20px' }}>
                <span style={{ fontSize: '16px' }}>💡</span>
                <p style={{ fontSize: '13px', color: '#856404', margin: 0, lineHeight: '1.5' }}>
                  <strong>Pro tip:</strong> The more samples you provide, the more accurate your Voice Map will be!
                </p>
              </div>
              
              <button
                onClick={handleContinueToSamples}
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
                Continue to Samples →
              </button>
            </div>
          </div>
        </div>
      </SectionLayout>
    );
  }

  // Samples Screen
  if (flowState === 'samples') {
    return (
      <SectionLayout
        title="Part 4: Your Voice"
        subtitle="Upload Writing Samples (Optional)"
        logoUrl={logoUrl}
        progress={progress}
        showBackButton={showBackButton}
        onBack={onBack}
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

            {/* Other Sample */}
            <div>
              <label style={{
                display: 'block',
                fontSize: '16px',
                fontWeight: 600,
                marginBottom: '8px'
              }}>
                ✍️ Other Writing Sample
              </label>
              <textarea
                value={samples.other}
                onChange={(e) => handleSampleChange('other', e.target.value)}
                placeholder="Paste any other writing sample (blog post, article, etc.)"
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
          <div style={{ marginTop: '32px', display: 'flex', gap: '16px', justifyContent: 'center' }}>
            <button
              onClick={handleSkipSamples}
              style={{
                padding: '14px 32px',
                background: 'white',
                color: '#667eea',
                border: '2px solid #667eea',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Skip for Now
            </button>
            <button
              onClick={handleAnalyzeSamples}
              style={{
                padding: '14px 32px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
              }}
            >
              Analyze My Samples →
            </button>
          </div>
        </div>
      </SectionLayout>
    );
  }

  // Input Screen (12 Questions)
  if (flowState === 'input') {
    return (
      <SectionLayout
        title="Part 4: Your Voice"
        subtitle="Answer 12 Questions About Your Style"
        logoUrl={logoUrl}
        progress={progress}
        showBackButton={showBackButton}
        onBack={onBack}
      >
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          
          {samplesProvided && (
            <div style={{
              background: '#e7f5ff',
              border: '2px solid #4dabf7',
              borderRadius: '8px',
              padding: '16px',
              marginBottom: '24px'
            }}>
              <p style={{ margin: 0, color: '#1971c2', fontSize: '14px' }}>
                ✅ <strong>Samples analyzed!</strong> We've pre-filled answers based on your writing. Feel free to adjust them.
              </p>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            {ALL_QUESTIONS.map((q, index) => (
              <div key={q.key}>
                <div style={{ marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <span style={{
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      padding: '4px 12px',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: 600
                    }}>
                      Question {q.number} of {ALL_QUESTIONS.length}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#1a1a2e', marginBottom: '6px' }}>
                    {q.question}
                  </h3>
                  {q.description && (
                    <p style={{ fontSize: '14px', color: '#6b6b7e', margin: '0 0 8px 0' }}>
                      {q.description}
                    </p>
                  )}
                  {q.example && (
                    <div style={{
                      background: '#f8f9fd',
                      padding: '12px',
                      borderRadius: '6px',
                      borderLeft: '3px solid #667eea'
                    }}>
                      <p style={{ fontSize: '13px', color: '#667eea', margin: '0 0 4px 0', fontWeight: 600 }}>
                        Example:
                      </p>
                      <p style={{ fontSize: '14px', color: '#2d2d44', margin: 0 }}>
                        {q.example}
                      </p>
                    </div>
                  )}
                </div>
                <textarea
                  value={answers[q.key] || ''}
                  onChange={(e) => handleAnswerChange(q.key, e.target.value)}
                  placeholder={q.placeholder}
                  rows={4}
                  style={{
                    width: '100%',
                    padding: '12px',
                    fontSize: '15px',
                    borderRadius: '8px',
                    border: '2px solid #e5e7f5',
                    resize: 'vertical'
                  }}
                />
              </div>
            ))}
          </div>

          {/* Submit Button */}
          <div style={{ marginTop: '40px', textAlign: 'center' }}>
            <button
              onClick={handleSubmitAnswers}
              style={{
                padding: '16px 48px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '17px',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
              }}
            >
              Generate My Voice Map →
            </button>
          </div>
        </div>
      </SectionLayout>
    );
  }

  // Viewing Screen (VIEW or EDIT mode)
  if (flowState === 'viewing' && existingVoice) {
    // Log what we're displaying
    console.log('👀 Viewing mode - Data structure:', {
      hasSamples: !!existingVoice.samples,
      hasQuestions: !!existingVoice.questions,
      hasVoiceMap: !!existingVoice.voiceMap,
      isJsonFormat: isJsonFormat
    });
  // Onboarding mode completion screen
  if (mode === 'onboarding') {
    return (
      <SectionLayout title="Part 4: Your Voice" progress={progress} logoUrl={logoUrl}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px', textAlign: 'center' }}>
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>✅</div>
          <h2 style={{ fontSize: '28px', fontWeight: 600, color: '#1a1a2e', marginBottom: '16px' }}>
            Voice Profile Complete!
          </h2>
          <p style={{ fontSize: '16px', color: '#6b6b7e', marginBottom: '32px' }}>
            Your voice profile has been generated and saved. You can continue to the next section or redo this part.
          </p>
          
          {existingVoice && existingVoice.voiceMap && (
            <div style={{
              padding: '24px',
              background: '#f8f9fd',
              border: '2px solid #e5e7f5',
              borderRadius: '12px',
              marginBottom: '32px',
              textAlign: 'left'
            }}>
              <JsonFieldDisplay 
                data={existingVoice.voiceMap}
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
                    sectionId: 'voice',
                    data: existingVoice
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

  // Update mode - existing functionality
  if (mode === 'update') {
    
    return (
      <SectionLayout
        title="Part 4: Your Voice"
        description="Review and update your Voice Map"
        progress={null}
        logoUrl={logoUrl}
      >
        {/* Action Buttons */}
        <div style={{ marginBottom: '20px', display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          {!isEditMode ? (
            <>
              {isJsonFormat && (  /* Only show Edit button for V2 format (VoiceJson) */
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
          /* EDIT MODE: JSON Editor - Only voiceMap */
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
              💡 <strong>Edit your Voice Map below.</strong> All fields auto-size as you type. Changes are saved when you click "Save Changes" above.
            </div>
            <JsonFieldEditor 
              data={editedJson?.voiceMap || editedJson}
              onChange={handleVoiceMapChange}
            />
            <div style={{
              marginTop: '16px',
              padding: '12px',
              background: '#fff9e6',
              borderRadius: '8px',
              fontSize: '13px',
              color: '#856404'
            }}>
              ℹ️ <strong>Note:</strong> You're editing only the Voice Map. Your samples and question answers are preserved and used if you redo the section.
            </div>
          </div>
        ) : (
          /* VIEW MODE: Formatted Display - Only voiceMap */
          <div>
            <div style={{
              padding: '24px',
              background: '#f8f9fd',
              border: '2px solid #e5e7f5',
              borderRadius: '12px'
            }}>
              <JsonFieldDisplay data={existingVoice?.voiceMap || existingVoice} />
            </div>
            <div style={{
              marginTop: '16px',
              padding: '12px',
              background: '#e7f5ff',
              borderRadius: '8px',
              fontSize: '13px',
              color: '#1971c2'
            }}>
              ℹ️ <strong>Note:</strong> This shows your Voice Map. Your original samples and question answers are preserved in the background.
            </div>
          </div>
        )}
      </SectionLayout>
    );
  }

  // Fallback
  return <LoadingScreen message="Loading..." logoUrl={logoUrl} />;
  }
}