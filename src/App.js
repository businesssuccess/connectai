import React, { useState, useEffect, useRef } from 'react';
import './App.css';

// ===== Auth helpers =====
const WINDOW_SECONDS = 172800; // 48 hours

function tinyChecksum(ts) {
  // small deterrent to casual tampering, must match generator in CF button
  return ((ts % 97) + 11).toString();
}

function parseAuth(raw) {
  if (!raw) return { ok: false, reason: 'missing_token' };
  const parts = raw.split('.');
  if (parts.length !== 2) return { ok: false, reason: 'bad_format' };
  const ts = Number(parts[0]);
  const sum = parts[1];
  if (!Number.isFinite(ts)) return { ok: false, reason: 'bad_timestamp' };
  if (tinyChecksum(ts) !== sum) return { ok: false, reason: 'bad_checksum' };
  return { ok: true, ts };
}

function withinWindow(ts, windowSecs = WINDOW_SECONDS) {
  const now = Math.floor(Date.now() / 1000);
  return Math.abs(now - ts) <= windowSecs;
}

function App() {
  const [userEmail, setUserEmail] = useState('');
  const [emailConfirmed, setEmailConfirmed] = useState(false);
  const [config, setConfig] = useState(null);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [refinementConversation, setRefinementConversation] = useState([]);
  const [refinedAnswer, setRefinedAnswer] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [allAnswers, setAllAnswers] = useState({});
  const [isComplete, setIsComplete] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const conversationEndRef = useRef(null);

  // Fetch config from n8n on startup
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const response = await fetch('https://automation.connectingpieces.com/webhook/connect-ai-onboarding-config');
        const data = await response.json();
        setConfig(data);
      } catch (error) {
        console.error('Error fetching config:', error);
        alert('Failed to load configuration. Please refresh the page.');
      } finally {
        setIsLoadingConfig(false);
      }
    };

    fetchConfig();
  }, []);

  // Auto-scroll to bottom when conversation updates
  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [refinementConversation]);

  // Check for UTM parameters and authenticate
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const nameParam = urlParams.get('name');
    const emailParam = urlParams.get('email');
    const authParam = urlParams.get('auth');
    
    console.log('UTM Check:', { name: nameParam, email: emailParam, auth: authParam });

    if (nameParam && emailParam && authParam) {
      // New auth: expect auth like "<unixTs>.<checksum>"
      const parsed = parseAuth(authParam);
      if (!parsed.ok) {
        console.log('Authentication failed:', parsed.reason);
        setEmailConfirmed(false);
        return;
      }

      if (withinWindow(parsed.ts)) {
        console.log('Authentication valid within 48h window');
        setUserEmail(emailParam);
        setEmailConfirmed(true);
      } else {
        console.log('Authentication invalid: timestamp out of window');
        setEmailConfirmed(false);
      }
    } else {
      console.log('Missing UTM parameters');
      setEmailConfirmed(false);
    }
  }, []);

  const triggerInitialPrompt = async () => {
    console.log('=== triggerInitialPrompt START ===');
    console.log('currentQuestion:', currentQuestion);
    console.log('allAnswers:', allAnswers);
    
    setIsRefining(true);
    
    const payload = {
      question: getCurrentStep()?.question || currentQuestion.question,
      currentAnswer: "",
      conversationHistory: [],
      previousAnswers: allAnswers,
      isInitialPrompt: true
    };
    
    console.log('Sending payload:', payload);
    console.log('Webhook URL:', currentQuestion.webhookUrl);
    
    try {
      const response = await fetch(currentQuestion.webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      console.log('Response status:', response.status);
      const data = await response.json();
      console.log('Response data:', data);
      
      const aiResponse = data.content[0].text;
      console.log('AI Response:', aiResponse.substring(0, 200) + '...');

      // Add AI response as first message in conversation
      setRefinementConversation([{
        role: "ai",
        content: aiResponse
      }]);
    } catch (error) {
      console.error("Error with initial prompt:", error);
      alert("Oops! Had trouble connecting to AI. Please try again.");
    }
    
    setIsRefining(false);
    console.log('=== triggerInitialPrompt END ===');
  };

  const currentQuestion = config?.questions[currentQuestionIndex];

  // Handle initialPrompt - fire AI automatically when question loads
  useEffect(() => {
    if (!currentQuestion || !emailConfirmed || !config) return;
    
    const shouldTriggerInitial = currentQuestion.initialPrompt && 
                                 refinementConversation.length === 0;
    
    console.log('InitialPrompt Check:', {
      hasInitialPrompt: currentQuestion.initialPrompt,
      conversationLength: refinementConversation.length,
      shouldTrigger: shouldTriggerInitial,
      questionIndex: currentQuestionIndex
    });
    
    if (shouldTriggerInitial) {
      // Small delay to let the UI render
      const timer = setTimeout(() => {
        console.log('Triggering initial prompt...');
        triggerInitialPrompt();
      }, 300);
      
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestionIndex, emailConfirmed, config]);

  // Get current step configuration
  const getCurrentStep = () => {
    if (!currentQuestion || !currentQuestion.steps) return null;
    return currentQuestion.steps[currentStepIndex] || currentQuestion.steps[0];
  };

  // Replace placeholders in text with actual values from previous answers
  const replacePlaceholders = (text) => {
    if (!text) return text;
    
    let result = text;
    
    // Replace {guruName} with Q2's answer
    const guruName = allAnswers[2]?.finalAnswer || 
                     allAnswers[2]?.conversationHistory?.[0]?.content;
    if (guruName) {
      result = result.replace(/\{guruName\}/g, guruName);
    }
    
    // Replace {targetAudience} with Q1's answer
    const targetAudience = allAnswers[1]?.finalAnswer ||
                          allAnswers[1]?.conversationHistory?.[0]?.content;
    if (targetAudience) {
      result = result.replace(/\{targetAudience\}/g, targetAudience);
    }
    
    // Add more placeholder replacements here as needed
    
    return result;
  };

  // Convert URLs in text to clickable links
  const linkifyText = (text) => {
    if (!text) return text;
    
    // Regex to match URLs
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    
    const parts = text.split(urlRegex);
    
    return parts.map((part, index) => {
      if (part.match(urlRegex)) {
        return (
          <a 
            key={index} 
            href={part} 
            target="_blank" 
            rel="noopener noreferrer"
            className="ai-link"
          >
            {part}
          </a>
        );
      }
      return part;
    });
  };

  // Extract final answer from AI response
  const extractFinalAnswer = (aiResponse) => {
    const startMarker = '---FINAL_ANSWER_START---';
    const endMarker = '---FINAL_ANSWER_END---';
    
    const startIndex = aiResponse.indexOf(startMarker);
    const endIndex = aiResponse.indexOf(endMarker);
    
    if (startIndex !== -1 && endIndex !== -1) {
      const extracted = aiResponse.substring(startIndex + startMarker.length, endIndex).trim();
      return extracted;
    }
    
    return null;
  };

  // Call question-specific webhook for AI refinement
  const refineAnswer = async (answer, resetConversation = false) => {
    setIsRefining(true);
    
    // If resetting, start fresh. Otherwise, append to existing conversation
    const baseConversation = resetConversation ? [] : refinementConversation;
    
    // Add user's message to conversation immediately
    const newConversation = [...baseConversation, {
      role: "user",
      content: answer
    }];
    setRefinementConversation(newConversation);
    
    try {
      const response = await fetch(currentQuestion.webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          question: getCurrentStep()?.question || currentQuestion.question,
          currentAnswer: answer,
          conversationHistory: newConversation,
          previousAnswers: allAnswers
        })
      });

      const data = await response.json();
      const aiResponse = data.content[0].text;

      // Try to extract final answer
      const extracted = extractFinalAnswer(aiResponse);
      if (extracted) {
        setRefinedAnswer(extracted);
      }

      // Add AI response to conversation
      setRefinementConversation([...newConversation, {
        role: "ai",
        content: aiResponse
      }]);
      
      // Move to next step if this is a multi-step question and we're not at the final answer yet
      if (!extracted && currentQuestion.steps && currentStepIndex < currentQuestion.steps.length - 1) {
        setCurrentStepIndex(currentStepIndex + 1);
      }
    } catch (error) {
      console.error("Error refining answer:", error);
      alert("Oops! Had trouble connecting to AI. Please try again.");
    }
    
    setIsRefining(false);
  };

  const handleInitialSubmit = () => {
    if (!currentAnswer.trim()) {
      alert("Please provide an answer before continuing.");
      return;
    }
    
    // Add user's answer to history
    const userMessage = {
      role: "user",
      content: currentAnswer
    };
    
    // Check if refinement is required for this question
    const refinementMode = currentQuestion?.refinementMode || 'optional';
    
    // Different generic message based on whether refinement is required
    let genericMessage;
    if (refinementMode === 'required') {
      genericMessage = "Perfect! Thanks for sharing that with me.\n\nNow, click **Enhance with Connect AI** below and I'll guide you through the next step.";
    } else {
      genericMessage = "Perfect! Thanks for sharing that with me.\n\nIf you're happy with this answer, go ahead and click **Submit Answer** to move forward.\n\nOr, if you'd like to dig deeper and refine your response together, click **Enhance with Connect AI** and I'll help you strengthen it even more.";
    }
    
    const genericAIMessage = {
      role: "ai",
      content: genericMessage
    };
    
    setRefinementConversation([userMessage, genericAIMessage]);
    setCurrentAnswer('');
  };

  const handleEnhanceClick = () => {
    // Clear generic message and start real AI refinement
    // Get the user's original answer
    const userAnswer = refinementConversation[0].content;
    
    // Now actually call AI for refinement
    refineAnswer(userAnswer);
  };

  const handleRefinementSubmit = () => {
    if (!currentAnswer.trim()) return;
    
    refineAnswer(currentAnswer);
    setCurrentAnswer('');
  };

  const handleDirectSubmit = () => {
    if (!currentAnswer.trim()) {
      alert("Please provide an answer before continuing.");
      return;
    }
    
    // Save answer and move to next question without AI
    saveAndMoveNext(currentAnswer);
  };

  const handleNextQuestion = () => {
    // Use refined answer if available, otherwise use the original user answer from conversation
    let finalAnswer;
    if (refinedAnswer) {
      finalAnswer = refinedAnswer;
    } else if (refinementConversation.length >= 2) {
      // Get the user's original answer (first message in conversation)
      finalAnswer = refinementConversation[0].content;
    } else {
      finalAnswer = currentAnswer;
    }
    
    saveAndMoveNext(finalAnswer);
  };

  const saveAndMoveNext = (finalAnswer) => {
    // Save the final answer
    setAllAnswers({
      ...allAnswers,
      [currentQuestion.id]: {
        question: getCurrentStep()?.question || currentQuestion.question,
        finalAnswer: finalAnswer,
        conversationHistory: refinementConversation
      }
    });

    // Reset ALL state for next question
    setCurrentAnswer('');
    setRefinementConversation([]);
    setRefinedAnswer('');
    setCurrentStepIndex(0); // Reset to first step

    // Move to next question or complete
    if (currentQuestionIndex < config.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      submitToN8n(finalAnswer);
    }
  };

  const submitToN8n = async (lastAnswer) => {
    setIsSubmitting(true);
    
    const finalData = {
      email: userEmail,
      timestamp: new Date().toISOString(),
      answers: {
        ...allAnswers,
        [currentQuestion.id]: {
          question: getCurrentStep()?.question || currentQuestion.question,
          finalAnswer: lastAnswer,
          conversationHistory: refinementConversation
        }
      }
    };

    try {
      const response = await fetch(config.onboardingWebhook, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(finalData)
      });

      if (response.ok) {
        setIsComplete(true);
      } else {
        alert("Failed to submit. Please try again.");
      }
    } catch (error) {
      console.error("Error submitting to n8n:", error);
      alert("Failed to submit. Please check your connection and try again.");
    }
    
    setIsSubmitting(false);
  };

  // Loading state
  if (isLoadingConfig) {
    return (
      <div className="App">
        <div className="container">
          <h1>Loading...</h1>
        </div>
      </div>
    );
  }

  // Email capture / Login required screen
  if (!emailConfirmed) {
    // Check if we have ANY UTM parameters - if not, show login required
    const urlParams = new URLSearchParams(window.location.search);
    const hasName = urlParams.get('name');
    const hasEmail = urlParams.get('email');
    const hasAuth = urlParams.get('auth');
    const hasAnyUTM = hasName || hasEmail || hasAuth;
    
    // If no UTM parameters at all, show login required screen
    if (!hasAnyUTM) {
      return (
        <div className="App">
          <img 
            src={config?.branding?.logoUrl}
            alt="Logo" 
            className="logo"
          />
          
          <div className="container">
            <h1>Login Required</h1>
            <p>You need to be logged into your members area to access Connect AI.</p>
            <p>Please visit:</p>
            <a 
              href="https://www.connectingpieces.com/connect-ai-login" 
              className="login-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              Click Here To Login
            </a>
          </div>
        </div>
      );
    }
    
    // If we have UTM params but auth failed, show error message
    return (
      <div className="App">
        <img 
          src={config?.branding?.logoUrl}
          alt="Logo" 
          className="logo"
        />
        
        <div className="container">
          <h1>Access Expired</h1>
          <p>Your access link has expired or is invalid. Please log in again to get a fresh link.</p>
          <p>Visit your members area:</p>
          <a 
            href="https://www.connectingpieces.com/connect-ai-login" 
            className="login-link"
            target="_blank"
            rel="noopener noreferrer"
          >
            Click Here To Login
          </a>
        </div>
      </div>
    );
  }

  // Completion screen
  if (isComplete) {
    return (
      <div className="App">
        <img 
          src={config?.branding?.logoUrl}
          alt="Logo" 
          className="logo"
        />
        
        <div className="container">
          <h1>Onboarding Complete</h1>
          <p>{config?.branding?.completionMessage || "Your responses have been saved. Thank you!"}</p>
          <p className="email-display">Saved for: {userEmail}</p>
        </div>
      </div>
    );
  }

  // Main question flow
  const currentStep = getCurrentStep();
  const refinementMode = currentQuestion?.refinementMode || 'optional';
  const showAIButton = refinementMode !== 'disabled';
  
  // Check if we're in the generic message state
  const isGenericMessageState = refinementConversation.length === 2 && 
    refinementConversation[1]?.content?.includes("Perfect! Thanks");
  
  // Check if we're actively refining
  const isActivelyRefining = (!isGenericMessageState && 
    refinementConversation.length > 0 && 
    !refinedAnswer) || 
    (currentQuestion?.initialPrompt && refinementConversation.length === 1);

  // Get question and description with placeholders replaced
  const displayQuestion = replacePlaceholders(currentStep?.question);
  const displayDescription = replacePlaceholders(currentStep?.description);
  const displayPlaceholder = replacePlaceholders(currentStep?.placeholder);

  return (
    <div className="App">
      <img 
        src={config?.branding?.logoUrl}
        alt="Logo" 
        className="logo"
      />
      
      <div className="container">
        <div className="progress">
          Question {currentQuestionIndex + 1} of {config?.questions.length}
        </div>
        
        <h2>{displayQuestion}</h2>
        {displayDescription && (
          <p className="question-description">{displayDescription}</p>
        )}
        
        {/* BOX 1: Conversation History */}
        {refinementConversation.length > 0 && (
          <div className="conversation">
            {refinementConversation.map((msg, idx) => (
              <div key={idx} className={`message ${msg.role}`}>
                <strong>{msg.role === 'ai' ? 'Connect AI:' : 'You:'}</strong>
                <p style={{ whiteSpace: 'pre-line' }}>
                  {msg.role === 'ai' ? linkifyText(msg.content) : msg.content}
                </p>
              </div>
            ))}
            
            {/* Show loading indicator while AI is thinking */}
            {isRefining && (
              <div className="message ai thinking">
                <strong>Connect AI:</strong>
                <p>Connect AI is thinking...</p>
              </div>
            )}
            
            <div ref={conversationEndRef} />
          </div>
        )}

        {/* BOX 2: Refined Answer */}
        {refinedAnswer && (
          <div className="refined-answer-box">
            <h3>Your Refined Answer:</h3>
            <p style={{ whiteSpace: 'pre-line' }}>{refinedAnswer}</p>
          </div>
        )}

        {/* Initial Input Area */}
        {refinementConversation.length === 0 && (
          <div className="input-container">
            <textarea
              value={currentAnswer}
              onChange={(e) => setCurrentAnswer(e.target.value)}
              placeholder={displayPlaceholder}
              rows="3"
              className="answer-input"
            />
            <button 
              onClick={() => {
                if (showAIButton) {
                  // refinementMode is 'optional' or 'required' - show generic message
                  handleInitialSubmit();
                } else {
                  // refinementMode is 'disabled' - skip AI and move to next
                  handleDirectSubmit();
                }
              }}
              disabled={isRefining || !currentAnswer.trim()}
              className="inline-submit-button"
              type="button"
              title="Submit"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M5 12h14M12 5l7 7-7 7" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        )}

        {/* BOX 3: Input Area during active refinement */}
        {isActivelyRefining && (
          <div className="input-container">
            <textarea
              value={currentAnswer}
              onChange={(e) => setCurrentAnswer(e.target.value)}
              placeholder="Type your response here..."
              rows="3"
              className="answer-input"
            />
            <button 
              onClick={handleRefinementSubmit}
              disabled={isRefining || !currentAnswer.trim()}
              className="inline-submit-button"
              type="button"
              title="Submit"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M5 12h14M12 5l7 7-7 7" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        )}

        {/* Action Buttons */}
        {!isRefining && (isGenericMessageState || refinedAnswer) && (
          <div className="button-side-by-side">
            {showAIButton && (
              <button 
                onClick={() => {
                  if (refinedAnswer) {
                    // RESET completely and start fresh refinement cycle
                    const answerToRefine = refinedAnswer;
                    setRefinedAnswer('');
                    setCurrentAnswer('');
                    setCurrentStepIndex(0);
                    refineAnswer(answerToRefine, true);
                  } else if (isGenericMessageState) {
                    // First enhance click - start real AI refinement
                    handleEnhanceClick();
                  }
                }}
                disabled={isRefining}
                className="button-enhance"
              >
                Enhance with Connect AI
              </button>
            )}
            
            {/* Hide Submit button at generic message state if refinement is required */}
            {!(isGenericMessageState && refinementMode === 'required') && (
              <button 
                onClick={handleNextQuestion}
                disabled={isSubmitting}
                className="button-submit-answer"
              >
                {currentQuestionIndex === config.questions.length - 1 
                  ? (isSubmitting ? "Submitting..." : "Submit Answer")
                  : "Submit Answer"
                }
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
