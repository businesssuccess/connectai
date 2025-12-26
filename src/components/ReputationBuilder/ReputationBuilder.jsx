import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck } from '@fortawesome/free-regular-svg-icons';
import { useNavigate } from 'react-router-dom';
import AIProcessingScreen from '../OnboardingSections/shared/AIProcessingScreen';
import { readUserCookie } from '../../utils/auth';

/**
 * ReputationBuilder Component
 * Full-screen route at /group-expert/reputation-builder
 * 
 * FLOW:
 * 1. Form with 3 memo fields (Post or Question required)
 * 2. Submit → POST to connect-ai-reputation-builder-input
 * 3. AI Processing screen
 * 4. Results with 5 response options + coaching notes + copy buttons
 * 5. Close → navigate back to /group-expert
 */
export default function ReputationBuilder({ logoUrl }) {
  const navigate = useNavigate();
  const [flowState, setFlowState] = useState('input'); // input | processing | results
  
  // Form inputs
  const [postOrQuestion, setPostOrQuestion] = useState('');
  const [currentAnswers, setCurrentAnswers] = useState('');
  const [mustInclude, setMustInclude] = useState('');
  
  
  // Track which button was last copied
  const [copiedButton, setCopiedButton] = useState(null); // 'reply1' | 'reply2' | 'reply3' | 'reply4' | 'all' | null
  // Results - structured response
  const [responseData, setResponseData] = useState({
    reply1: '',
    reply2: '',
    reply3: '',
    reply4: '',
    CoachingNotes: '',
    generatedPost: ''
  });

  const handleSubmit = async () => {
    console.log('=== Submitting to Reputation Builder ===');
    setFlowState('processing');

    try {
      const cookie = readUserCookie();
      const email = cookie?.email;

      if (!email) {
        throw new Error('No email found');
      }

      const response = await fetch(
        'https://automation.connectingpieces.com/webhook/connect-ai-reputation-builder-input',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            postOrQuestion,
            currentAnswers: currentAnswers || '',
            mustInclude: mustInclude || ''
          })
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to submit: ${response.status}`);
      }

      const data = await response.json();
      console.log('Response:', data);

      // Handle array response
      let responseObj = data;
      if (Array.isArray(data) && data.length > 0) {
        responseObj = data[0];
      }

      // Extract structured response from webhook
      setResponseData({
        reply1: responseObj.reply1 || '',
        reply2: responseObj.reply2 || '',
        reply3: responseObj.reply3 || '',
        reply4: responseObj.reply4 || '',
        CoachingNotes: responseObj.CoachingNotes || '',
        generatedPost: responseObj.generatedPost || responseObj.output || ''
      });
      
      setFlowState('results');

    } catch (error) {
      console.error('Error submitting:', error);
      alert('Failed to generate post. Please try again.');
      setFlowState('input');
    }
  };

  const handleClose = () => {
    navigate('/group-expert');
  };

  const copyToClipboard = (text, buttonId) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedButton(buttonId);
      console.log(`${buttonId} copied to clipboard`);
    }).catch(err => {
      console.error('Failed to copy:', err);
    });
  };

  const copyAll = () => {
    navigator.clipboard.writeText(responseData.generatedPost).then(() => {
      setCopiedButton('all');
      console.log('All responses copied to clipboard');
    }).catch(err => {
      console.error('Failed to copy:', err);
    });
  };

  // Processing state
  if (flowState === 'processing') {
    return (
      <div className="App">
        {logoUrl && <img src={logoUrl} alt="Logo" className="logo" />}
        <div style={{ padding: '40px' }}>
          <AIProcessingScreen 
            sectionName="responses"
            estimatedTime="1-2 minutes"
          />
        </div>
      </div>
    );
  }

  // Results state - Multiple response options
  if (flowState === 'results') {
    return (
      <div className="App" style={{ 
        minHeight: '100vh',
        padding: '20px',
        boxSizing: 'border-box'
      }}>
        {logoUrl && <img src={logoUrl} alt="Logo" className="logo" style={{ marginBottom: '20px' }} />}
        <div className="container" style={{ 
          maxWidth: '1600px',
          paddingBottom: '40px'
        }}>
          <h1 style={{ marginBottom: '12px' }}>Reputation Builder: Your Response</h1>
          <p className="question-description" style={{ marginBottom: '32px' }}>
            Review your reply options below.
          </p>

          {/* Response Option 1 */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1a1a2e' }}>Response Option 1</h3>
              <button
                onClick={() => copyToClipboard(responseData.reply1, 'reply1')}
                style={{
                  background: copiedButton === 'reply1' ? 'transparent' : '#667eea',
                  border: copiedButton === 'reply1' ? '2px solid #10b981' : 'none',
                  color: copiedButton === 'reply1' ? '#10b981' : 'white',
                  borderRadius: '20px',
                  padding: '6px 16px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: 500,
                  fontFamily: 'inherit',
                  whiteSpace: 'nowrap',
                  transition: 'background 0.2s'
                }}
                onMouseOver={(e) => { if (copiedButton !== 'reply1') e.target.style.background = '#5568d3'; }}
                onMouseOut={(e) => { if (copiedButton !== 'reply1') e.target.style.background = '#667eea'; }}
                title="Copy to clipboard"
              >
                {copiedButton === 'reply1' ? <><FontAwesomeIcon icon={faCircleCheck} /> Copied</> : 'Copy this response to clipboard'}
              </button>
            </div>
            <div style={{ 
              minHeight: '120px',
              
              
              padding: '16px',
              backgroundColor: '#f9fafb',
              borderRadius: '8px',
              border: '1px solid #e5e7eb',
              whiteSpace: 'pre-wrap',
              fontSize: '14px',
              lineHeight: '1.6'
            }}>
              {responseData.reply1}
            </div>
          </div>

          {/* Response Option 2 */}
          {responseData.reply2 && (
            <div style={{ marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1a1a2e' }}>Response Option 2 - Empathy-first narrative</h3>
                <button
                  onClick={() => copyToClipboard(responseData.reply2, 'reply2')}
                  style={{
                  background: copiedButton === 'reply2' ? 'transparent' : '#667eea',
                  border: copiedButton === 'reply2' ? '2px solid #10b981' : 'none',
                  color: copiedButton === 'reply2' ? '#10b981' : 'white',
                    borderRadius: '20px',
                    padding: '6px 16px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: 500,
                    fontFamily: 'inherit',
                    whiteSpace: 'nowrap',
                    transition: 'background 0.2s'
                  }}
                  onMouseOver={(e) => { if (copiedButton !== 'reply2') e.target.style.background = '#5568d3'; }}
                  onMouseOut={(e) => { if (copiedButton !== 'reply2') e.target.style.background = '#667eea'; }}
                  title="Copy to clipboard"
                >
                  {copiedButton === 'reply2' ? <><FontAwesomeIcon icon={faCircleCheck} /> Copied</> : 'Copy this response to clipboard'}
                </button>
              </div>
              <div style={{ 
                minHeight: '120px',
                
                
                padding: '16px',
                backgroundColor: '#f9fafb',
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                whiteSpace: 'pre-wrap',
                fontSize: '14px',
                lineHeight: '1.6'
              }}>
                {responseData.reply2}
              </div>
            </div>
          )}

          {/* Response Option 3 */}
          {responseData.reply3 && (
            <div style={{ marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1a1a2e' }}>Response Option 3 - Diagnostic checklist</h3>
                <button
                  onClick={() => copyToClipboard(responseData.reply3, 'reply3')}
                  style={{
                  background: copiedButton === 'reply3' ? 'transparent' : '#667eea',
                  border: copiedButton === 'reply3' ? '2px solid #10b981' : 'none',
                  color: copiedButton === 'reply3' ? '#10b981' : 'white',
                    borderRadius: '20px',
                    padding: '6px 16px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: 500,
                    fontFamily: 'inherit',
                    whiteSpace: 'nowrap',
                    transition: 'background 0.2s'
                  }}
                  onMouseOver={(e) => { if (copiedButton !== 'reply3') e.target.style.background = '#5568d3'; }}
                  onMouseOut={(e) => { if (copiedButton !== 'reply3') e.target.style.background = '#667eea'; }}
                  title="Copy to clipboard"
                >
                  {copiedButton === 'reply3' ? <><FontAwesomeIcon icon={faCircleCheck} /> Copied</> : 'Copy this response to clipboard'}
                </button>
              </div>
              <div style={{ 
                minHeight: '120px',
                
                
                padding: '16px',
                backgroundColor: '#f9fafb',
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                whiteSpace: 'pre-wrap',
                fontSize: '14px',
                lineHeight: '1.6'
              }}>
                {responseData.reply3}
              </div>
            </div>
          )}

          {/* Response Option 4 */}
          {responseData.reply4 && (
            <div style={{ marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1a1a2e' }}>Response Option 4 - Myth-busting reframe</h3>
                <button
                  onClick={() => copyToClipboard(responseData.reply4, 'reply4')}
                  style={{
                  background: copiedButton === 'reply4' ? 'transparent' : '#667eea',
                  border: copiedButton === 'reply4' ? '2px solid #10b981' : 'none',
                  color: copiedButton === 'reply4' ? '#10b981' : 'white',
                    borderRadius: '20px',
                    padding: '6px 16px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: 500,
                    fontFamily: 'inherit',
                    whiteSpace: 'nowrap',
                    transition: 'background 0.2s'
                  }}
                  onMouseOver={(e) => { if (copiedButton !== 'reply4') e.target.style.background = '#5568d3'; }}
                  onMouseOut={(e) => { if (copiedButton !== 'reply4') e.target.style.background = '#667eea'; }}
                  title="Copy to clipboard"
                >
                  {copiedButton === 'reply4' ? <><FontAwesomeIcon icon={faCircleCheck} /> Copied</> : 'Copy this response to clipboard'}
                </button>
              </div>
              <div style={{ 
                minHeight: '120px',
                
                
                padding: '16px',
                backgroundColor: '#f9fafb',
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                whiteSpace: 'pre-wrap',
                fontSize: '14px',
                lineHeight: '1.6'
              }}>
                {responseData.reply4}
              </div>
            </div>
          )}

          {/* Coaching Notes */}
          {responseData.CoachingNotes && (
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{ margin: 0, marginBottom: '8px', fontSize: '16px', fontWeight: 600, color: '#1a1a2e' }}>Coaching Notes for You (do not post)</h3>
              <div style={{ 
                minHeight: '120px',
                
                
                padding: '16px',
                backgroundColor: '#fffbf0',
                borderRadius: '8px',
                border: '1px solid #ffd700',
                whiteSpace: 'pre-wrap',
                fontSize: '14px',
                lineHeight: '1.6'
              }}>
                {responseData.CoachingNotes}
              </div>
            </div>
          )}

          {/* Copy All Button */}
          <button
            onClick={copyAll}
            className="button-next"
            style={{ 
              marginBottom: '12px',
              fontSize: '16px',
              fontWeight: 600
            }}
          >
            {copiedButton === 'all' ? '✓ All Copied' : '📋 Copy All Responses to Clipboard'}
          </button>

          {/* Close Button */}
          <button
            onClick={handleClose}
            style={{
              width: '100%',
              background: 'transparent',
              border: '2px solid #667eea',
              color: '#667eea',
              padding: '12px 20px',
              borderRadius: '8px',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: '14px',
              fontFamily: 'inherit',
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => {
              e.target.style.background = '#667eea';
              e.target.style.color = 'white';
            }}
            onMouseOut={(e) => {
              e.target.style.background = 'transparent';
              e.target.style.color = '#667eea';
            }}
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  // Input state - Form
  return (
    <div className="App">
      {logoUrl && <img src={logoUrl} alt="Logo" className="logo" />}
      <div className="container" style={{ maxWidth: '1600px' }}>
        <h1>Reputation Builder</h1>
        <p className="question-description">
          Build your authority and establish your expert reputation in your niche. Fill out the information below to generate a compelling post or response.
        </p>

        {/* Post or Question (Required) */}
        <div className="input-group">
          <label style={{
            display: 'block',
            fontWeight: 600,
            marginBottom: '8px',
            color: '#1a1a2e'
          }}>
            Post or Question <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <textarea
            value={postOrQuestion}
            onChange={(e) => setPostOrQuestion(e.target.value)}
            placeholder="Enter the post or question you want to respond to..."
            rows={4}
            required
          />
        </div>

        {/* Current Answers (Optional) */}
        <div className="input-group">
          <label style={{
            display: 'block',
            fontWeight: 600,
            marginBottom: '8px',
            color: '#1a1a2e'
          }}>
            Current Answers (Optional)
          </label>
          <textarea
            value={currentAnswers}
            onChange={(e) => setCurrentAnswers(e.target.value)}
            placeholder="Include any current answers or context that exists..."
            rows={4}
          />
        </div>

        {/* Must Include (Optional) */}
        <div className="input-group">
          <label style={{
            display: 'block',
            fontWeight: 600,
            marginBottom: '8px',
            color: '#1a1a2e'
          }}>
            Must Include (Optional)
          </label>
          <textarea
            value={mustInclude}
            onChange={(e) => setMustInclude(e.target.value)}
            placeholder="Specific points, phrases, or elements that must be included in the response..."
            rows={4}
          />
        </div>

        {/* Submit Button */}
        <button
          onClick={handleSubmit}
          disabled={!postOrQuestion.trim()}
          className="button-next"
          style={{ marginTop: '24px' }}
        >
          Generate Post
        </button>

        {/* Cancel Button */}
        <button
          onClick={handleClose}
          style={{
            marginTop: '12px',
            background: 'transparent',
            border: '2px solid #667eea',
            color: '#667eea',
            width: '100%'
          }}
          className="button-next"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}