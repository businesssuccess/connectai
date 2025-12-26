import React from 'react';
import { PANEL_CONTENT } from '../../config/panelsConfig';

/**
 * ExpertCoursePanel - Online course creation and management
 */
export default function ExpertCoursePanel({ userProfile, config }) {
  const content = PANEL_CONTENT.expertCourse;

  return (
    <div className="dashboard-panel">
      <h2>Expert Course</h2>
      <p>{content.intro}</p>
      
      <div className="panel-content-box">
        <h3>Coming Soon</h3>
        <p>Your expert course dashboard will appear here. Features include:</p>
        <ul>
          {content.bullets.map((bullet, index) => (
            <li key={index}>{bullet}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}