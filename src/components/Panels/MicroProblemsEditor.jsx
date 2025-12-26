import React, { useState, useEffect } from 'react';
import AIProcessingScreen from '../OnboardingSections/shared/AIProcessingScreen';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck } from '@fortawesome/free-regular-svg-icons';
import { readUserCookie, writeUserCookie, debugLog } from '../../utils/auth';
import { checkDailyCredits, incrementCredits } from '../../config/creditsConfig';

/**
 * MicroProblemsEditor - View/Edit 25 micro problems for a specific bucket
 * 
 * Props:
 * - bucketNumber: Which bucket (1-6)
 * - bucketName: Name of the bucket
 * - bucketDescription: Description of the bucket
 * - onClose: Callback when closing (no changes or after save)
 */
export default function MicroProblemsEditor({ 
  bucketNumber, 
  bucketName, 
  bucketDescription,
  onClose 
}) {
  const [problems, setProblems] = useState(Array(25).fill(''));
  const [originalProblems, setOriginalProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [contentBoxes, setContentBoxes] = useState([]); // Array of {type, heading, content}
  const [generatingEmail, setGeneratingEmail] = useState(false);
  const [currentProblemIndex, setCurrentProblemIndex] = useState(null);
  const [copiedBox, setCopiedBox] = useState(null); // Which box was copied (index)
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [showUnsavedModal, setShowUnsavedModal] = useState(false); // NEW: Unsaved changes confirmation
  const [remainingCredits, setRemainingCredits] = useState(null); // Track remaining daily credits
  
  // Progress tracking for sequential generation
  const [generationSteps, setGenerationSteps] = useState([]);
  const [currentStep, setCurrentStep] = useState(0);

  /**
   * Load problems for this bucket on mount
   */
  useEffect(() => {
    fetchProblems();
    updateRemainingCredits(); // Check credits on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bucketNumber]);

  /**
   * Update remaining credits display
   */
  const updateRemainingCredits = () => {
    const { remaining } = checkDailyCredits();
    setRemainingCredits(remaining);
  };

  /**
   * Check for changes whenever problems update
   */
  useEffect(() => {
    const changed = JSON.stringify(problems) !== JSON.stringify(originalProblems);
    setHasChanges(changed);
  }, [problems, originalProblems]);


  /**
   * Inject spinner and progress CSS animations
   */
  useEffect(() => {
    if (!document.querySelector('#mp-spinner-styles')) {
      const style = document.createElement('style');
      style.id = 'mp-spinner-styles';
      style.textContent = `
        @keyframes mpSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(1.05); }
        }
        
        @keyframes progressPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
        
        .mp-ai-spinner {
          position: relative;
          width: 64px;
          height: 64px;
          border: 4px solid #e5e7f5;
          border-top-color: #667eea;
          border-radius: 50%;
          animation: mpSpin 1s linear infinite;
        }
        
        .mp-ai-spinner::after {
          content: '';
          position: absolute;
          top: 4px;
          left: 4px;
          width: 48px;
          height: 48px;
          border: 4px solid transparent;
          border-top-color: #764ba2;
          border-radius: 50%;
          animation: mpSpin 0.6s linear infinite reverse;
        }
      `;
      document.head.appendChild(style);
      console.log('✅ MP Spinner CSS injected!');
    }
  }, []);

  

  // Content generation steps configuration
  const GENERATION_STEPS = [
    { 
      id: 1, 
      name: 'Content Strategy', 
      description: 'Generating your content strategy',
      endpoint: '/connect-ai-mp-content-step1',
      icon: '🎯',
      resultKey: 'strategy'
    },
    { 
      id: 2, 
      name: 'Master Brief', 
      description: 'Creating your Master Brief',
      endpoint: '/connect-ai-mp-content-step2',
      icon: '📋',
      resultKey: 'brief'
    },
    { 
      id: 3, 
      name: 'Email Content', 
      description: 'Creating your Email',
      endpoint: '/connect-ai-mp-content-step3',
      icon: '✉️',
      resultKey: 'email'
    },
    { 
      id: 4, 
      name: 'Profile Post', 
      description: 'Creating your Profile Post',
      endpoint: '/connect-ai-mp-content-step4',
      icon: '👤',
      resultKey: 'profilePost'
    },
    { 
      id: 5, 
      name: 'Business Page Post', 
      description: 'Creating your Business Page Post',
      endpoint: '/connect-ai-mp-content-step5',
      icon: '🏢',
      resultKey: 'businessPagePast'
    },
    { 
      id: 6, 
      name: 'Group Post', 
      description: 'Creating your Group Post',
      endpoint: '/connect-ai-mp-content-step6',
      icon: '👥',
      resultKey: 'facebookGroupPost'
    }
  ];

  /**
   * Handle email generation for a specific micro problem
   */
  const handleGenerateEmail = async (index) => {
    const problem = problems[index];
    if (!problem.trim()) {
      alert('Please enter a micro problem first');
      return;
    }

    // Check daily credit limit
    const { canGenerate, remaining } = checkDailyCredits();
    if (!canGenerate) {
      setShowLimitModal(true);
      return;
    }

    debugLog(`=== Generating Content for Problem ${index + 1} ===`);
    debugLog(`Credits remaining: ${remaining}`);
    setGeneratingEmail(true);
    setCurrentProblemIndex(index);
    
    // Initialize progress tracking
    const initialSteps = GENERATION_STEPS.map(step => ({
      ...step,
      status: 'pending', // pending, processing, complete, error
      result: null
    }));
    setGenerationSteps(initialSteps);
    setCurrentStep(0);
    
    // Show results screen with progress
    setShowResults(true);
    setContentBoxes([{ type: 'progress', heading: 'Generating...', content: '' }]);

    try {
      const cookie = readUserCookie();
      const email = cookie?.email;
      const firstName = cookie?.firstName || '';
      
      if (!email) {
        throw new Error('No email found');
      }

      // Prepare payload data (same for all steps)
      const payload = {
        email,
        firstName,
        microProblem: problem,
        bucket: bucketName,
        bucketDescription,
        leadMagnet: '', // Not yet implemented
        offer: '' // Not yet implemented
      };

      const results = {};
      let accumulatedData = { ...payload }; // Start with original payload

      // Execute steps sequentially
      for (let i = 0; i < GENERATION_STEPS.length; i++) {
        const step = GENERATION_STEPS[i];
        
        // Update current step
        setCurrentStep(i);
        setGenerationSteps(prev => prev.map((s, idx) => 
          idx === i ? { ...s, status: 'processing' } : s
        ));

        console.log(`🔷 Starting step ${i + 1}: ${step.name}`);
        console.log(`📦 Payload size: ${JSON.stringify(accumulatedData).length} bytes`);

        try {
          const response = await fetch(
            `https://automation.connectingpieces.com/webhook${step.endpoint}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(accumulatedData)
            }
          );

          console.log(`Step ${i + 1} response status:`, response.status);

          if (!response.ok) {
            throw new Error(`Step ${i + 1} failed: ${response.status}`);
          }

          const responseText = await response.text();
          let stepData;
          
          try {
            stepData = JSON.parse(responseText);
          } catch (parseError) {
            console.error(`Step ${i + 1} JSON parse error:`, parseError);
            throw new Error(`Invalid response from step ${i + 1}`);
          }

          console.log(`✅ Step ${i + 1} complete:`, step.name);
          
          // Store result
          let stepResult = stepData.result || stepData;
          
          // If response is an array, get first element
          if (Array.isArray(stepResult)) {
            stepResult = stepResult[0];
          }
          
          console.log(`Step ${i + 1} result type:`, typeof stepResult);
          console.log(`Step ${i + 1} result keys:`, Object.keys(stepResult || {}));
          
          // If this step returned multiple content types, store them individually
          if (stepResult && typeof stepResult === 'object') {
            // Check if this has content fields (email, profilePost, etc.)
            const contentFields = ['email', 'profilePost', 'businessPagePast', 'facebookGroupPost'];
            const hasContentFields = contentFields.some(field => field in stepResult);
            
            if (hasContentFields) {
              // Store each content type separately
              contentFields.forEach(field => {
                if (stepResult[field]) {
                  results[field] = stepResult[field];
                  console.log(`Stored ${field} content (${stepResult[field].length} chars)`);
                }
              });
            } else {
              // Store under the step's resultKey
              results[step.resultKey] = stepResult;
            }
          } else {
            results[step.resultKey] = stepResult;
          }
          
          // Add this step's result to accumulated data for next step
          accumulatedData[`step${i + 1}_result`] = stepResult;
          console.log(`📊 Added step${i + 1}_result to payload for next step`);

          // Mark step as complete
          setGenerationSteps(prev => prev.map((s, idx) => 
            idx === i ? { ...s, status: 'complete', result: stepData } : s
          ));

        } catch (stepError) {
          console.error(`❌ Error in step ${i + 1}:`, stepError);
          
          // Mark step as error
          setGenerationSteps(prev => prev.map((s, idx) => 
            idx === i ? { ...s, status: 'error' } : s
          ));
          
          throw new Error(`Failed at ${step.name}: ${stepError.message}`);
        }

        // Small delay between steps for visual feedback
        await new Promise(resolve => setTimeout(resolve, 300));
      }

      console.log('🎉 All steps complete!', results);

      // Map of content types to headings
      const contentTypeMap = {
        profilePost: 'Profile Post',
        businessPagePast: 'Post For Your Business Page',
        facebookGroupPost: 'Post for your Group',
        email: 'Email To Your List'
      };

      // Build content boxes from results
      const boxes = [];
      Object.keys(contentTypeMap).forEach(type => {
        if (results[type]) {
          console.log(`Found content for ${type}`);
          
          // Extract the actual text content (handle different response formats)
          let contentText = results[type];
          
          // If it's an array, get first element
          if (Array.isArray(contentText)) {
            contentText = contentText[0];
          }
          
          // If it's still an object, get the property matching the type
          if (typeof contentText === 'object' && contentText !== null) {
            contentText = contentText[type] || JSON.stringify(contentText);
          }
          
          console.log(`Content for ${type} (type: ${typeof contentText}):`, 
            typeof contentText === 'string' ? contentText.substring(0, 100) : contentText);
          
          boxes.push({
            type: type,
            heading: contentTypeMap[type],
            content: contentText
          });
        }
      });

      console.log('Total boxes created:', boxes.length);

      if (boxes.length === 0) {
        console.error('No content boxes created from response');
        throw new Error('No content found in response');
      }

      setContentBoxes(boxes);
      setShowResults(true);
      setCopiedBox(null);
      
      // Increment credit counter
      incrementCredits();
      
      // Update remaining credits display
      updateRemainingCredits();

    } catch (error) {
      console.error('Error generating content:', error);
      console.error('Error details:', error.message);
      console.error('Error stack:', error.stack);
      
      // Close the loading screen
      setShowResults(false);
      setContentBoxes([]);
      setGenerationSteps([]);
      
      alert(`Failed to generate content. ${error.message}`);
    } finally {
      setGeneratingEmail(false);
    }
  };


  /**
   * Copy individual box content to clipboard
   */
  const handleCopyBox = (index) => {
    const boxContent = contentBoxes[index].content;
    navigator.clipboard.writeText(boxContent).then(() => {
      setCopiedBox(index);
      console.log(`Box ${index} copied to clipboard`);
    }).catch(err => {
      console.error('Failed to copy:', err);
    });
  };

  /**
   * Update content of a specific box
   */
  const handleContentChange = (index, newContent) => {
    const updated = [...contentBoxes];
    updated[index].content = newContent;
    setContentBoxes(updated);
  };





  /**
   * Close results screen
   */
  const handleCloseResults = () => {
    // Check if there's generated content that hasn't been copied/used
    if (contentBoxes.length > 0) {
      // Show warning modal
      setShowUnsavedModal(true);
      return;
    }
    
    setShowResults(false);
    setContentBoxes([]);
    setCurrentProblemIndex(null);
    setCopiedBox(null);
  };

  const fetchProblems = async () => {
    debugLog(`=== Fetching Micro Problems for Bucket ${bucketNumber} ===`);
    setLoading(true);

    try {
      const cookie = readUserCookie();
      const email = cookie?.email;
      
      if (!email) {
        throw new Error('No email found in cookie');
      }

      const response = await fetch(
        `https://automation.connectingpieces.com/webhook/connect-ai-micro-problems-data?email=${encodeURIComponent(email)}&bucketNumber=${bucketNumber}`,
        { method: 'GET' }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch problems: ${response.status}`);
      }

      const data = await response.json();
      debugLog('Micro problems data received:', data);

      // Extract problems array
      const loadedProblems = data.problems || Array(25).fill('');
      
      // Ensure we have exactly 25 problems
      while (loadedProblems.length < 25) {
        loadedProblems.push('');
      }
      
      setProblems(loadedProblems.slice(0, 25));
      setOriginalProblems(loadedProblems.slice(0, 25));
    } catch (error) {
      console.error('Error fetching micro problems:', error);
      // Start with empty problems if fetch fails
      const emptyProblems = Array(25).fill('');
      setProblems(emptyProblems);
      setOriginalProblems(emptyProblems);
    } finally {
      setLoading(false);
    }
  };

  const handleProblemChange = (index, value) => {
    const newProblems = [...problems];
    newProblems[index] = value;
    setProblems(newProblems);
  };

  const handleUpdate = async () => {
    debugLog(`=== Updating Micro Problems for Bucket ${bucketNumber} ===`);
    setSaving(true);

    try {
      const cookie = readUserCookie();
      const email = cookie?.email;
      
      if (!email) {
        throw new Error('No email found in cookie');
      }

      const response = await fetch(
        'https://automation.connectingpieces.com/webhook/connect-ai-micro-problems-update',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email,
            bucketNumber,
            problems
          })
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to update problems: ${response.status}`);
      }

      debugLog('Micro problems updated successfully');
      
      // Update original to match current (no more changes)
      setOriginalProblems([...problems]);
      setHasChanges(false);
      
      // Close editor
      if (onClose) {
        onClose();
      }
    } catch (error) {
      console.error('Error updating micro problems:', error);
      alert('Failed to save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscardChanges = () => {
    // Revert to original
    setProblems([...originalProblems]);
    setHasChanges(false);
  };

  const handleClose = () => {
    if (hasChanges) {
      // Show custom modal instead of browser confirm
      setShowUnsavedModal(true);
      return;
    }
    
    if (onClose) {
      onClose();
    }
  };

  /**
   * Confirm leaving without saving
   */
  const handleConfirmLeave = () => {
    setShowUnsavedModal(false);
    
    // If we're on the results screen, close it
    if (showResults) {
      setShowResults(false);
      setContentBoxes([]);
      setCurrentProblemIndex(null);
      setCopiedBox(null);
      return;
    }
    
    // Otherwise, close the entire editor
    if (onClose) {
      onClose();
    }
  };

  /**
   * Cancel leaving (stay on page)
   */
  const handleCancelLeave = () => {
    setShowUnsavedModal(false);
  };


  // Show results screen
  if (showResults) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'white',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header */}
        <div style={{
          padding: '24px 32px',
          borderBottom: '2px solid #e5e7f5',
          background: 'white',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start'
        }}>
          <div style={{ flex: 1 }}>
            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '16px', color: '#6b6b7e', fontWeight: 'normal', marginBottom: '4px' }}>
                Content for:
              </div>
              <h2 style={{ margin: 0, fontSize: '24px', color: '#1a1a2e', fontWeight: 600 }}>
                {problems[currentProblemIndex] || ''}
              </h2>
            </div>
            <div style={{ color: '#6b6b7e', fontSize: '14px', lineHeight: '1.6' }}>
              <div style={{ marginBottom: '4px' }}>
                <strong>Bucket:</strong> {bucketName}
              </div>
              <div>
                <strong>Description:</strong> {bucketDescription}
              </div>
            </div>
          </div>

          {/* Top Action Buttons */}
          <div style={{
            display: 'flex',
            gap: '8px',
            alignItems: 'flex-start',
            marginLeft: '24px'
          }}>
            <button
              onClick={handleCloseResults}
              style={{
                padding: '10px 20px',
                background: 'white',
                border: '2px solid #e5e7f5',
                borderRadius: '20px',
                color: '#6b6b7e',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s',
                whiteSpace: 'nowrap'
              }}
              onMouseOver={(e) => {
                e.target.style.borderColor = '#667eea';
                e.target.style.color = '#667eea';
              }}
              onMouseOut={(e) => {
                e.target.style.borderColor = '#e5e7f5';
                e.target.style.color = '#6b6b7e';
              }}
            >
              Close
            </button>
          </div>
        </div>

        {/* Content Boxes */}
        <div style={{
          flex: 1,
          padding: '32px',
          overflowY: 'auto',
          background: '#f8f9fb'
        }}>
          <div style={{
            maxWidth: '1400px',
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '24px'
          }}>
            {contentBoxes.length > 0 && (contentBoxes[0].type === 'loading' || contentBoxes[0].type === 'progress') ? (
              <div style={{
                background: 'white',
                borderRadius: '12px',
                border: '2px solid #e5e7f5',
                padding: '60px 40px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {/* Animated Spinner */}
                <div style={{
                  position: 'relative',
                  marginBottom: '32px'
                }}>
                  <div className="mp-ai-spinner"></div>
                </div>
                
                {/* Main Message */}
                <h3 style={{
                  fontSize: '22px',
                  fontWeight: 600,
                  color: '#2d2d44',
                  marginBottom: '12px',
                  textAlign: 'center'
                }}>
                  Connect AI is building your content...
                </h3>
                
                {/* Current Step Description */}
                {generationSteps.length > 0 && currentStep < generationSteps.length && (
                  <p style={{
                    fontSize: '16px',
                    color: '#667eea',
                    fontWeight: 500,
                    marginBottom: '32px',
                    textAlign: 'center'
                  }}>
                    Currently: {GENERATION_STEPS[currentStep].description}
                  </p>
                )}
                
                {/* Progress Timeline */}
                {generationSteps.length > 0 && (
                  <div style={{
                    width: '100%',
                    maxWidth: '500px',
                    marginTop: '8px'
                  }}>
                    {generationSteps.map((step, index) => {
                      const isComplete = step.status === 'complete';
                      const isProcessing = step.status === 'processing';
                      const isError = step.status === 'error';
                      const isPending = step.status === 'pending';
                      
                      return (
                        <div 
                          key={index}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            marginBottom: '16px',
                            opacity: isPending ? 0.4 : 1,
                            transition: 'all 0.3s ease'
                          }}
                        >
                          {/* Status Circle */}
                          <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            background: isComplete ? '#667eea' : isError ? '#ef4444' : isProcessing ? '#667eea' : '#e5e7f5',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: '12px',
                            animation: isProcessing ? 'pulse 1.5s ease-in-out infinite' : 'none',
                            fontSize: '16px',
                            flexShrink: 0
                          }}>
                            {isComplete ? '✓' : isError ? '✗' : step.icon}
                          </div>
                          
                          {/* Progress Bar */}
                          <div style={{
                            flex: 1,
                            height: '4px',
                            background: '#e5e7f5',
                            borderRadius: '2px',
                            overflow: 'hidden',
                            marginRight: '12px'
                          }}>
                            <div style={{
                              height: '100%',
                              background: isComplete ? '#667eea' : isProcessing ? '#667eea' : 'transparent',
                              width: isComplete ? '100%' : isProcessing ? '50%' : '0%',
                              transition: 'width 0.3s ease',
                              animation: isProcessing ? 'progressPulse 1.5s ease-in-out infinite' : 'none'
                            }} />
                          </div>
                          
                          {/* Step Name */}
                          <div style={{
                            fontSize: '14px',
                            fontWeight: isProcessing ? 600 : 400,
                            color: isComplete ? '#667eea' : isProcessing ? '#2d2d44' : '#9ca3af',
                            minWidth: '140px',
                            textAlign: 'right'
                          }}>
                            {step.name}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                
                {/* Warning Message */}
                <p style={{
                  fontSize: '14px',
                  color: '#ef4444',
                  fontWeight: 600,
                  marginTop: '32px',
                  textAlign: 'center'
                }}>
                  ⚠️ Please don't close this window
                </p>
              </div>
            ) : contentBoxes.map((box, index) => (
              <div key={index} style={{
                background: 'white',
                borderRadius: '12px',
                border: '2px solid #e5e7f5',
                overflow: 'hidden'
              }}>
                {/* Box Header with Buttons */}
                <div style={{
                  padding: '16px 24px',
                  background: '#f8f9fb',
                  borderBottom: '2px solid #e5e7f5',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <h3 style={{
                    margin: 0,
                    fontSize: '18px',
                    fontWeight: 600,
                    color: '#1a1a2e'
                  }}>
                    {box.heading}
                  </h3>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => handleCopyBox(index)}
                      style={{
                        padding: '8px 16px',
                        background: copiedBox === index ? 'transparent' : '#667eea',
                        border: copiedBox === index ? '2px solid #10b981' : 'none',
                        borderRadius: '20px',
                        color: copiedBox === index ? '#10b981' : 'white',
                        fontSize: '13px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        whiteSpace: 'nowrap'
                      }}
                      onMouseOver={(e) => { 
                        if (copiedBox !== index) e.target.style.background = '#5568d3'; 
                      }}
                      onMouseOut={(e) => { 
                        if (copiedBox !== index) e.target.style.background = '#667eea'; 
                      }}
                    >
                      {copiedBox === index ? (
                        <>
                          <FontAwesomeIcon icon={faCircleCheck} /> Copied
                        </>
                      ) : (
                        'Copy'
                      )}
                    </button>

                    </div>
                </div>

                {/* Editable Content */}
                <div style={{ padding: '24px' }}>
                  <textarea
                    value={box.content}
                    onChange={(e) => handleContentChange(index, e.target.value)}
                    style={{
                      width: '100%',
                      minHeight: '100px',
                      height: 'auto',
                      border: 'none',
                      fontSize: '15px',
                      lineHeight: '1.6',
                      fontFamily: 'inherit',
                      color: '#2d2d44',
                      resize: 'none',
                      overflow: 'hidden',
                      outline: 'none',
                      background: 'transparent',
                      whiteSpace: 'pre-wrap'
                    }}
                    ref={(el) => {
                      if (el) {
                        el.style.height = 'auto';
                        el.style.height = el.scrollHeight + 'px';
                      }
                    }}
                    onInput={(e) => {
                      e.target.style.height = 'auto';
                      e.target.style.height = e.target.scrollHeight + 'px';
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Unsaved Changes Modal - Results Screen */}
        {showUnsavedModal && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10001,
            padding: '20px'
          }}>
            <div style={{
              background: 'white',
              borderRadius: '16px',
              padding: '32px',
              maxWidth: '500px',
              width: '100%',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)'
            }}>
              {/* Warning Icon */}
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px',
                fontSize: '32px'
              }}>
                ⚠️
              </div>

              {/* Title */}
              <h2 style={{
                fontSize: '24px',
                fontWeight: 600,
                color: '#1a1a2e',
                textAlign: 'center',
                marginBottom: '16px'
              }}>
                Unsaved Content
              </h2>

              {/* Message */}
              <div style={{
                fontSize: '16px',
                color: '#4a4a5e',
                lineHeight: '1.6',
                marginBottom: '24px',
                textAlign: 'center'
              }}>
                <p style={{ marginBottom: '16px' }}>
                  By leaving, you will <strong>lose the generated content</strong> displayed below.
                </p>
                <p style={{ 
                  padding: '12px 16px',
                  background: '#fef3c7',
                  borderRadius: '8px',
                  fontSize: '14px',
                  color: '#d97706'
                }}>
                  💡 Copy the content you want to keep before closing!
                </p>
              </div>

              {/* Buttons */}
              <div style={{
                display: 'flex',
                gap: '12px'
              }}>
                {/* Cancel (Stay) Button */}
                <button
                  onClick={handleCancelLeave}
                  style={{
                    flex: 1,
                    padding: '14px 24px',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  Cancel (Stay on Page)
                </button>

                {/* OK to Leave Button */}
                <button
                  onClick={handleConfirmLeave}
                  style={{
                    flex: 1,
                    padding: '14px 24px',
                    background: 'white',
                    color: '#dc2626',
                    border: '2px solid #dc2626',
                    borderRadius: '8px',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = '#fef2f2';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = 'white';
                  }}
                >
                  OK to Leave
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Daily limit modal
  if (showLimitModal) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000
      }}>
        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '32px',
          maxWidth: '480px',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
          textAlign: 'center'
        }}>
          <div style={{
            fontSize: '48px',
            marginBottom: '16px'
          }}>
            ⏰
          </div>
          <h3 style={{
            fontSize: '24px',
            fontWeight: 600,
            color: '#1a1a2e',
            marginBottom: '12px'
          }}>
            Daily Limit Reached
          </h3>
          <p style={{
            fontSize: '16px',
            color: '#6b6b7e',
            lineHeight: '1.6',
            marginBottom: '24px'
          }}>
            You've reached your daily content generation limit. Your limit will reset at midnight (New York time).
          </p>
          <button
            onClick={() => {
              setShowLimitModal(false);
              onClose();
            }}
            style={{
              padding: '12px 32px',
              background: '#667eea',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'background 0.2s'
            }}
            onMouseOver={(e) => e.target.style.background = '#5568d3'}
            onMouseOut={(e) => e.target.style.background = '#667eea'}
          >
            Got it
          </button>
        </div>
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
      }}>
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '40px',
          textAlign: 'center'
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            border: '4px solid #e5e7f5',
            borderTop: '4px solid #667eea',
            borderRadius: '50%',
            margin: '0 auto 16px',
            animation: 'spin 1s linear infinite'
          }} />
          <p style={{ color: '#6b6b7e', fontSize: '16px' }}>Loading micro problems...</p>
          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      </div>
    );
  }

  // Saving state
  if (saving) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
      }}>
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '40px',
          textAlign: 'center'
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            border: '4px solid #e5e7f5',
            borderTop: '4px solid #10b981',
            borderRadius: '50%',
            margin: '0 auto 16px',
            animation: 'spin 1s linear infinite'
          }} />
          <p style={{ color: '#6b6b7e', fontSize: '16px' }}>Saving changes...</p>
        </div>
      </div>
    );
  }

  // Editor view
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px'
    }}>
      <div style={{
        background: 'white',
        borderRadius: '16px',
        maxWidth: '1600px',
        width: '100%',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)'
      }}>
        {/* Header - Fixed */}
        <div style={{ 
          padding: '32px 32px 0 32px',
          flexShrink: 0
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px'
          }}>
            {/* Left side - Bucket Badge */}
            <div style={{
              display: 'inline-block',
              padding: '4px 12px',
              background: 'rgba(102, 126, 234, 0.1)',
              color: '#667eea',
              borderRadius: '12px',
              fontSize: '12px',
              fontWeight: 600
            }}>
              Bucket {bucketNumber}
            </div>

            {/* Right side - Credits Badge */}
            {remainingCredits !== null && (
              <div style={{
                display: 'inline-block',
                padding: '4px 12px',
                background: remainingCredits > 0 
                  ? 'rgba(16, 185, 129, 0.1)' // Green when in credit
                  : 'rgba(239, 68, 68, 0.1)', // Red when out
                color: remainingCredits > 0 
                  ? '#10b981' 
                  : '#ef4444',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: 600
              }}>
                {remainingCredits === 999 
                  ? '✨ Unlimited Generations'
                  : `${remainingCredits} Generation${remainingCredits !== 1 ? 's' : ''} Remaining Today`
                }
              </div>
            )}
          </div>
          
          <h2 style={{
            fontSize: '24px',
            fontWeight: 600,
            color: '#1a1a2e',
            marginBottom: '8px'
          }}>
            {bucketName}
          </h2>
          
          <p style={{
            fontSize: '14px',
            color: '#6b6b7e',
            lineHeight: '1.6',
            margin: '0 0 24px 0'
          }}>
            {bucketDescription}
          </p>

          {/* Column Headers - Part of Fixed Header */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(400px, 1fr) 240px 240px 70px',
            gap: '12px',
            paddingBottom: '12px',
            marginBottom: '0',
            borderBottom: '2px solid #e5e7f5'
          }}>
            <div style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#1a1a2e'
            }}>
              Micro Problems
            </div>
            <div style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#1a1a2e'
            }}>
              Lead Magnet
            </div>
            <div style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#1a1a2e'
            }}>
              Offer
            </div>
            <div style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#1a1a2e',
              textAlign: 'center',
              lineHeight: '1.3',
              marginLeft: '-30px'
            }}>
              Generate<br/>Content
            </div>
          </div>
        </div>

        {/* Scrollable Problems Area */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px 32px'
        }}>
          {/* Problems Rows */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {problems.map((problem, index) => (
              <div 
                key={index}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(400px, 1fr) 240px 240px 70px',
                  gap: '12px',
                  alignItems: 'center'
                }}
              >
                {/* Micro Problem Input */}
                <input
                  type="text"
                  value={problem}
                  onChange={(e) => handleProblemChange(index, e.target.value)}
                  placeholder={`Micro problem ${index + 1}...`}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #e5e7f5',
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontFamily: 'inherit',
                    transition: 'border-color 0.2s',
                    background: 'white'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#667eea'}
                  onBlur={(e) => e.target.style.borderColor = '#e5e7f5'}
                />

                {/* Lead Magnet Dropdown (Empty for now) */}
                <select
                  disabled
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #e5e7f5',
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontFamily: 'inherit',
                    background: '#f8f9fb',
                    color: '#9a9a9a',
                    cursor: 'not-allowed'
                  }}
                >
                  <option value="">Coming soon...</option>
                </select>

                {/* Offer Dropdown (Empty for now) */}
                <select
                  disabled
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #e5e7f5',
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontFamily: 'inherit',
                    background: '#f8f9fb',
                    color: '#9a9a9a',
                    cursor: 'not-allowed'
                  }}
                >
                  <option value="">Coming soon...</option>
                </select>

                {/* Email Icon Button */}
                <button
                  onClick={() => handleGenerateEmail(index)}
                  disabled={!problem.trim() || generatingEmail}
                  style={{
                    width: '40px',
                    height: '40px',
                    background: (!problem.trim() || generatingEmail) 
                      ? '#d0d0e0' 
                      : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: (!problem.trim() || generatingEmail) ? 'not-allowed' : 'pointer',
                    opacity: (!problem.trim() || generatingEmail) ? 0.6 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    margin: '0 auto'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.transform = 'scale(1.1)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                  title="Generate content for this micro problem"
                >
                  <svg 
                    width="24" 
                    height="24" 
                    viewBox="0 0 24 24" 
                    fill="white"
                  >
                    <path d="M12 2L13.5 8.5L20 10L13.5 11.5L12 18L10.5 11.5L4 10L10.5 8.5L12 2Z" />
                    <path d="M19 14L19.75 16.25L22 17L19.75 17.75L19 20L18.25 17.75L16 17L18.25 16.25L19 14Z" />
                    <path d="M5 4L5.75 6.25L8 7L5.75 7.75L5 10L4.25 7.75L2 7L4.25 6.25L5 4Z" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Buttons - Fixed */}
        <div style={{
          padding: '24px 32px 32px 32px',
          borderTop: '1px solid #e5e7f5',
          display: 'flex',
          gap: '12px',
          justifyContent: 'flex-end',
          flexShrink: 0,
          background: 'white'
        }}>
          {hasChanges ? (
            <>
              <button
                onClick={handleDiscardChanges}
                style={{
                  padding: '12px 24px',
                  background: 'white',
                  color: '#dc2626',
                  border: '2px solid #dc2626',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.background = '#fef2f2';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.background = 'white';
                }}
              >
                Discard Changes
              </button>
              
              <button
                onClick={handleUpdate}
                style={{
                  padding: '12px 24px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                Update
              </button>
            </>
          ) : (
            <button
              onClick={handleClose}
              style={{
                padding: '12px 24px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              Close
            </button>
          )}
        </div>

        {/* Unsaved Changes Modal */}
        {showUnsavedModal && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '20px'
          }}>
            <div style={{
              background: 'white',
              borderRadius: '16px',
              padding: '32px',
              maxWidth: '500px',
              width: '100%',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)'
            }}>
              {/* Warning Icon */}
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px',
                fontSize: '32px'
              }}>
                ⚠️
              </div>

              {/* Title */}
              <h2 style={{
                fontSize: '24px',
                fontWeight: 600,
                color: '#1a1a2e',
                textAlign: 'center',
                marginBottom: '16px'
              }}>
                Unsaved Changes
              </h2>

              {/* Message */}
              <div style={{
                fontSize: '16px',
                color: '#4a4a5e',
                lineHeight: '1.6',
                marginBottom: '24px',
                textAlign: 'center'
              }}>
                <p style={{ marginBottom: '16px' }}>
                  {showResults 
                    ? <>By leaving, you will <strong>lose the generated content</strong> displayed below.</>
                    : <>By leaving this page, you will <strong>lose all unsaved changes</strong>.</>
                  }
                </p>
                <p style={{ 
                  padding: '12px 16px',
                  background: '#fef3c7',
                  borderRadius: '8px',
                  fontSize: '14px',
                  color: '#d97706'
                }}>
                  {showResults
                    ? <>💡 Copy the content you want to keep before closing!</>
                    : <>💡 Make sure to save your work before leaving!</>
                  }
                </p>
              </div>

              {/* Buttons */}
              <div style={{
                display: 'flex',
                gap: '12px'
              }}>
                {/* Cancel (Stay) Button */}
                <button
                  onClick={handleCancelLeave}
                  style={{
                    flex: 1,
                    padding: '14px 24px',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  Cancel (Stay on Page)
                </button>

                {/* OK to Leave Button */}
                <button
                  onClick={handleConfirmLeave}
                  style={{
                    flex: 1,
                    padding: '14px 24px',
                    background: 'white',
                    color: '#dc2626',
                    border: '2px solid #dc2626',
                    borderRadius: '8px',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = '#fef2f2';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = 'white';
                  }}
                >
                  OK to Leave
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}