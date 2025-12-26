import React, { useState } from 'react';

/**
 * VimeoPlayer Component
 * Responsive Vimeo video player with expand functionality
 * 
 * Props:
 * - videoUrl: Vimeo video URL (e.g., "https://vimeo.com/987073150")
 * - size: 'large' | 'medium' | 'small' (default: 'medium')
 * - title: Optional title for accessibility
 * - allowExpand: Show expand button (default: true)
 * - autoplay: Autoplay video (default: false)
 * - className: Additional CSS classes
 */
export default function VimeoPlayer({ 
  videoUrl,
  size = 'medium',
  title = 'Video',
  allowExpand = true,
  autoplay = false,
  className = ''
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Extract Vimeo ID from URL
  const extractVimeoId = (url) => {
    if (!url) return null;
    
    // Handle different Vimeo URL formats
    const patterns = [
      /vimeo\.com\/(\d+)/,           // https://vimeo.com/123456789
      /player\.vimeo\.com\/video\/(\d+)/, // https://player.vimeo.com/video/123456789
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    
    return null;
  };

  const vimeoId = extractVimeoId(videoUrl);

  if (!vimeoId) {
    console.warn('Invalid Vimeo URL:', videoUrl);
    return null;
  }

  // Build embed URL with parameters
  const embedUrl = `https://player.vimeo.com/video/${vimeoId}?badge=0&autopause=0&player_id=0&app_id=58479${autoplay ? '&autoplay=1' : ''}`;

  // Size configurations
  const sizeConfig = {
    small: { width: 320, maxWidth: '100%' },
    medium: { width: 400, maxWidth: '100%' },
    large: { width: 600, maxWidth: '100%' }
  };

  const currentSize = sizeConfig[size] || sizeConfig.medium;

  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <>
      <div 
        className={`vimeo-player-container ${className}`}
        style={{
          width: isExpanded ? '100%' : currentSize.width,
          maxWidth: currentSize.maxWidth,
          margin: '0 auto'
        }}
      >
        {/* Video Container */}
        <div className="vimeo-player-wrapper">
          <iframe
            src={embedUrl}
            frameBorder="0"
            allow="autoplay; fullscreen; picture-in-picture; clipboard-write"
            title={title}
            className="vimeo-iframe"
          />
          
          {/* Expand/Collapse Button */}
          {allowExpand && (
            <button
              onClick={toggleExpand}
              className="vimeo-expand-button"
              aria-label={isExpanded ? 'Collapse video' : 'Expand video'}
              title={isExpanded ? 'Collapse' : 'Expand'}
            >
              {isExpanded ? (
                // Collapse icon
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 14h6m0 0v6m0-6l-7 7M20 10h-6m0 0V4m0 6l7-7" />
                </svg>
              ) : (
                // Expand icon
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M15 3h6m0 0v6m0-6l-7 7M9 21H3m0 0v-6m0 6l7-7" />
                </svg>
              )}
            </button>
          )}
        </div>
      </div>

      <style jsx>{`
        .vimeo-player-container {
          margin-bottom: 24px;
          transition: width 0.3s ease;
        }

        .vimeo-player-wrapper {
          position: relative;
          padding-bottom: 56.25%; /* 16:9 aspect ratio */
          height: 0;
          overflow: hidden;
          border-radius: 12px;
          background: #000;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
        }

        .vimeo-iframe {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          border-radius: 12px;
        }

        .vimeo-expand-button {
          position: absolute;
          top: 12px;
          right: 12px;
          background: rgba(0, 0, 0, 0.7);
          backdrop-filter: blur(4px);
          color: white;
          border: none;
          border-radius: 6px;
          padding: 8px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s ease;
          z-index: 10;
          opacity: 0.7;
        }

        .vimeo-expand-button:hover {
          opacity: 1;
          background: rgba(0, 0, 0, 0.85);
          transform: scale(1.05);
        }

        .vimeo-expand-button:active {
          transform: scale(0.95);
        }

        /* Mobile responsive */
        @media (max-width: 768px) {
          .vimeo-player-container {
            width: 100% !important;
          }

          .vimeo-expand-button {
            top: 8px;
            right: 8px;
            padding: 6px;
          }

          .vimeo-expand-button svg {
            width: 16px;
            height: 16px;
          }
        }
      `}</style>
    </>
  );
}