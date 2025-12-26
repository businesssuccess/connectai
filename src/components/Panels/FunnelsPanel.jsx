import React from 'react';
import { PANEL_CONTENT } from '../../config/panelsConfig';

/**
 * FunnelsPanel - Marketing funnel and landing page management
 */
export default function FunnelsPanel({ userProfile, config }) {
  const content = PANEL_CONTENT.funnels;

  return (
    <div className="dashboard-panel">
      <h2>Funnels & Pages</h2>
      <p>{content.intro}</p>
      
      <div className="panel-content-box">
        <h3>Coming Soon</h3>
        <p>Your funnels and pages dashboard will appear here. Features include:</p>
        <ul>
          {content.bullets.map((bullet, index) => (
            <li key={index}>{bullet}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}