import React, { useState } from 'react';
import { getPrompt, getSectionMetadata, AI_PROVIDER_URLS } from '../../../utils/aiPrompts';

/**
 * AISelectionScreen Component
 * 
 * Reusable screen for choosing AI provider and copying prompt
 * Used across all onboarding sections
 * 
 * Props:
 * - section: 'audience' | 'buyerProfile' | 'superPowers' | 'voice' | 'buckets'
 * - onComplete: Callback when user is ready to paste AI response
 * - onSkip: Callback to skip AI and fill manually
 * - logoUrl: Logo URL for branding
 */
export default function AISelectionScreen({
  section,
  sectionTitle = null,  // e.g., "Part 1: Define Your Ideal Audience"
  topDogName = '', // For buyerProfile prompts with {{TOP_DOG}} variable
  audienceAnswer = '', // For buyerProfile prompts with {{AUDIENCE}} variable
  samples = null, // For voice prompts with {{SAMPLES}} variable
  superPowerData = null, // For voice prompts with {{SUPERPOWER_CONTEXT}} variable
  buyerProfileData = null, // For voice prompts with {{CORE_PAIN}} variable
  voiceData = null, // For voice-related variables
  salesCopy = null, // For buyerProfile prompts with {{SALES_COPY}} variable
  contextAnswers = null, // For buckets prompts with {{END_RESULT}}, {{BIG_PROBLEMS}}, {{SOLUTIONS}}
  allBuckets = null, // For buckets prompts with {{ALL_BUCKETS}}
  skipPasteScreen = false, // NEW: Skip Step 2 paste screen (for holistic refinement)
  step2Instructions = null,  // Custom instructions for Step 2 (context-specific)
  questionContext = null,  // NEW: {question, description, example} to show above paste box
  pasteFields = null,  // NEW: Array of {key, label, placeholder} for multi-field questions
  onComplete,
  onSkip,
  logoUrl
}) {
  const [selectedAI, setSelectedAI] = useState(null);
  const [promptCopied, setPromptCopied] = useState(false);
  const [aiResponse, setAiResponse] = useState(''); // Store user's pasted response (single field)
  const [multiFieldResponses, setMultiFieldResponses] = useState({}); // Store multi-field responses

  const metadata = getSectionMetadata(section);

  /**
   * Handle AI provider selection
   * Immediately copy prompt and open AI window
   */
  const handleAISelect = async (provider) => {
    setSelectedAI(provider);
    
    console.log('=== AI SELECT DEBUG ===');
    console.log('Section:', section);
    console.log('Provider:', provider);
    console.log('skipPasteScreen:', skipPasteScreen);
    console.log('topDogName:', topDogName);
    console.log('audienceAnswer:', audienceAnswer);
    console.log('audienceAnswer length:', audienceAnswer?.length);
    console.log('samples:', samples ? 'provided' : 'not provided');
    console.log('superPowerData:', superPowerData ? 'provided' : 'not provided');
    console.log('buyerProfileData:', buyerProfileData ? 'provided' : 'not provided');
    console.log('voiceData:', voiceData ? 'provided' : 'not provided');
    console.log('salesCopy:', salesCopy ? 'provided' : 'not provided');
    console.log('contextAnswers:', contextAnswers ? 'provided' : 'not provided');
    console.log('allBuckets:', allBuckets ? `${allBuckets.length} buckets` : 'not provided');
    
    const prompt = getPrompt(section, provider, { 
      topDogName, 
      audienceAnswer,
      samples,
      superPowerData,
      buyerProfileData,
      voiceData,
      salesCopy,
      contextAnswers,
      allBuckets
    });
    
    console.log('Generated prompt:', prompt.substring(0, 200) + '...');
    console.log('Prompt includes {{AUDIENCE}}?', prompt.includes('{{AUDIENCE}}'));
    console.log('Prompt includes {{TOP_DOG}}?', prompt.includes('{{TOP_DOG}}'));
    console.log('Prompt includes {{SAMPLES}}?', prompt.includes('{{SAMPLES}}'));
    console.log('Prompt includes {{SALES_COPY}}?', prompt.includes('{{SALES_COPY}}'));
    console.log('Prompt includes {{ALL_BUCKETS}}?', prompt.includes('{{ALL_BUCKETS}}'));
    console.log('Prompt includes {{END_RESULT}}?', prompt.includes('{{END_RESULT}}'));
    console.log('======================');
    
    try {
      // Copy to clipboard silently
      await navigator.clipboard.writeText(prompt);
      setPromptCopied(true);

      // Open AI provider in new window (silent - no alert if blocked)
      const url = AI_PROVIDER_URLS[provider];
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
        // Don't care if it's blocked - user can navigate manually
      }
      
      // If skipPasteScreen is true, call onComplete immediately
      // User will manually copy/paste in their own flow
      if (skipPasteScreen) {
        console.log('✅ skipPasteScreen=true, calling onComplete immediately');
        onComplete(); // No data needed - they'll manually copy/paste
      }

    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      // Still continue - user can copy manually if needed
      setPromptCopied(true); // Show next step anyway
      
      // Still skip to onComplete if skipPasteScreen
      if (skipPasteScreen) {
        onComplete();
      }
    }
  };

  /**
   * Handle back button - return to Step 1
   */
  const handleBackToStep1 = () => {
    setPromptCopied(false);
    setSelectedAI(null);
    setAiResponse('');
    setMultiFieldResponses({});
  };

  /**
   * Handle continue button - pass AI response to parent
   */
  const handleContinue = () => {
    // Multi-field validation
    if (pasteFields) {
      const allFieldsFilled = pasteFields.every(field => 
        multiFieldResponses[field.key] && multiFieldResponses[field.key].trim()
      );
      
      if (!allFieldsFilled) {
        alert('Please fill in all fields before continuing.');
        return;
      }
      
      // Pass multi-field object to parent
      onComplete(multiFieldResponses);
    } else {
      // Single field validation
      if (!aiResponse.trim()) {
        alert('Please paste your AI response first.');
        return;
      }
      
      // Pass single response to parent
      onComplete(aiResponse);
    }
  };

  return (
    <div className="App">
      {logoUrl && (
        <img 
          src={logoUrl}
          alt="Connect AI Logo" 
          className="logo"
        />
      )}
      
      <div className="container ai-selection-container">
        {/* Header */}
        <div className="ai-header">
          <h1>{sectionTitle ? `🎯 ${sectionTitle}` : '🤖 Start with AI'}</h1>
          <p className="ai-subtitle">Let's use your AI assistant to speed things up!</p>
        </div>

        {/* Step 1: Choose AI (shows until user clicks) */}
        {!promptCopied && (
          <div className="ai-step">
            <div className="step-number">Step 1 of 2</div>
            <h3>Choose Your AI Assistant</h3>
            <p className="step-description">
              We'll copy a smart prompt and open your AI in a new window.
            </p>

            {/* Instructions - Show BEFORE they click */}
            <div className="next-steps-card">
              <h4>Here's what will happen:</h4>
              <div className="steps-list">
                <div className="step-item">
                  <div className="step-bullet">1</div>
                  <div className="step-text">
                    <strong>Click your AI below</strong> - we'll copy the prompt and open a new window
                  </div>
                </div>
                <div className="step-item">
                  <div className="step-bullet">2</div>
                  <div className="step-text">
                    <strong>Paste</strong> the prompt (Ctrl+V or Cmd+V) and press Enter
                  </div>
                </div>
                <div className="step-item">
                  <div className="step-bullet">3</div>
                  <div className="step-text">
                    <strong>Review</strong> the AI's response and make any tweaks
                  </div>
                </div>
                <div className="step-item">
                  <div className="step-bullet">4</div>
                  <div className="step-text">
                    <strong>Copy</strong> the response and come back here
                  </div>
                </div>
              </div>
            </div>

            {/* Tip Box */}
            <div className="reminder-box">
              <p>💡 <strong>Tip:</strong> The prompt uses "what you know about me" - your AI already has context from past conversations!</p>
            </div>

            <div className="ai-buttons-grid">
              <button
                className="ai-button"
                onClick={() => handleAISelect('chatgpt')}
              >
                <img 
                  src="https://statics.myclickfunnels.com/workspace/erlRqn/image/19692037/file/64a860c0f47164e16c79c15111838613.png" 
                  alt="ChatGPT" 
                  className="ai-icon-img"
                />
                <div className="ai-name">ChatGPT</div>
                <div className="ai-subtext">OpenAI</div>
              </button>

              <button
                className="ai-button"
                onClick={() => handleAISelect('claude')}
              >
                <img 
                  src="https://statics.myclickfunnels.com/workspace/erlRqn/image/19692035/file/cddcafb9b756666327922d7ce273d756.png" 
                  alt="Claude" 
                  className="ai-icon-img"
                />
                <div className="ai-name">Claude</div>
                <div className="ai-subtext">Anthropic</div>
              </button>

              <button
                className="ai-button"
                onClick={() => handleAISelect('gemini')}
              >
                <img 
                  src="https://statics.myclickfunnels.com/workspace/erlRqn/image/19692036/file/82c86f59d5755c35f0898688b1283bb1.png" 
                  alt="Gemini" 
                  className="ai-icon-img"
                />
                <div className="ai-name">Gemini</div>
                <div className="ai-subtext">Google</div>
              </button>

              <button
                className="ai-button"
                onClick={() => handleAISelect('other')}
              >
                <div className="ai-icon">🔮</div>
                <div className="ai-name">Other AI</div>
                <div className="ai-subtext">Any AI tool</div>
              </button>
            </div>

            <button
              onClick={onSkip}
              className="skip-button"
            >
              Skip AI - I'll Fill This Out Manually
            </button>
          </div>
        )}

        {/* Step 2: Paste Response (shows after AI selected, unless skipPasteScreen) */}
        {promptCopied && !skipPasteScreen && (
          <div className="ai-step">
            <div className="step-number">Step 2 of 2</div>
            <h3>Paste Your AI's Response</h3>
            <p className="step-description">
              ✅ Prompt copied!{' '}
              {selectedAI !== 'other' && `✅ ${selectedAI === 'chatgpt' ? 'ChatGPT' : selectedAI === 'claude' ? 'Claude' : 'Gemini'} opened!`}
            </p>

            {/* Progress Steps with Checkmarks */}
            <div className="progress-steps-card">
              <div className="steps-list">
                <div className="step-item completed">
                  <div className="step-bullet-check">✓</div>
                  <div className="step-text completed-text">
                    <strong>Clicked your AI</strong> - prompt copied & window opened
                  </div>
                </div>
                <div className="step-item completed">
                  <div className="step-bullet-check">✓</div>
                  <div className="step-text completed-text">
                    <strong>Paste & Press Enter</strong> in your AI window
                  </div>
                </div>
                <div className="step-item completed">
                  <div className="step-bullet-check">✓</div>
                  <div className="step-text completed-text">
                    <strong>Review</strong> the response and make tweaks
                  </div>
                </div>
                <div className="step-item completed">
                  <div className="step-bullet-check">✓</div>
                  <div className="step-text completed-text">
                    <strong>Copy</strong> the final response
                  </div>
                </div>
                <div className="step-item active">
                  <div className="step-bullet">5</div>
                  <div className="step-text">
                    <strong>{step2Instructions || "Paste your AI's response below:"}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Question Context - Show what they're answering */}
            {questionContext && (
              <div style={{
                background: '#f0f7ff',
                border: '2px solid #bfdbfe',
                borderRadius: '12px',
                padding: '20px',
                marginBottom: '24px',
                textAlign: 'left'
              }}>
                <div style={{
                  fontSize: '14px',
                  fontWeight: 700,
                  color: '#1e40af',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  marginBottom: '12px'
                }}>
                  📝 You're Answering:
                </div>
                <div style={{
                  fontSize: '16px',
                  fontWeight: 600,
                  color: '#1a1a2e',
                  marginBottom: '16px',
                  lineHeight: '1.5'
                }}>
                  {questionContext.question}
                </div>
                {questionContext.description && (
                  <div style={{
                    fontSize: '14px',
                    color: '#4a4a5e',
                    marginBottom: '12px',
                    lineHeight: '1.6'
                  }}>
                    <strong>What to include:</strong> {questionContext.description}
                  </div>
                )}
                {questionContext.example && (
                  <div style={{
                    fontSize: '13px',
                    color: '#6b6b7e',
                    fontStyle: 'italic',
                    padding: '12px',
                    background: 'white',
                    borderRadius: '6px',
                    marginTop: '12px',
                    lineHeight: '1.5'
                  }}>
                    <strong>Example:</strong> "{questionContext.example}"
                  </div>
                )}
              </div>
            )}

            {/* Paste Input Box(es) */}
            <div className="paste-input-section">
              {pasteFields ? (
                // Multi-field paste boxes (e.g., Q2 SIMILAR/DIFFERENT)
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {pasteFields.map((field) => (
                    <div key={field.key}>
                      <label style={{
                        display: 'block',
                        fontSize: '14px',
                        fontWeight: 700,
                        color: '#667eea',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        marginBottom: '8px'
                      }}>
                        {field.label}
                      </label>
                      <textarea
                        value={multiFieldResponses[field.key] || ''}
                        onChange={(e) => {
                          console.log('=== TEXTAREA CHANGE ===');
                          console.log('Field:', field.key);
                          console.log('New value:', e.target.value);
                          console.log('Value length:', e.target.value.length);
                          
                          setMultiFieldResponses(prev => {
                            const updated = {
                              ...prev,
                              [field.key]: e.target.value
                            };
                            console.log('Updated multiFieldResponses:', updated);
                            return updated;
                          });
                        }}
                        placeholder={field.placeholder}
                        className="ai-response-textarea"
                        rows={8}
                      />
                      <div className="input-helper">
                        {(multiFieldResponses[field.key] || '').length} characters
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                // Single field paste box (default)
                <>
                  <textarea
                    value={aiResponse}
                    onChange={(e) => setAiResponse(e.target.value)}
                    placeholder="Paste your AI's response here..."
                    className="ai-response-textarea"
                    rows={8}
                  />
                  <div className="input-helper">
                    {aiResponse.length} characters
                  </div>
                </>
              )}
            </div>

            {/* Continue Button */}
            <button
              onClick={() => {
                console.log('=== BUTTON CLICKED ===');
                console.log('pasteFields:', pasteFields);
                console.log('multiFieldResponses:', multiFieldResponses);
                handleContinue();
              }}
              className="button-ready"
              disabled={
                pasteFields 
                  ? (() => {
                      const isDisabled = !pasteFields.every(f => {
                        const hasValue = multiFieldResponses[f.key]?.trim();
                        console.log(`Field ${f.key}: hasValue = ${!!hasValue}`);
                        return hasValue;
                      });
                      console.log('Button disabled?', isDisabled);
                      return isDisabled;
                    })()
                  : !aiResponse.trim()
              }
              style={{
                opacity: (pasteFields 
                  ? pasteFields.every(f => multiFieldResponses[f.key]?.trim())
                  : aiResponse.trim()
                ) ? 1 : 0.5
              }}
            >
              ✅ Continue with This Answer
            </button>

            {/* Back Button */}
            <button
              onClick={handleBackToStep1}
              className="back-button"
            >
              ← Back to Choose Different AI
            </button>
          </div>
        )}
      </div>

      <style jsx>{`
        .ai-selection-container {
          max-width: 1600px;
          text-align: center;
        }

        .ai-header {
          margin-bottom: 32px;
        }

        .ai-header h1 {
          font-size: 32px;
          margin-bottom: 8px;
          color: #1a1a2e;
        }

        .ai-subtitle {
          font-size: 18px;
          color: #4a4a5e;
          margin: 0;
        }

        .ai-step {
          background: white;
          border-radius: 16px;
          padding: 32px;
          box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);
        }

        .step-number {
          display: inline-block;
          padding: 6px 16px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 600;
          margin-bottom: 16px;
        }

        .ai-step h3 {
          font-size: 24px;
          color: #1a1a2e;
          margin-bottom: 8px;
        }

        .step-description {
          font-size: 16px;
          color: #6b6b7e;
          margin-bottom: 24px;
          line-height: 1.5;
        }

        .ai-buttons-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          margin-bottom: 24px;
        }

        .ai-button {
          background: white;
          border: 2px solid #e5e7f5;
          border-radius: 12px;
          padding: 24px 16px;
          cursor: pointer;
          transition: all 0.2s;
          text-align: center;
        }

        .ai-button:hover {
          border-color: #667eea;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.2);
        }

        .ai-icon {
          font-size: 36px;
          margin-bottom: 8px;
        }

        .ai-icon-img {
          width: 48px;
          height: 48px;
          margin-bottom: 8px;
          object-fit: contain;
        }

        .ai-name {
          font-size: 16px;
          font-weight: 600;
          color: #2d2d44;
          margin-bottom: 4px;
        }

        .ai-subtext {
          font-size: 13px;
          color: #6b6b7e;
        }

        .next-steps-card,
        .progress-steps-card {
          background: #f8f9fd;
          border: 1px solid #e5e7f5;
          border-radius: 12px;
          padding: 24px;
          margin-bottom: 20px;
          text-align: left;
        }

        .next-steps-card h4,
        .progress-steps-card h4 {
          color: #1a1a2e;
          margin-bottom: 16px;
          font-size: 16px;
        }

        .steps-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .step-item {
          display: flex;
          align-items: flex-start;
          gap: 12px;
        }

        .step-item.completed {
          opacity: 0.6;
        }

        .step-item.active {
          opacity: 1;
        }

        .step-bullet {
          width: 28px;
          height: 28px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          font-size: 14px;
          flex-shrink: 0;
        }

        .step-bullet-check {
          width: 28px;
          height: 28px;
          background: #10b981;
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          font-size: 16px;
          flex-shrink: 0;
        }

        .step-text {
          flex: 1;
          line-height: 1.6;
          color: #2d2d44;
          padding-top: 3px;
        }

        .step-text.completed-text {
          text-decoration: line-through;
          color: #9ca3af;
        }

        .paste-input-section {
          margin-bottom: 20px;
        }

        .ai-response-textarea {
          width: 100%;
          padding: 16px;
          border: 2px solid #e5e7f5;
          border-radius: 12px;
          font-size: 15px;
          font-family: inherit;
          line-height: 1.6;
          resize: vertical;
          transition: border-color 0.2s;
        }

        .ai-response-textarea:focus {
          outline: none;
          border-color: #667eea;
        }

        .ai-response-textarea::placeholder {
          color: #9ca3af;
          font-style: italic;
        }

        .input-helper {
          font-size: 13px;
          color: #6b6b7e;
          margin-top: 6px;
          text-align: right;
        }

        .reminder-box {
          background: #fff4e6;
          border: 2px solid #ffd699;
          border-radius: 12px;
          padding: 16px;
          margin-bottom: 24px;
        }

        .reminder-box p {
          color: #8b5a00;
          margin: 0;
          line-height: 1.6;
          font-size: 14px;
        }

        .button-ready {
          width: 100%;
          padding: 18px 32px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 18px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          margin-bottom: 12px;
        }

        .button-ready:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }

        .button-ready:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .skip-button,
        .back-button {
          width: 100%;
          padding: 14px 24px;
          background: white;
          color: #6b6b7e;
          border: 1px solid #d0d0e0;
          border-radius: 8px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .skip-button:hover,
        .back-button:hover {
          background: #f8f9fd;
          border-color: #667eea;
          color: #667eea;
        }

        @media (max-width: 768px) {
          .ai-buttons-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .ai-step {
            padding: 24px 20px;
          }
        }
      `}</style>
    </div>
  );
}