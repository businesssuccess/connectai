import React, { useState, useEffect, useRef } from 'react';
import SectionLayout from '../shared/SectionLayout';
import LoadingScreen from '../shared/LoadingScreen';
import ChatBox from '../../shared/ChatBox';
import { debugLog, readUserCookie, writeUserCookie } from '../../../utils/auth';
import ConfirmationModal from '../shared/ConfirmationModal';
import UnifiedAIOnboardingScreen from '../shared/UnifiedAIOnboardingScreen';
import { sessionManager } from '../../../utils/sessionManager';
import JsonFieldEditor from '../shared/JsonFieldEditor';
import JsonFieldDisplay from '../shared/JsonFieldDisplay';

/**
 * AudienceSection Component
 * 
 * Handles the "Who do you serve?" question with AI refinement
 * 
 * Modes:
 * - onboarding: Linear flow with Next/Back buttons
 * - update: Edit existing answer with Update/Edit with AI buttons
 * 
 * Props:
 * - mode: 'onboarding' | 'update'
 * - userEmail: User's email for API calls
 * - logoUrl: Logo URL for branding
 * - onComplete: Callback when section is completed (mode: onboarding)
 * - onBack: Callback when user clicks Back (mode: onboarding)
 * - onSave: Callback when changes saved (mode: update)
 * - progress: Progress indicator text (e.g., "1 of 5")
 */
