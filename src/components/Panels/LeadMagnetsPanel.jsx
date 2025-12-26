import React from 'react';
import { PANEL_CONTENT } from '../../config/panelsConfig';

/**
 * LeadMagnetsPanel - Lead magnet design and management
 */
export default function LeadMagnetsPanel({ userProfile, config }) {
  const content = PANEL_CONTENT.leadMagnets;

  return (
    <div className="dashboard-panel">
      <h2>Lead Magnets</h2>
      <p>{content.intro}</p>
      
      <div className="panel-content-box">
        <h3>Coming Soon</h3>
        <p>Your lead magnets dashboard will appear here. Features include:</p>
        <ul>
          {content.bullets.map((bullet, index) => (
            <li key={index}>{bullet}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}