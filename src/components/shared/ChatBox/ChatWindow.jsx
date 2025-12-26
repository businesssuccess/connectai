import React, { useState, useRef, useEffect } from 'react';

/**
 * ChatWindow - The expandable chat interface
 * 
 * Props:
 * - isOpen: Boolean to control visibility
 * - onClose: Function to call when closing
 * - messages: Array of message objects
 * - isLoading: Boolean indicating if Claude is responding
 * - onSendMessage: Function to call when sending a message
 * - onGenerate: Function to call when generating formal output (NEW)
 * - pageName: Name of the current page for context
 * - sectionType: Type of section being edited (NEW)
 * - pageContext: Object with page-specific context (optional)
 */
export default function ChatWindow({ 
  isOpen, 
  onClose, 
  messages, 
  isLoading, 
  onSendMessage,
  onGenerate,
  pageName,
  sectionType,
  pageContext
}) {
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input when window opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  const handleSend = () => {
    if (inputValue.trim() && !isLoading) {
      onSendMessage(inputValue.trim());
      setInputValue('');
    }
  };

  const handleGenerate = () => {
    if (!isLoading && onGenerate) {
      onGenerate();
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Check if we have at least 2 assistant responses (one full back-and-forth)
  // This ensures: User sent initial → AI replied → User asked follow-up → AI replied again
  const aiResponseCount = messages.filter(msg => msg.role === 'assistant').length;
  const hasEnoughConversation = aiResponseCount >= 2;

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.2)', // Variable for future blur/transparency
          zIndex: 9998,
          animation: 'fadeIn 0.3s ease'
        }}
        onClick={onClose}
      />

      {/* Chat Window */}
      <div style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        width: '640px',
        height: '90vh',
        maxHeight: '900px',
        background: 'white',
        borderRadius: '16px',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 9999,
        animation: 'slideUpScale 0.3s ease',
        transformOrigin: 'bottom right',
        overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '20px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0
        }}>
          <div>
            <h3 style={{
              margin: 0,
              fontSize: '18px',
              fontWeight: 600,
              color: 'white'
            }}>
              Connect AI
            </h3>
            <p style={{
              margin: '4px 0 0 0',
              fontSize: '13px',
              color: 'rgba(255, 255, 255, 0.9)'
            }}>
              {pageName}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: 'none',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'background 0.2s'
            }}
            onMouseOver={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.3)'}
            onMouseOut={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.2)'}
          >
            <span style={{ color: 'white', fontSize: '20px', lineHeight: 1 }}>×</span>
          </button>
        </div>

        {/* Context Display (if provided) */}
        {pageContext && Object.keys(pageContext).length > 0 && (
          <div style={{
            background: '#f8f9fb',
            padding: '12px 24px',
            borderBottom: '1px solid #e5e7f5',
            fontSize: '12px',
            color: '#6b6b7e',
            flexShrink: 0
          }}>
            <strong>Context:</strong> {Object.keys(pageContext).join(', ')}
          </div>
        )}

        {/* Messages Area */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px'
        }}>
          {messages.length === 0 && (
            <div style={{
              textAlign: 'center',
              color: '#9ca3af',
              fontSize: '14px',
              marginTop: '40px'
            }}>
              <div style={{ fontSize: '32px', marginBottom: '12px' }}>💬</div>
              <p>Ask me anything about this page!</p>
              <p style={{ fontSize: '12px', marginTop: '8px' }}>
                I have context about {pageName.toLowerCase()}
              </p>
            </div>
          )}

          {messages.map((msg, index) => (
            <div
              key={index}
              style={{
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '80%'
              }}
            >
              <div style={{
                background: msg.role === 'user' 
                  ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                  : msg.isGenerated
                    ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' // Green for generated
                    : msg.isError 
                      ? '#fee2e2' 
                      : msg.role === 'system'
                        ? '#fef3c7' // Yellow for system messages
                        : '#f3f4f6',
                color: msg.role === 'user' || msg.isGenerated ? 'white' : '#1a1a2e',
                padding: '12px 16px',
                borderRadius: msg.role === 'user' 
                  ? '16px 16px 4px 16px' 
                  : '16px 16px 16px 4px',
                fontSize: '14px',
                lineHeight: '1.6',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                boxShadow: msg.isGenerated ? '0 4px 12px rgba(16, 185, 129, 0.2)' : 'none'
              }}>
                {msg.isGenerated && (
                  <div style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    marginBottom: '8px',
                    opacity: 0.9,
                    borderBottom: '1px solid rgba(255,255,255,0.3)',
                    paddingBottom: '8px'
                  }}>
                    ✨ Generated Content
                  </div>
                )}
                {msg.content}
              </div>
              <div style={{
                fontSize: '11px',
                color: '#9ca3af',
                marginTop: '4px',
                textAlign: msg.role === 'user' ? 'right' : 'left'
              }}>
                {new Date(msg.timestamp).toLocaleTimeString([], { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </div>
            </div>
          ))}

          {isLoading && (
            <div style={{
              alignSelf: 'flex-start',
              maxWidth: '80%'
            }}>
              <div style={{
                background: '#f3f4f6',
                padding: '12px 16px',
                borderRadius: '16px 16px 16px 4px',
                fontSize: '14px',
                color: '#6b6b7e'
              }}>
                <span style={{ animation: 'pulse 1.5s ease-in-out infinite' }}>
                  Thinking...
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div style={{
          padding: '16px 24px',
          borderTop: '1px solid #e5e7f5',
          background: 'white',
          flexShrink: 0
        }}>
          <div style={{
            display: 'flex',
            gap: '12px',
            alignItems: 'flex-end'
          }}>
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me anything..."
              disabled={isLoading}
              style={{
                flex: 1,
                padding: '12px',
                border: '2px solid #e5e7f5',
                borderRadius: '12px',
                fontSize: '14px',
                fontFamily: 'inherit',
                resize: 'none',
                minHeight: '44px',
                maxHeight: '120px',
                outline: 'none',
                transition: 'border-color 0.2s'
              }}
              onFocus={(e) => e.target.style.borderColor = '#667eea'}
              onBlur={(e) => e.target.style.borderColor = '#e5e7f5'}
              rows={1}
            />
            <button
              onClick={handleSend}
              disabled={!inputValue.trim() || isLoading}
              style={{
                padding: '12px 24px',
                background: (!inputValue.trim() || isLoading)
                  ? '#d0d0e0'
                  : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: (!inputValue.trim() || isLoading) ? 'not-allowed' : 'pointer',
                opacity: (!inputValue.trim() || isLoading) ? 0.6 : 1,
                transition: 'all 0.2s',
                whiteSpace: 'nowrap'
              }}
              onMouseOver={(e) => {
                if (inputValue.trim() && !isLoading) {
                  e.target.style.transform = 'scale(1.05)';
                }
              }}
              onMouseOut={(e) => {
                e.target.style.transform = 'scale(1)';
              }}
            >
              Send
            </button>
            <button
              onClick={handleGenerate}
              disabled={isLoading || !hasEnoughConversation}
              style={{
                padding: '12px 20px',
                background: (isLoading || !hasEnoughConversation)
                  ? '#d0d0e0'
                  : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: (isLoading || !hasEnoughConversation) ? 'not-allowed' : 'pointer',
                opacity: (isLoading || !hasEnoughConversation) ? 0.6 : 1,
                transition: 'all 0.2s',
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
              onMouseOver={(e) => {
                if (!isLoading && hasEnoughConversation) {
                  e.target.style.transform = 'scale(1.05)';
                }
              }}
              onMouseOut={(e) => {
                e.target.style.transform = 'scale(1)';
              }}
            >
              <span>✨</span> Generate
            </button>
          </div>
        </div>

        {/* Animations */}
        <style>{`
          @keyframes slideUpScale {
            from {
              opacity: 0;
              transform: translateY(20px) scale(0.95);
            }
            to {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
        `}</style>
      </div>

      {/* Mobile styles */}
      <style>{`
        @media (max-width: 768px) {
          div[style*="width: 640px"] {
            width: 100vw !important;
            height: 100vh !important;
            max-height: 100vh !important;
            bottom: 0 !important;
            right: 0 !important;
            border-radius: 0 !important;
          }
        }
      `}</style>
    </>
  );
}