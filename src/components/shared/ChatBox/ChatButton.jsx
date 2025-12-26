import React, { useState } from 'react';

/**
 * ChatButton - Floating button in bottom right corner
 * Shows AI icon with configurable action text
 * 
 * Props:
 * - actionText: Text to display below icon (e.g., "Ask", "Enhance with")
 * - onClick: Function to call when clicked
 */
export default function ChatButton({ actionText = 'Ask', onClick }) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '8px',
        zIndex: 9999
      }}
    >
      {/* Circle Button */}
      <button
        onClick={onClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          width: '64px',
          height: '64px',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          border: 'none',
          borderRadius: '50%',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 0,
          boxShadow: isHovered 
            ? '0 8px 24px rgba(102, 126, 234, 0.4)'
            : '0 4px 12px rgba(102, 126, 234, 0.3)',
          transform: isHovered ? 'scale(1.1)' : 'scale(1)',
          transition: 'all 0.3s ease'
        }}
        aria-label={`${actionText} Connect AI`}
      >
        {/* AI Icon - 3 Stars */}
        <svg 
          width="32" 
          height="32" 
          viewBox="0 0 24 24" 
          fill="white"
        >
          <path d="M12 2L13.5 8.5L20 10L13.5 11.5L12 18L10.5 11.5L4 10L10.5 8.5L12 2Z" />
          <path d="M19 14L19.75 16.25L22 17L19.75 17.75L19 20L18.25 17.75L16 17L18.25 16.25L19 14Z" />
          <path d="M5 4L5.75 6.25L8 7L5.75 7.75L5 10L4.25 7.75L2 7L4.25 6.25L5 4Z" />
        </svg>
      </button>

      {/* Text Below */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '2px'
      }}>
        <span style={{
          color: '#667eea',
          fontSize: '11px',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: '1.2',
          whiteSpace: 'nowrap'
        }}>
          {actionText}
        </span>
        <span style={{
          color: '#667eea',
          fontSize: '13px',
          fontWeight: 700,
          textAlign: 'center',
          lineHeight: '1',
          textTransform: 'uppercase',
          letterSpacing: '0.5px'
        }}>
          Connect AI
        </span>
      </div>
    </div>
  );
}