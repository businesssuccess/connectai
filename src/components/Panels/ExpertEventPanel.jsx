import React from 'react';
import { PANEL_CONTENT } from '../../config/panelsConfig';

/**
 * ExpertEventPanel - Expert event planning and promotion
 */
export default function ExpertEventPanel({ userProfile, config }) {
  const content = PANEL_CONTENT.expertEvent;

  return (
    <div className="dashboard-panel">
      <h2>Expert Event</h2>
      <p>{content.intro}</p>
      
      <div className="panel-content-box">
        <h3>Coming Soon</h3>
        <p>Your expert events dashboard will appear here. Features include:</p>
        <ul>
          {content.bullets.map((bullet, index) => (
            <li key={index}>{bullet}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}