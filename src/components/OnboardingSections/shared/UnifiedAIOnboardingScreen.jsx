import React, { useState, useEffect } from 'react';
import { sessionManager } from '../../../utils/sessionManager';
import { getPrompt, AI_PROVIDER_URLS } from '../../../utils/aiPrompts';

/**
 * UnifiedAIOnboardingScreen Component
 * 
 * Single-screen replacement for PreSectionScreen + AISelectionScreen
 * 
 * Features:
 * - Smart AI provider selection with memory
 * - Window state tracking (don't reopen 5 tabs)
 * - Re-copy prompt button
 * - Manual mode toggle (ClickFunnels "no" link style)
 * - Multi-field paste support (for Buyer Profile)
 * - Session management with 60min timeout
 * 
 * Props:
 * - section: 'audience' | 'buyerProfile' | 'superPowers' | 'voice' | 'buckets'
 * - sectionNumber: 1-5
 * - sectionTitle: "Your Audience"
 * - questionContext: {question, description, guidance}
 * - pasteFields: null or [{key, label, placeholder}] for multi-field
 * - variables: Object with prompt variables (topDogName, audienceAnswer, etc.)
 * - onComplete: (response) => {} - Called with user's paste
 * - onBack: () => {}
 * - logoUrl: string
 * - progress: "1 of 5"
 */
