import React from 'react';

/**
 * PanelLayout - Shared layout component for all dashboard panels
 * Provides consistent structure with intro text and bullet points
 */
export default function PanelLayout({ title, intro, bullets, children, className = '' }) {
  return (
    <div className={`dashboard-section ${className}`}>
      <div className="dashboard-panel">
        <h2>{title}</h2>
        <p>{intro}</p>
        {bullets && bullets.length > 0 && (
          <ul>
            {bullets.map((bullet, index) => (
              <li key={index}>{bullet}</li>
            ))}
          </ul>
        )}
      </div>
      {children}
    </div>
  );
}