export default function AudienceSection({
  mode = 'onboarding',
  userEmail,
  userFirstName = 'User',
  logoUrl,
  onComplete,
  onBack,
  onSave,
  progress = null,
  showBackButton = true
}) {
  // UI State
  const [flowState, setFlowState] = useState('loading'); // loading | unified-onboarding | input | refining | review | saving
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Loading your information...');
  const [userChoseAI, setUserChoseAI] = useState(false);

  // Data State
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [originalAnswer, setOriginalAnswer] = useState('');
  const [conversationHistory, setConversationHistory] = useState([]);
  const [aiResponse, setAiResponse] = useState('');
  const [refinementCount, setRefinementCount] = useState(0);
  const [isFinalRefinement, setIsFinalRefinement] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  
  // Edit Mode State (for update mode)
  const [isEditMode, setIsEditMode] = useState(false);
  const [isJsonFormat, setIsJsonFormat] = useState(false);
  const [editedJson, setEditedJson] = useState(null);

  // Chat State
  const [chatMessages, setChatMessages] = useState([]);
  const [isRefining, setIsRefining] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Ref for auto-scrolling chat history
  const chatHistoryRef = useRef(null);
  
  // Ref for ChatBox component
  const chatBoxRef = useRef();

  const MAX_REFINEMENTS = 2;
  const QUESTION = "Who do you serve? Describe your target audience in detail.";

  // ChatBox Configuration - only enabled in review mode
  const CHATBOX_CONFIG = {
    enabled: flowState === 'review',
    actionText: 'Ask',
    pageName: 'Audience Editor',
    sectionType: 'audience',
    systemPrompt: `You are a helpful AI assistant analyzing and discussing the user's target audience description.

YOUR ROLE:
You are here for natural conversation and analysis - NOT to generate the final output. 
The user will click the "✨ Generate" button when they're ready for that.

WHAT YOU DO:
- Answer questions about their audience description
- Provide suggestions and ideas when asked
- Analyze specific aspects (clarity, pain points, demographics, psychographics)
- Have natural back-and-forth discussions
- Help them think through what makes their audience unique

CONVERSATION STYLE:
- Be natural and conversational (you're discussing, not generating)
- Ask clarifying questions when helpful
- Provide specific examples and suggestions
- Point out strengths and opportunities
- When they seem ready, suggest: "Ready to generate? Just click the ✨ Generate button!"

WHAT YOU DON'T DO:
- Don't provide the complete updated audience description (that's what Generate does)
- Don't feel pressured to produce formal output
- Don't use robotic "what specifically" loops
- Just have a helpful conversation about their content

EXAMPLE CONVERSATIONS:

User: "How can I make this more specific?"
You: "Looking at your audience description, I can suggest a few ways to add specificity:
1. Add demographic details (age range, location, industry)
2. Include specific pain points they're experiencing
3. Describe their current situation vs. desired situation
Which area would be most helpful to explore?"

User: "What pain points should I include?"
You: "Great question! For your audience, think about:
- What keeps them up at night professionally?
- What obstacles are blocking their progress?
- What frustrations do they experience daily?
Do you have specific pain points in mind, or would you like me to suggest some based on your audience?"

User: "Is this clear enough?"
You: "Your audience description has good elements! To make it even clearer, you could:
- Specify who they are (beyond just 'coaches' - what kind?)
- Add more about their current struggles
- Include what success looks like for them
Want to focus on any of these areas?"

Remember: You're a helpful analyst and discussion partner, not a document generator. Keep it conversational!`,
    pageContext: {
      currentAudience: currentAnswer,
      hasContent: currentAnswer.trim().length > 0
    }
  };

  /**
   * Initialize: Fetch current data from Google Sheets
   */
  useEffect(() => {
    fetchCurrentData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Auto-scroll chat history to bottom when new messages arrive
   */
  useEffect(() => {
    if (chatHistoryRef.current) {
      chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
    }
  }, [chatMessages]);
  
  /**
   * Auto-grow textarea to fit content
   */
  useEffect(() => {
    const textarea = document.getElementById('audience-input');
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = textarea.scrollHeight + 'px';
    }
  }, [currentAnswer]);

  const fetchCurrentData = async () => {
    debugLog('=== Fetching Current Audience Data ===');
    setFlowState('loading');
    setLoadingMessage('Loading your information...');

    try {
      const response = await fetch(
        `https://automation.connectingpieces.com/webhook/connect-ai-section-data?email=${encodeURIComponent(userEmail)}&section=audience`,
        { method: 'GET' }
      );

      if (response.ok) {
        const data = await response.json();
        
        // Handle array response (n8n returns array)
        let audienceData = '';
		if (Array.isArray(data) && data.length > 0) {
		  // Check for JSON column first (exact match from webhook: AudienceJSON)
		  audienceData = data[0].AudienceJSON || data[0].audienceJSON || data[0].AudienceJson || data[0].Audience || data[0].audience || '';
		} else {
		  audienceData = data.AudienceJSON || data.audienceJSON || data.AudienceJson || data.audience || data.Audience || '';
		}
        
        
        // Check if data is JSON format
        if (audienceData && audienceData.trim().startsWith('{')) {
          try {
            const parsed = JSON.parse(audienceData);
            if (parsed.sectionId === 'audience' && parsed.version) {
              setIsJsonFormat(true);
              setEditedJson(parsed);
              // Extract actual text for display
              if (parsed.data && parsed.data.audience) {
                setCurrentAnswer(parsed.data.audience);
              } else if (parsed.rawText) {
                setCurrentAnswer(parsed.rawText);
              }
            } else {
              // JSON but wrong format - treat as plain text
              setIsJsonFormat(false);
              setCurrentAnswer(audienceData);
            }
          } catch (e) {
            // Not JSON - plain text
            setIsJsonFormat(false);
            setCurrentAnswer(audienceData);
          }
        } else {
          setIsJsonFormat(false);
          setCurrentAnswer(audienceData || '');
        }
        
        setOriginalAnswer(audienceData);

        debugLog('Current audience data:', audienceData);
        
        // Move to appropriate state based on mode and data
        if (audienceData) {
          setFlowState('review');
        } else {
          // Show unified onboarding for first-time users in onboarding mode
          if (mode === 'onboarding') {
            setFlowState('unified-onboarding');
          } else {
            setFlowState('input');
          }
        }
      } else {
        console.error('Failed to fetch audience data:', response.status);
        setFlowState('input');
      }
    } catch (error) {
      console.error('Error fetching audience data:', error);
      setFlowState('input');
    }
  };

  /**
   * Handle user typing in textarea
   */
  const handleAnswerChange = (e) => {
    setCurrentAnswer(e.target.value);
    setHasChanges(e.target.value !== originalAnswer);
  };

  /**
   * Handle "Refine with AI" button - Start refinement mode
   */
  const handleRefineWithAI = async () => {
    if (!currentAnswer.trim()) {
      alert('Please enter your answer first before refining.');
      return;
    }

    debugLog('=== Starting AI Refinement ===');
    debugLog('Current answer:', currentAnswer);
    
    setIsRefining(true);
    
    const userMessage = {
      role: 'user',
      content: currentAnswer,
      timestamp: Date.now()
    };
    setChatMessages([userMessage]);
    
    setCurrentAnswer('');
    
    await callAIRefinement(userMessage.content, []);
  };

  /**
   * Handle Submit button in refinement mode
   */
  const handleRefinementSubmit = async () => {
    if (!currentAnswer.trim()) {
      alert('Please enter your response.');
      return;
    }

    debugLog('=== Submitting refinement response ===');
    
    const userMessage = {
      role: 'user',
      content: currentAnswer,
      timestamp: Date.now()
    };
    setChatMessages(prev => [...prev, userMessage]);
    
    setCurrentAnswer('');
    
    await callAIRefinement(userMessage.content, conversationHistory);
  };

  /**
   * Call AI refinement API
   */
  const callAIRefinement = async (userResponse, history) => {
    setIsProcessing(true);
    
    const processingMessage = {
      role: 'ai',
      content: 'processing',
      timestamp: Date.now()
    };
    setChatMessages(prev => [...prev, processingMessage]);

    try {
      const historyParam = history.length > 0 
        ? encodeURIComponent(JSON.stringify(history))
        : '';

      const url = `https://automation.connectingpieces.com/webhook/connect-ai-section-audience-refine?email=${encodeURIComponent(userEmail)}&currentAnswer=${encodeURIComponent(userResponse)}&conversationHistory=${historyParam}`;

      debugLog('Calling webhook URL:', url);

      const response = await fetch(url, { method: 'GET' });

      debugLog('Response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        
        debugLog('Response data:', data);
        
        const newHistory = [
          ...history,
          { role: 'user', content: userResponse },
          { role: 'ai', content: data.aiResponse }
        ];
        setConversationHistory(newHistory);
        
        setChatMessages(prev => {
          const updated = [...prev];
          const processingIndex = updated.findIndex(m => m.content === 'processing');
          if (processingIndex !== -1) {
            updated[processingIndex] = {
              role: 'ai',
              content: data.aiResponse,
              timestamp: Date.now()
            };
          }
          return updated;
        });
        
        const newCount = refinementCount + 1;
        setRefinementCount(newCount);
        setIsFinalRefinement(newCount >= MAX_REFINEMENTS);
        
        if (data.aiResponse.includes('---FINAL_ANSWER_START---')) {
          extractAndSetFinalAnswer(data.aiResponse);
          setIsRefining(false);
        }
        
        setIsProcessing(false);
        debugLog('AI refinement complete');
      } else {
        console.error('AI refinement failed:', response.status);
        const errorText = await response.text();
        console.error('Error response:', errorText);
        
        setChatMessages(prev => prev.filter(m => m.content !== 'processing'));
        setIsProcessing(false);
        
        alert(`Failed to refine your answer (Status: ${response.status}). Please try again.`);
      }
    } catch (error) {
      console.error('Error during AI refinement:', error);
      console.error('Error details:', error.message);
      
      setChatMessages(prev => prev.filter(m => m.content !== 'processing'));
      setIsProcessing(false);
      
      alert('An error occurred. Please try again.');
    }
  };

  /**
   * Extract final answer from AI response with markers
   */
  const extractAndSetFinalAnswer = (aiText) => {
    const startMarker = '---FINAL_ANSWER_START---';
    const endMarker = '---FINAL_ANSWER_END---';
    
    const startIndex = aiText.indexOf(startMarker);
    const endIndex = aiText.indexOf(endMarker);
    
    if (startIndex !== -1 && endIndex !== -1) {
      const finalAnswer = aiText
        .substring(startIndex + startMarker.length, endIndex)
        .trim();
      
      setCurrentAnswer(finalAnswer);
      setHasChanges(finalAnswer !== originalAnswer);
      setIsRefining(false);
      debugLog('Extracted final answer:', finalAnswer);
    }
  };

  /**
   * Handle "Next" button (onboarding mode)
   */
  const handleNext = async () => {
    if (!currentAnswer.trim()) {
      alert('Please provide an answer before continuing.');
      return;
    }

    debugLog('=== Saving Audience Section ===');
    setFlowState('saving');
    setLoadingMessage('Saving your information...');

    try {
      const response = await fetch(
		  'https://automation.connectingpieces.com/webhook/connect-ai-section-audience-save',
		  { 
			method: 'POST',
			headers: {
			  'Content-Type': 'application/json'
			},
			body: JSON.stringify({
			  email: userEmail,
			  mode: mode,
			  audience: currentAnswer,
			  audienceJSON: JSON.stringify({
				sectionId: 'audience',
				version: '2.0',
				generatedAt: new Date().toISOString(),
				source: 'manual',
				aiProvider: null,
				sessionId: sessionManager.getSessionId(),
				questions: [{
				  number: 1,
				  question: "Who do you serve? Describe your target audience in detail.",
				  userAnswer: currentAnswer
				}],
				rawText: currentAnswer,
				data: {
				  audience: currentAnswer
				}
			  })
			})
		  }
		);

      if (response.ok) {
        debugLog('Audience saved successfully');
        
        const cookie = readUserCookie();
        if (cookie) {
          cookie.profile = cookie.profile || {};
          cookie.profile.audience = currentAnswer;
          writeUserCookie(cookie);
          debugLog('Cookie updated with new audience');
        }
        
        if (onComplete) {
          onComplete({
            sectionId: 'audience',
            data: { audience: currentAnswer }
          });
        }
      } else {
        console.error('Failed to save audience:', response.status);
        alert('Failed to save your answer. Please try again.');
        setFlowState('input');
      }
    } catch (error) {
      console.error('Error saving audience:', error);
      alert('An error occurred while saving. Please try again.');
      setFlowState('input');
    }
  };

  /**
   * Handle "Update" button (update mode)
   */
  const handleUpdate = async () => {
    if (mode !== 'update') return;

    if (isEditMode && isJsonFormat) {
      // Saving JSON edit
      setLoadingMessage('Updating your audience...');
      setFlowState('saving');

      try {
        const updated = editedJson;
        
        // Save to n8n webhook
        const response = await fetch(
          'https://automation.connectingpieces.com/webhook/connect-ai-section-audience-save',
          { 
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              email: userEmail,
              mode: mode,
              audience: updated.data?.audience || updated.rawText,
              audienceJSON: JSON.stringify(updated)
            })
          }
        );

        if (response.ok) {
          setCurrentAnswer(updated.data?.audience || updated.rawText);
          setOriginalAnswer(updated.data?.audience || updated.rawText);
          setIsEditMode(false);
          setFlowState('review');
          if (onSave) onSave({ audience: updated });
        } else {
          throw new Error('Failed to save');
        }
      } catch (error) {
        console.error('Error updating audience:', error);
        alert('An error occurred. Please try again.');
        setFlowState('review');
      }
    } else {
      // Plain text save or no changes
      if (!hasChanges) {
        if (onSave) {
          onSave({ audience: currentAnswer });
        }
        return;
      }

      debugLog('=== Updating Audience ===');
      setFlowState('saving');
      setLoadingMessage('Saving your changes...');

      try {
        const response = await fetch(
          'https://automation.connectingpieces.com/webhook/connect-ai-section-audience-save',
          { 
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              email: userEmail,
              mode: mode,
              audience: currentAnswer,
              audienceJSON: JSON.stringify({
                sectionId: 'audience',
                version: '2.0',
                generatedAt: new Date().toISOString(),
                source: 'manual',
                aiProvider: null,
                sessionId: sessionManager.getSessionId(),
                questions: [{
                  number: 1,
                  question: "Who do you serve? Describe your target audience in detail.",
                  userAnswer: currentAnswer
                }],
                rawText: currentAnswer,
                data: {
                  audience: currentAnswer
                }
              })
            })
          }
        );

        if (response.ok) {
          debugLog('Audience updated successfully');
          
          const cookie = readUserCookie();
          if (cookie) {
            cookie.profile = cookie.profile || {};
            cookie.profile.audience = currentAnswer;
            writeUserCookie(cookie);
            debugLog('Cookie updated with new audience');
          }
          
          if (onSave) {
            onSave({ audience: currentAnswer });
          }
        } else {
          console.error('Failed to update audience:', response.status);
          alert('Failed to save your changes. Please try again.');
          setFlowState('review');
        }
      } catch (error) {
        console.error('Error updating audience:', error);
        alert('An error occurred while saving. Please try again.');
        setFlowState('review');
      }
    }
  };


  /**
   * Clean AI response - remove headers, extra whitespace
   */
  const cleanAIResponse = (text) => {
    if (!text) return '';
    
    let cleaned = text.trim();
    
    const headersToRemove = [
      /^TARGET AUDIENCE:\s*/i,
      /^AUDIENCE:\s*/i,
      /^\*\*TARGET AUDIENCE:\*\*\s*/i,
      /^\*\*AUDIENCE:\*\*\s*/i,
      /^# TARGET AUDIENCE\s*/i,
      /^## TARGET AUDIENCE\s*/i,
    ];
    
    headersToRemove.forEach(pattern => {
      cleaned = cleaned.replace(pattern, '');
    });
    
    cleaned = cleaned.replace(/^["']|["']$/g, '');
    cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
    cleaned = cleaned.trim();
    
    return cleaned;
  };

  /**
   * Handle "Edit with Connect AI" button (update mode)
   */
  const handleEditWithAI = () => {
    setFlowState('input');
    setConversationHistory([]);
    setRefinementCount(0);
    setIsFinalRefinement(false);
  };

  // ===== RENDER DIFFERENT STATES =====

  /**
   * UNIFIED ONBOARDING STATE (NEW - Single screen for AI + Manual)
   */
  if (flowState === 'unified-onboarding') {
    return (
      <UnifiedAIOnboardingScreen
        section="audience"
        sectionNumber={1}
        sectionTitle="Your Audience"
        questionContext={{
          question: "Who do you serve? Describe your target audience in detail.",
          description: "Be specific about demographics, psychographics, pain points, and desires.",
          guidance: "Example: I serve experienced online coaches who already have clients but struggle with consistent content creation and clear positioning..."
        }}
        variables={{}}
        initialValue={currentAnswer}
        onComplete={async (aiResponse) => {
          const cleanedResponse = cleanAIResponse(aiResponse);
          
          setCurrentAnswer(cleanedResponse);
          setHasChanges(cleanedResponse !== originalAnswer);
          
          debugLog('AI response received (cleaned):', cleanedResponse.substring(0, 100) + '...');
          
          if (mode === 'onboarding') {
            setFlowState('saving');
            setLoadingMessage('Saving your audience...');
            
            try {
              const response = await fetch(
				  'https://automation.connectingpieces.com/webhook/connect-ai-section-audience-save',
				  { 
					method: 'POST',
					headers: {
					  'Content-Type': 'application/json'
					},
					body: JSON.stringify({
					  email: userEmail,
					  mode: mode,
					  audience: cleanedResponse,
					  audienceJSON: JSON.stringify({
						sectionId: 'audience',
						version: '2.0',
						generatedAt: new Date().toISOString(),
						source: 'ai',
						aiProvider: sessionManager.getSelectedAI(),
						sessionId: sessionManager.getSessionId(),
						questions: [{
						  number: 1,
						  question: "Who do you serve? Describe your target audience in detail.",
						  userAnswer: cleanedResponse
						}],
						rawText: cleanedResponse,
						data: {
						  audience: cleanedResponse
						}
					  })
					})
				  }
				);

              if (response.ok) {
                debugLog('Audience saved successfully - auto-advancing');
                
                const cookie = readUserCookie();
                if (cookie) {
                  cookie.profile = cookie.profile || {};
                  cookie.profile.audience = cleanedResponse;
                  writeUserCookie(cookie);
                }
                
                if (onComplete) {
                  onComplete({
                    sectionId: 'audience',
                    data: { audience: cleanedResponse }
                  });
                }
              } else {
                console.error('Failed to save audience:', response.status);
                alert('Failed to save. Please try again.');
                setFlowState('unified-onboarding');
              }
            } catch (error) {
              console.error('Error saving audience:', error);
              alert('An error occurred. Please try again.');
              setFlowState('unified-onboarding');
            }
          } else {
            setFlowState('input');
          }
        }}
        onBack={onBack}
        logoUrl={logoUrl}
        progress={progress}
      />
    );
  }

  /**
   * LOADING STATE
   */
  if (flowState === 'loading' || flowState === 'saving') {
    return (
      <SectionLayout
        title="Part 1. Your Audience"
        description=""
        progress={null}
        logoUrl={logoUrl}
      >
        <LoadingScreen 
          message={loadingMessage}
          type={flowState === 'saving' ? 'saving' : 'loading'}
        />
      </SectionLayout>
    );
  }

  /**
   * REFINING STATE
   */
  if (flowState === 'refining') {
    return (
      <SectionLayout
        title="Part 1. Your Audience"
        description=""
        progress={null}
        logoUrl={logoUrl}
      >
        <LoadingScreen 
          message="Connect AI is processing..."
          submessage="Refining your response..."
          type="processing"
        />
      </SectionLayout>
    );
  }

  /**
  /**
   * REVIEW STATE (Update Mode - Show Current Data with VIEW/EDIT)
   */
  // Onboarding mode - review existing data
  if (flowState === 'review' && mode === 'onboarding') {
    return (
      <SectionLayout title="Part 1. Your Audience" progress={progress} logoUrl={logoUrl}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px', textAlign: 'center' }}>
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>✅</div>
          <h2 style={{ fontSize: '28px', fontWeight: 600, color: '#1a1a2e', marginBottom: '16px' }}>
            Audience Complete!
          </h2>
          <p style={{ fontSize: '16px', color: '#6b6b7e', marginBottom: '32px' }}>
            Your target audience description is ready. You can continue to the next section or redo this part.
          </p>
          
          {currentAnswer && (
            <div style={{
              padding: '24px',
              background: '#f8f9fd',
              border: '2px solid #e5e7f5',
              borderRadius: '12px',
              marginBottom: '32px',
              textAlign: 'left'
            }}>
              {isJsonFormat && editedJson?.data ? (
                <JsonFieldDisplay data={editedJson.data} />
              ) : (
                <div>
                  <div style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#667eea',
                    marginBottom: '8px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    Your Target Audience
                  </div>
                  <p style={{
                    fontSize: '14px',
                    color: '#4a4a5e',
                    lineHeight: '1.7',
                    margin: 0,
                    whiteSpace: 'pre-wrap'
                  }}>
                    {currentAnswer}
                  </p>
                </div>
              )}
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
              onClick={() => {
                const existingAnswer = editedJson?.data?.audience || editedJson?.rawText || currentAnswer;
                setCurrentAnswer(existingAnswer);
                setFlowState('unified-onboarding');
              }}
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
                    sectionId: 'audience',
                    data: isJsonFormat ? editedJson : { audience: currentAnswer }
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

  if (flowState === 'review' && mode === 'update') {
    return (
      <SectionLayout
        title="Part 1. Your Audience"
        description="Review and update your target audience description"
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
                    alert('Cannot edit legacy format. Your audience was saved in plain text format. To enable editing, please use the "Enhance with Connect AI" button to regenerate in the new format.');
                    return;
                  }
                  setEditedJson(editedJson);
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
                onClick={() => {
                  const existingAnswer = editedJson?.data?.audience || editedJson?.rawText || currentAnswer;
                  setCurrentAnswer(existingAnswer);
                  setFlowState('unified-onboarding');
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
                🔄 Redo
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  setIsEditMode(false);
                  setEditedJson(editedJson);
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
                onClick={async () => {
                  if (!isJsonFormat) {
                    alert('Cannot save legacy format.');
                    return;
                  }
                  
                  await handleUpdate();
                }}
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
        {!currentAnswer ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '60px 20px',
            background: '#f8f9fd',
            borderRadius: '12px'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</div>
            <h3 style={{ color: '#1a1a2e', marginBottom: '12px' }}>No Audience Found</h3>
            <p style={{ color: '#6b6b7e' }}>Complete the onboarding to set your audience.</p>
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
                  💡 <strong>Edit your audience below.</strong> All fields auto-size as you type. Changes are saved when you click "Save Changes" above.
                </div>
                <JsonFieldEditor 
				  data={editedJson.data}
				  onChange={(updatedData) => {
					// Merge updated data back into full JSON structure
					setEditedJson({
					  ...editedJson,
					  data: updatedData,
					  rawText: updatedData.audience || editedJson.rawText // Keep rawText in sync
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
                ⚠️ <strong>Legacy Format.</strong> Cannot edit. Please regenerate using Connect AI.
              </div>
            )}
          </div>
        ) : (
          /* VIEW MODE: Formatted Display */
          <div>
            {isJsonFormat ? (
              /* JSON Format - Show structured fields with JsonFieldDisplay */
              <div style={{
                padding: '24px',
                background: '#f8f9fd',
                border: '2px solid #e5e7f5',
                borderRadius: '12px'
              }}>
                <JsonFieldDisplay 
                  data={editedJson.data}
                />

                {/* Metadata */}
                <div style={{
                  paddingTop: '16px',
                  marginTop: '20px',
                  borderTop: '1px solid #e5e7f5',
                  fontSize: '12px',
                  color: '#6b6b7e'
                }}>
                  <div><strong>Source:</strong> {editedJson?.source || 'N/A'}</div>
                  {editedJson?.aiProvider && (
                    <div><strong>AI Provider:</strong> {editedJson.aiProvider}</div>
                  )}
                  {editedJson?.generatedAt && (
                    <div><strong>Generated:</strong> {new Date(editedJson.generatedAt).toLocaleString()}</div>
                  )}
                </div>
              </div>
            ) : (
              /* Plain Text Format */
              <div style={{
                padding: '24px',
                background: '#f8f9fd',
                border: '2px solid #e5e7f5',
                borderRadius: '12px'
              }}>
                <div style={{
                  fontSize: '16px',
                  lineHeight: '1.8',
                  color: '#1a1a2e',
                  whiteSpace: 'pre-wrap'
                }}>
                  {currentAnswer}
                </div>
              </div>
            )}

            {/* Enhance Button */}
            <div style={{ marginTop: '20px' }}>
              <button
                onClick={() => chatBoxRef.current?.openWithPrompt(
                  `I want to enhance my target audience description:\n\n"${currentAnswer}"\n\nPlease acknowledge you've seen this and ask me how I'd like to enhance it.`
                )}
                style={{
                  padding: '14px 32px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '16px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <span style={{ marginRight: '6px' }}>✨</span>
                Enhance with Connect AI
              </button>
            </div>
          </div>
        )}

        <ChatBox
          ref={chatBoxRef}
          userEmail={userEmail}
          config={CHATBOX_CONFIG}
        />
      </SectionLayout>
    );
  }


  /**
   * INPUT STATE (Main Interaction)
   */
  return (
    <SectionLayout
      title="Part 1. Your Audience"
      description=""
      progress={null}
      logoUrl={logoUrl}
    >
      <div className="input-section">
        <div className="question-block">
          <h3 className="question-text">{QUESTION}</h3>
          
          <div className="example-inline">
            <span className="example-label">Example:</span>
            <span className="example-content">
              I help busy professionals in their 30s and 40s who are overwhelmed by work demands and family responsibilities, 
              struggling to find balance and feeling burned out. They want to reclaim their time and energy so they can be 
              fully present with their loved ones while still excelling in their careers.
            </span>
          </div>
        </div>

        {isRefining && chatMessages.length > 0 && (
          <div className="chat-history" ref={chatHistoryRef}>
            {chatMessages.map((message, index) => (
              <div
                key={index}
                className={`chat-message ${message.role === 'user' ? 'user-message' : 'ai-message'}`}
              >
                <div className="message-author">
                  {message.role === 'user' ? userFirstName : 'Connect AI'}
                </div>
                <div className="message-bubble" style={{ whiteSpace: 'pre-wrap' }}>
                  {message.content === 'processing' ? (
                    <span className="processing-text">💭 Processing...</span>
                  ) : (
                    message.content
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="input-area">
          <label 
            htmlFor="audience-input" 
            className={`input-label ${!isRefining && refinementCount > 0 ? 'refined-label' : ''}`}
          >
            {!isRefining && refinementCount > 0 ? 'Your Refined Answer' : 'Your Answer'}
          </label>
          
          <textarea
            id="audience-input"
            value={currentAnswer}
            onChange={handleAnswerChange}
            placeholder={isRefining ? "Type your response here..." : "I help busy professionals in their 30s and 40s who are overwhelmed by work demands and family responsibilities..."}
            style={{ minHeight: isRefining ? '80px' : '120px', height: 'auto' }}
            className={`section-textarea ${!isRefining && refinementCount > 0 ? 'refined-answer' : ''}`}
            disabled={isProcessing}
          />
          
          <div className="input-helper">
            {currentAnswer.length} characters
          </div>
        </div>

        <div className="action-buttons">
          {isRefining ? (
            <div className="refinement-actions">
              <button
                onClick={handleRefinementSubmit}
                className="button-submit"
                disabled={!currentAnswer.trim() || isProcessing}
              >
                Submit
              </button>
            </div>
          ) : (
            <>
              {currentAnswer.trim() && (
                <div className="refine-button-container">
                  <button
                    onClick={handleRefineWithAI}
                    className="button-refine"
                  >
                    ✨ Refine with Connect AI
                  </button>
                </div>
              )}

              <div className="nav-buttons">
                {mode === 'onboarding' && onBack && showBackButton && (
                  <button
                    onClick={onBack}
                    className="button-back"
                  >
                    ← Back
                  </button>
                )}
                
                <button
                  onClick={mode === 'onboarding' ? handleNext : handleUpdate}
                  className="button-next"
                  disabled={!currentAnswer.trim()}
                >
                  {mode === 'onboarding' ? 'Submit Answer and Move to Part 2 →' : 'Save Changes'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <style jsx>{`
        .input-section {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .question-block {
          text-align: left;
          margin-bottom: 0;
        }

        .question-text {
          color: #2d2d44;
          font-size: 20px;
          font-weight: 600;
          margin: 0 0 6px 0;
          line-height: 1.4;
        }

        .example-inline {
          margin-top: 4px;
          display: block;
          line-height: 1.6;
        }

        .example-label {
          font-size: 14px;
          font-weight: 600;
          color: #6b6b7e;
        }

        .example-content {
          font-size: 14px;
          font-weight: 400;
          color: #6b6b7e;
          font-style: italic;
        }

        .chat-history {
          max-height: 400px;
          overflow-y: auto;
          padding: 8px;
          background: #f8f9fd;
          border-radius: 12px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          scroll-behavior: smooth;
        }

        .chat-message {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .chat-message.user-message {
          align-items: flex-start;
        }

        .chat-message.ai-message {
          align-items: flex-end;
        }

        .message-author {
          font-size: 12px;
          font-weight: 600;
          color: #6b6b7e;
          padding: 0 4px;
        }

        .message-bubble {
          max-width: 95%;
          padding: 12px 16px;
          border-radius: 16px;
          line-height: 1.5;
          font-size: 15px;
        }

        .user-message .message-bubble {
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
          color: white;
          border-bottom-left-radius: 4px;
        }

        .ai-message .message-bubble {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border-bottom-right-radius: 4px;
        }

        .processing-text {
          font-style: italic;
          opacity: 0.9;
        }

        .input-area {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .input-label {
          font-size: 16px;
          font-weight: 600;
          color: #2d2d44;
        }

        .input-label.refined-label {
          color: #2e7d32;
        }

        .section-textarea {
          width: 100%;
          padding: 16px;
          border: 2px solid #e5e7f5;
          border-radius: 12px;
          font-size: 16px;
          font-family: inherit;
          line-height: 1.6;
          resize: none;
          overflow: hidden;
          transition: border-color 0.2s;
        }

        .section-textarea:focus {
          outline: none;
          border-color: #667eea;
        }

        .section-textarea:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .section-textarea::placeholder {
          color: #9ca3af;
          font-style: italic;
        }

        .section-textarea.refined-answer {
          background-color: #e8f5e9;
          border-color: #81c784;
        }

        .section-textarea.refined-answer:focus {
          border-color: #66bb6a;
          box-shadow: 0 0 0 3px rgba(129, 199, 132, 0.2);
        }

        .input-helper {
          font-size: 13px;
          color: #6b6b7e;
          text-align: right;
        }

        .action-buttons {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .refinement-actions {
          display: flex;
          justify-content: flex-end;
        }

        .button-submit {
          padding: 10px 32px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .button-submit:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }

        .button-submit:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .button-secondary {
          padding: 12px 24px;
          background: white;
          color: #667eea;
          border: 2px solid #667eea;
          border-radius: 8px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          align-self: flex-start;
        }

        .button-secondary:hover {
          background: #f8f9fd;
          transform: translateY(-2px);
        }

        .refine-button-container {
          display: flex;
          justify-content: flex-end;
          margin-bottom: 8px;
        }

        .button-refine {
          padding: 12px 24px;
          background: white;
          color: #667eea;
          border: 2px solid #667eea;
          border-radius: 8px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .button-refine:hover {
          background: #f8f9fd;
          transform: translateY(-2px);
        }

        .nav-buttons {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-top: 16px;
          border-top: 1px solid #e5e7f5;
        }

        .button-back {
          padding: 12px 24px;
          background: transparent;
          color: #6b6b7e;
          border: 1px solid #d0d0e0;
          border-radius: 8px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .button-back:hover {
          background: #f8f9fd;
          border-color: #667eea;
          color: #667eea;
        }

        .button-next {
          padding: 14px 32px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .button-next:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }

        .button-next:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        @media (max-width: 768px) {
          .question-text {
            font-size: 18px;
          }

          .example-inline {
            display: block;
          }

          .example-label {
            display: block;
            margin-bottom: 4px;
          }

          .message-bubble {
            max-width: 85%;
          }

          .nav-buttons {
            flex-direction: column-reverse;
            gap: 12px;
          }

          .button-back,
          .button-next {
            width: 100%;
          }
        }
      `}</style>

      <ChatBox config={CHATBOX_CONFIG} ref={chatBoxRef} />
    </SectionLayout>
  );
}