export default function UnifiedAIOnboardingScreen({
  section,
  sectionNumber = 1,
  sectionTitle,
  questionContext,
  pasteFields = null, // For multi-field paste (e.g., similar + different)
  variables = {}, // Prompt variables
  initialValue = '', // NEW: Pre-fill value for Redo functionality
  onComplete,
  onBack,
  logoUrl,
  progress = null
}) {
  // AI Selection State
  const [selectedAI, setSelectedAI] = useState(null);
  const [promptCopied, setPromptCopied] = useState(false);
  const [windowOpened, setWindowOpened] = useState(false);
  
  // Confirmation Modal State
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingAIProvider, setPendingAIProvider] = useState(null);
  
  // Paste State
  const [singleResponse, setSingleResponse] = useState(initialValue);
  const [multiFieldResponses, setMultiFieldResponses] = useState({});
  
  // UI State
  const [manualMode, setManualMode] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [userMessage, setUserMessage] = useState(null);
  
  // Initialize from session on mount
  useEffect(() => {
    const storedAI = sessionManager.getSelectedAI();
    if (storedAI) {
      setSelectedAI(storedAI);
    }
    
    const windowState = sessionManager.getWindowState();
    if (windowState.opened && windowState.lastOpenedSection === section) {
      setWindowOpened(true);
      setPromptCopied(true);
      
      // ALWAYS show message when returning
      const shouldOpen = sessionManager.shouldOpenWindow(windowState.provider, section);
      const message = sessionManager.getWindowMessage(windowState.provider, section, shouldOpen);
      setUserMessage(message);
    }
    
    // Update activity on mount
    sessionManager.updateActivity();
    sessionManager.setCurrentSection(section);
  }, [section]);
  
  /**
   * Handle AI provider selection - Show confirmation modal
   */
  const handleAISelect = (provider) => {
    setPendingAIProvider(provider);
    setShowConfirmModal(true);
  };
  
  /**
   * Handle confirmation - Proceed with AI selection
   */
  const handleConfirmAI = async () => {
    const provider = pendingAIProvider;
    setShowConfirmModal(false);
    
    setSelectedAI(provider);
    sessionManager.setSelectedAI(provider);
    
    // Generate prompt
    const prompt = getPrompt(section, provider, variables);
    
    try {
      // Copy to clipboard
      await navigator.clipboard.writeText(prompt);
      
      // Check if window should be opened
      const shouldOpen = sessionManager.shouldOpenWindow(provider, section);
      
      if (shouldOpen) {
        // Open appropriate window based on provider
        if (provider === 'other') {
          // Try to open blank window, fallback to google.com
          try {
            const newWindow = window.open('about:blank', '_blank', 'noopener,noreferrer');
            if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
              // Popup blocked or blank not supported, use google.com
              window.open('https://www.google.com', '_blank', 'noopener,noreferrer');
            }
          } catch (error) {
            // Fallback to google.com
            window.open('https://www.google.com', '_blank', 'noopener,noreferrer');
          }
        } else {
          // Open specific AI URL
          const url = AI_PROVIDER_URLS[provider];
          if (url) {
            window.open(url, '_blank', 'noopener,noreferrer');
          }
        }
        
        sessionManager.setWindowState(true, provider, section);
        setWindowOpened(true);
      }
      
      // Get appropriate message
      const message = sessionManager.getWindowMessage(provider, section, shouldOpen);
      setUserMessage(message);
      setPromptCopied(true);
      
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      alert('Failed to copy prompt. Please try again.');
    }
  };
  
  /**
   * Handle cancel - Close modal without doing anything
   */
  const handleCancelAI = () => {
    setShowConfirmModal(false);
    setPendingAIProvider(null);
  };
  
  /**
   * Get provider name for display in modal and messages
   */
  const getProviderName = (provider) => {
    const names = {
      'chatgpt': 'ChatGPT',
      'claude': 'Claude',
      'gemini': 'Gemini',
      'other': 'your AI'
    };
    return names[provider] || 'your AI';
  };
  
  /**
   * Re-copy prompt to clipboard
   */
  const handleRecopy = async () => {
    if (!selectedAI) return;
    
    const prompt = getPrompt(section, selectedAI, variables);
    
    try {
      await navigator.clipboard.writeText(prompt);
      showToastMessage('✓ Copied to clipboard!');
    } catch (error) {
      console.error('Failed to copy:', error);
      alert('Failed to copy. Please try again.');
    }
  };
  
  /**
   * Show toast notification
   */
  const showToastMessage = (message) => {
    setToastMessage(message);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
  };
  
  /**
   * Toggle manual mode
   */
  const handleToggleManual = () => {
    setManualMode(!manualMode);
  };
  
  /**
   * Handle continue button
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
      
      onComplete(multiFieldResponses);
    } else {
      // Single field validation
      if (!singleResponse.trim()) {
        alert('Please paste your AI response or fill in manually.');
        return;
      }
      
      onComplete(singleResponse);
    }
  };
  
  /**
   * Handle multi-field change
   */
  const handleMultiFieldChange = (key, value) => {
    setMultiFieldResponses(prev => ({
      ...prev,
      [key]: value
    }));
  };
  
  /**
   * Auto-resize textarea
   */
  const handleTextareaChange = (e) => {
    setSingleResponse(e.target.value);
    
    // Auto-resize
    e.target.style.height = 'auto';
    e.target.style.height = (e.target.scrollHeight) + 'px';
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
      
      <div className="container unified-onboarding-container">
        {/* Top Bar: Progress Badge & Re-copy Button */}
        <div className="top-bar">
          <div className="progress-badge">
            {progress || '\u00A0'}
          </div>
          
          {promptCopied && (
            <button onClick={handleRecopy} className="recopy-button-top">
              📋 Re-copy Prompt
            </button>
          )}
        </div>

        {/* Header */}
        <div className="unified-header">
          <h1>🎯 Part {sectionNumber}: {sectionTitle}</h1>
          {questionContext && (
            <p className="unified-subtitle">{questionContext.description}</p>
          )}
        </div>

        {/* MANUAL MODE */}
        {manualMode ? (
          <div className="manual-mode-section">
            <div className="manual-mode-card">
              <h3>✏️ Manual Mode</h3>
              <p>Fill out this section yourself</p>
            </div>

            {/* Question */}
            {questionContext && (
              <div className="manual-question">
                <label>{questionContext.question}</label>
                {questionContext.guidance && (
                  <p className="guidance">{questionContext.guidance}</p>
                )}
              </div>
            )}

            {/* Single textarea or multi-field */}
            {pasteFields ? (
              <div className="multi-field-manual">
                {pasteFields.map(field => (
                  <div key={field.key} className="manual-field">
                    <label>{field.label}</label>
                    <textarea
                      value={multiFieldResponses[field.key] || ''}
                      onChange={(e) => handleMultiFieldChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      rows={8}
                      className="manual-textarea"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <textarea
                value={singleResponse}
                onChange={handleTextareaChange}
                placeholder={questionContext?.example || "Enter your answer..."}
                rows={10}
                className="manual-textarea"
              />
            )}

            {/* Buttons */}
            <div className="unified-buttons">
              {onBack && (
                <button onClick={onBack} className="button-back">
                  ← Back
                </button>
              )}
              <button 
                onClick={handleContinue} 
                className="button-next"
                disabled={pasteFields 
                  ? !pasteFields.every(f => multiFieldResponses[f.key]?.trim())
                  : !singleResponse.trim()
                }
              >
                Continue →
              </button>
            </div>

            {/* Toggle back to AI */}
            <div className="mode-toggle">
              <button onClick={handleToggleManual} className="toggle-link">
                Changed your mind? Try AI assistance instead
              </button>
            </div>
          </div>
        ) : (
          /* AI MODE */
          <>
            {/* AI Selection */}
            {!promptCopied ? (
              <div className="ai-selection-section">
                {/* Video + Info Card Row */}
                <div className="video-info-row">
                  {/* Video Column (1/3) */}
                  <div className="video-column">
                    <div className="video-wrapper">
                      <iframe
                        src="https://player.vimeo.com/video/987073150?badge=0&autopause=0&player_id=0&app_id=58479"
                        frameBorder="0"
                        allow="autoplay; fullscreen; picture-in-picture; clipboard-write"
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          width: '100%',
                          height: '100%'
                        }}
                        title="How to Use AI"
                      ></iframe>
                    </div>
                  </div>

                  {/* Info Card Column (2/3) */}
                  <div className="info-column">
                    <div className="ai-info-card-compact">
                      <div className="ai-info-icon">🤖</div>
                      <div className="ai-info-content">
                        <h3>Let's use your AI to build this</h3>
                        <p className="process-intro">
                          <strong>Watch the short video first ←</strong> to see exactly how this works!
                        </p>
                        <p className="process-steps">
                          Here's the simple process:
                        </p>
                        <ol className="process-list">
                          <li>Choose your AI below (ChatGPT, Claude, Gemini, or Other)</li>
                          <li>We'll copy a smart prompt to your clipboard and open your AI</li>
                          <li>Simply paste (Ctrl+V or Cmd+V) and press Enter</li>
                          <li>Copy your AI's response and paste it back here</li>
                          <li>Edit if needed, then save!</li>
                        </ol>
                        <p className="ai-info-note">
                          💡 Your AI already knows you from past conversations, so answers will be personalized!
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* AI Selection Buttons Row */}
                <h3>Choose Your AI:</h3>
                <div className="ai-provider-buttons">
                  <button
                    onClick={() => handleAISelect('chatgpt')}
                    className="ai-provider-button"
                  >
                    <img 
                      src="https://statics.myclickfunnels.com/workspace/erlRqn/image/19692037/file/64a860c0f47164e16c79c15111838613.png"
                      alt="ChatGPT"
                      className="ai-provider-icon-img"
                    />
                    <div className="ai-provider-name">ChatGPT</div>
                  </button>
                  
                  <button
                    onClick={() => handleAISelect('claude')}
                    className="ai-provider-button"
                  >
                    <img 
                      src="https://statics.myclickfunnels.com/workspace/erlRqn/image/19692035/file/cddcafb9b756666327922d7ce273d756.png"
                      alt="Claude"
                      className="ai-provider-icon-img"
                    />
                    <div className="ai-provider-name">Claude</div>
                  </button>
                  
                  <button
                    onClick={() => handleAISelect('gemini')}
                    className="ai-provider-button"
                  >
                    <img 
                      src="https://statics.myclickfunnels.com/workspace/erlRqn/image/19692036/file/82c86f59d5755c35f0898688b1283bb1.png"
                      alt="Gemini"
                      className="ai-provider-icon-img"
                    />
                    <div className="ai-provider-name">Gemini</div>
                  </button>
                  
                  <button
                    onClick={() => handleAISelect('other')}
                    className="ai-provider-button"
                  >
                    <img 
                      src="https://statics.myclickfunnels.com/workspace/erlRqn/image/19802331/file/c48822c3a8201db9aadb0db5793109ec.png"
                      alt="Other AI"
                      className="ai-provider-icon-img"
                    />
                    <div className="ai-provider-name">Other</div>
                  </button>
                </div>
              </div>
            ) : (
              /* Prompt Copied - Show Paste Area */
              <div className="paste-section">
                {/* Success Message - Always Show */}
                {userMessage && (
                  <div className="success-message">
                    <div className="success-icon">✅</div>
                    <div className="success-content">
                      <h4>{userMessage.title}</h4>
                      <ol className="success-instructions">
                        {userMessage.instructions.map((instruction, idx) => (
                          <li key={idx}>{instruction}</li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}

                {/* Question Context (if provided) */}
                {questionContext && (
                  <div className="paste-question">
                    <label>{questionContext.question}</label>
                    {questionContext.guidance && (
                      <p className="guidance">{questionContext.guidance}</p>
                    )}
                  </div>
                )}

                {/* Paste Area */}
                <div className="paste-area-section">
                  <label>Paste Your AI's Response:</label>
                  
                  {pasteFields ? (
                    /* Multi-field paste */
                    <div className="multi-field-paste">
                      {pasteFields.map(field => (
                        <div key={field.key} className="paste-field">
                          <label className="field-label">
                            {field.icon && <span className="field-icon">{field.icon}</span>}
                            {field.label}
                          </label>
                          <textarea
                            value={multiFieldResponses[field.key] || ''}
                            onChange={(e) => handleMultiFieldChange(field.key, e.target.value)}
                            placeholder={field.placeholder}
                            rows={8}
                            className="paste-textarea"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    /* Single field paste */
                    <textarea
                      value={singleResponse}
                      onChange={handleTextareaChange}
                      placeholder="Paste your AI's complete response here - you can edit it before saving..."
                      rows={12}
                      className="paste-textarea"
                    />
                  )}
                </div>

                {/* Buttons */}
                <div className="unified-buttons">
                  {onBack && (
                    <button onClick={onBack} className="button-back">
                      ← Back
                    </button>
                  )}
                  <button 
                    onClick={handleContinue} 
                    className="button-next"
                    disabled={pasteFields 
                      ? !pasteFields.every(f => multiFieldResponses[f.key]?.trim())
                      : !singleResponse.trim()
                    }
                  >
                    Continue →
                  </button>
                </div>
              </div>
            )}

            {/* Manual Mode Link */}
            <div className="manual-mode-toggle">
              <button onClick={handleToggleManual} className="manual-link">
                No thanks, I'll fill this out manually
              </button>
            </div>
          </>
        )}
      </div>

      {/* Toast Notification */}
      {showToast && (
        <div className="toast-notification">
          {toastMessage}
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="modal-overlay" onClick={handleCancelAI}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Ready to use {getProviderName(pendingAIProvider)}?</h3>
            </div>
            <div className="modal-body">
              {pendingAIProvider === 'other' ? (
                <>
                  <p>
                    <strong>Here's what will happen:</strong>
                  </p>
                  <ol className="modal-list">
                    <li>A new window will open for you to use your AI of choice</li>
                    <li>A special prompt has been copied to your clipboard</li>
                    <li>Open your preferred AI in that window</li>
                    <li>Simply <strong>paste</strong> (Ctrl+V or Cmd+V) the prompt and press <strong>Enter</strong></li>
                    <li>Copy your AI's full response</li>
                    <li>Come back here and paste it below</li>
                  </ol>
                  <p className="modal-note">
                    💡 The prompt uses context from your past AI conversations for better answers!
                  </p>
                </>
              ) : (
                <>
                  <p>
                    <strong>Here's what will happen:</strong>
                  </p>
                  <ol className="modal-list">
                    <li>We'll open {getProviderName(pendingAIProvider)} in a new window</li>
                    <li>A special prompt has been copied to your clipboard</li>
                    <li>Simply <strong>paste</strong> (Ctrl+V or Cmd+V) the prompt and press <strong>Enter</strong></li>
                    <li>Copy {getProviderName(pendingAIProvider)}'s full response</li>
                    <li>Come back here and paste it below</li>
                  </ol>
                  <p className="modal-note">
                    💡 The prompt uses context from your past conversations for better answers!
                  </p>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button onClick={handleCancelAI} className="modal-button-cancel">
                Cancel
              </button>
              <button onClick={handleConfirmAI} className="modal-button-confirm">
                Let's Go! →
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .unified-onboarding-container {
          max-width: 1600px;
          margin: 0 auto;
          padding: 20px 20px;
        }

        .top-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .progress-badge {
          display: inline-block;
          padding: 8px 16px;
          background: rgba(102, 126, 234, 0.1);
          color: #667eea;
          border-radius: 20px;
          font-size: 14px;
          font-weight: 600;
        }

        .unified-header {
          text-align: center;
          margin-bottom: 20px;
        }

        .unified-header h1 {
          font-size: 32px;
          margin-bottom: 8px;
          color: #1a1a2e;
        }

        .unified-subtitle {
          font-size: 16px;
          color: #4a4a5e;
          margin: 0;
        }

        /* AI Info Card */
        .ai-info-card {
          display: flex;
          gap: 16px;
          align-items: flex-start;
          background: linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%);
          border: 2px solid #e5e7f5;
          border-radius: 12px;
          padding: 16px;
          margin-bottom: 20px;
        }

        .ai-info-icon {
          font-size: 40px;
          flex-shrink: 0;
        }

        .ai-info-content h3 {
          color: #1a1a2e;
          font-size: 18px;
          margin: 0 0 6px 0;
        }

        .ai-info-content p {
          color: #4a4a5e;
          line-height: 1.5;
          margin: 0 0 6px 0;
          font-size: 14px;
        }

        .ai-info-note {
          color: #667eea !important;
          font-weight: 600;
          font-size: 14px;
        }

        /* AI Selection */
        .ai-selection-section {
          margin-bottom: 20px;
        }

        /* Video + Info Card Row */
        .video-info-row {
          display: grid;
          grid-template-columns: 1fr 2fr;
          gap: 20px;
          margin-bottom: 24px;
        }

        .video-column {
          display: flex;
          flex-direction: column;
        }

        .video-wrapper {
          position: relative;
          padding-bottom: 56.25%; /* 16:9 aspect ratio */
          height: 0;
          overflow: hidden;
          border-radius: 12px;
          background: #000;
        }

        .info-column {
          display: flex;
          flex-direction: column;
        }

        /* Compact Info Card for 2/3 layout */
        .ai-info-card-compact {
          display: flex;
          gap: 12px;
          align-items: flex-start;
          background: linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%);
          border: 2px solid #e5e7f5;
          border-radius: 12px;
          padding: 16px;
          height: 100%;
        }

        .ai-info-card-compact .ai-info-icon {
          font-size: 32px;
          flex-shrink: 0;
        }

        .ai-info-card-compact .ai-info-content {
          flex: 1;
        }

        .ai-info-card-compact h3 {
          color: #1a1a2e;
          font-size: 18px;
          margin: 0 0 8px 0;
        }

        .ai-info-card-compact p {
          color: #4a4a5e;
          line-height: 1.5;
          margin: 0 0 8px 0;
          font-size: 14px;
        }

        .process-intro {
          font-weight: 600;
          color: #667eea !important;
        }

        .process-steps {
          font-weight: 600;
          margin-top: 8px !important;
        }

        .process-list {
          margin: 8px 0 8px 20px;
          padding: 0;
          color: #4a4a5e;
          font-size: 13px;
        }

        .process-list li {
          margin-bottom: 4px;
          line-height: 1.4;
        }

        .ai-selection-section h3 {
          color: #2d2d44;
          font-size: 16px;
          margin-bottom: 12px;
          text-align: center;
        }

        .ai-provider-buttons {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          max-width: 640px;
          margin: 0 auto;
        }

        .ai-provider-button {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 24px 16px;
          background: white;
          border: 2px solid #e5e7f5;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .ai-provider-button:hover {
          border-color: #667eea;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.2);
        }

        .ai-provider-icon {
          font-size: 32px;
        }

        .ai-provider-icon-img {
          width: 48px;
          height: 48px;
          object-fit: contain;
        }

        .ai-provider-name {
          font-size: 14px;
          font-weight: 600;
          color: #2d2d44;
        }

        /* Re-copy Button - Top Right */
        .recopy-button-top {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          background: #f8f9fd;
          border: 2px solid #e5e7f5;
          border-radius: 8px;
          color: #667eea;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .recopy-button-top:hover {
          background: white;
          border-color: #667eea;
          transform: translateY(-1px);
        }

        /* Success Message */
        .success-message {
          display: flex;
          gap: 12px;
          align-items: flex-start;
          background: #f0fdf4;
          border: 2px solid #86efac;
          border-radius: 12px;
          padding: 16px;
          margin-bottom: 16px;
        }

        .success-icon {
          font-size: 28px;
          flex-shrink: 0;
        }

        .success-content h4 {
          color: #15803d;
          font-size: 16px;
          margin: 0 0 8px 0;
        }

        .success-instructions {
          color: #166534;
          margin: 0;
          padding-left: 20px;
        }

        .success-instructions li {
          margin-bottom: 4px;
          line-height: 1.4;
        }

        /* Paste Area */
        .paste-area-section {
          margin-bottom: 16px;
        }

        .paste-area-section > label {
          display: block;
          font-size: 15px;
          font-weight: 600;
          color: #2d2d44;
          margin-bottom: 8px;
        }

        .paste-question {
          margin-bottom: 16px;
        }

        .paste-question label {
          display: block;
          font-size: 15px;
          font-weight: 600;
          color: #2d2d44;
          margin-bottom: 6px;
        }

        .guidance {
          font-size: 14px;
          color: #6b6b7e;
          margin: 0;
        }

        .paste-textarea {
          width: 100%;
          padding: 16px;
          border: 2px solid #e5e7f5;
          border-radius: 12px;
          font-size: 15px;
          font-family: inherit;
          line-height: 1.6;
          resize: vertical;
          min-height: 200px;
          transition: border-color 0.2s;
        }

        .paste-textarea:focus {
          outline: none;
          border-color: #667eea;
        }

        /* Multi-field */
        .multi-field-paste {
          display: grid;
          gap: 16px;
        }

        .paste-field {
          display: flex;
          flex-direction: column;
        }

        .field-label {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 700;
          color: #667eea;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 6px;
        }

        .field-icon {
          font-size: 16px;
        }

        /* Manual Mode */
        .manual-mode-section {
          margin-top: 20px;
        }

        .manual-mode-card {
          background: #f8f9fd;
          border: 2px solid #e5e7f5;
          border-radius: 12px;
          padding: 16px;
          margin-bottom: 16px;
          text-align: center;
        }

        .manual-mode-card h3 {
          color: #2d2d44;
          font-size: 18px;
          margin: 0 0 6px 0;
        }

        .manual-mode-card p {
          color: #6b6b7e;
          margin: 0;
          font-size: 14px;
        }

        .manual-question {
          margin-bottom: 12px;
        }

        .manual-question label {
          display: block;
          font-size: 15px;
          font-weight: 600;
          color: #2d2d44;
          margin-bottom: 6px;
        }

        .manual-textarea {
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

        .manual-textarea:focus {
          outline: none;
          border-color: #667eea;
        }

        .multi-field-manual {
          display: grid;
          gap: 16px;
          margin-bottom: 16px;
        }

        .manual-field label {
          display: block;
          font-size: 14px;
          font-weight: 700;
          color: #667eea;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 8px;
        }

        /* Buttons */
        .unified-buttons {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 16px;
        }

        .button-back {
          padding: 14px 28px;
          background: white;
          color: #6b6b7e;
          border: 2px solid #d0d0e0;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .button-back:hover {
          border-color: #667eea;
          color: #667eea;
        }

        .button-next {
          padding: 14px 28px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
        }

        .button-next:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(102, 126, 234, 0.4);
        }

        .button-next:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        /* Manual Mode Toggle */
        .manual-mode-toggle,
        .mode-toggle {
          text-align: center;
          padding: 12px 0;
          border-top: 1px solid #e5e7f5;
        }

        .manual-link,
        .toggle-link {
          background: none;
          border: none;
          color: #6b6b7e;
          font-size: 14px;
          text-decoration: none;
          cursor: pointer;
          padding: 8px;
          transition: color 0.2s;
        }

        .manual-link:hover,
        .toggle-link:hover {
          color: #667eea;
          text-decoration: underline;
        }

        /* Toast */
        .toast-notification {
          position: fixed;
          bottom: 24px;
          right: 24px;
          background: #15803d;
          color: white;
          padding: 16px 24px;
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
          font-weight: 600;
          z-index: 10000;
          animation: slideUp 0.3s ease-out;
        }

        @keyframes slideUp {
          from {
            transform: translateY(100px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        /* Confirmation Modal */
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.6);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 10000;
          padding: 20px;
        }

        .modal-content {
          background: white;
          border-radius: 16px;
          max-width: 500px;
          width: 100%;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
          animation: modalSlideIn 0.3s ease-out;
        }

        @keyframes modalSlideIn {
          from {
            transform: translateY(-50px) scale(0.9);
            opacity: 0;
          }
          to {
            transform: translateY(0) scale(1);
            opacity: 1;
          }
        }

        .modal-header {
          padding: 24px 24px 16px 24px;
          border-bottom: 1px solid #e5e7f5;
        }

        .modal-header h3 {
          margin: 0;
          font-size: 20px;
          color: #1a1a2e;
        }

        .modal-body {
          padding: 20px 24px;
        }

        .modal-body p {
          color: #4a4a5e;
          line-height: 1.6;
          margin: 0 0 12px 0;
        }

        .modal-list {
          margin: 12px 0 12px 20px;
          padding: 0;
          color: #4a4a5e;
        }

        .modal-list li {
          margin-bottom: 8px;
          line-height: 1.5;
        }

        .modal-list strong {
          color: #667eea;
        }

        .modal-note {
          background: #f0f9ff;
          border-left: 3px solid #667eea;
          padding: 12px;
          border-radius: 4px;
          font-size: 14px;
          color: #1e40af !important;
          margin-top: 16px !important;
        }

        .modal-footer {
          padding: 16px 24px;
          border-top: 1px solid #e5e7f5;
          display: flex;
          gap: 12px;
          justify-content: flex-end;
        }

        .modal-button-cancel {
          padding: 12px 24px;
          background: white;
          color: #6b6b7e;
          border: 2px solid #d0d0e0;
          border-radius: 8px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .modal-button-cancel:hover {
          background: #f8f9fd;
          border-color: #667eea;
          color: #667eea;
        }

        .modal-button-confirm {
          padding: 12px 24px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
        }

        .modal-button-confirm:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(102, 126, 234, 0.4);
        }

        /* Responsive */
        @media (max-width: 768px) {
          .unified-onboarding-container {
            padding: 20px 16px;
          }

          .unified-header h1 {
            font-size: 24px;
          }

          /* Stack video and info card on mobile */
          .video-info-row {
            grid-template-columns: 1fr;
            gap: 16px;
          }

          .ai-provider-buttons {
            grid-template-columns: repeat(2, 1fr);
          }

          .ai-info-card {
            flex-direction: column;
            text-align: center;
          }

          .unified-buttons {
            flex-direction: column;
          }

          .button-back,
          .button-next {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}