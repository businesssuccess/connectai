import React from 'react';
import { PANEL_CONTENT } from '../../config/panelsConfig';

/**
 * OffersPanel - Core offers and products management
 */
export default function OffersPanel({ userProfile, config }) {
  const content = PANEL_CONTENT.offers;

  return (
    <div className="dashboard-panel">
      <h2>Offers</h2>
      <p>{content.intro}</p>
      
      <div className="panel-content-box">
        <h3>Coming Soon</h3>
        <p>Your offers management dashboard will appear here. Features include:</p>
        <ul>
          {content.bullets.map((bullet, index) => (
            <li key={index}>{bullet}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}