import React from 'react';

/**
 * DashboardCard - Reusable card component for dashboard panels
 */
export default function DashboardCard({ title, description, badge, onClick, className = '' }) {
  const cardClasses = `dashboard-card ${className}`;
  
  return (
    <div className={cardClasses} onClick={onClick} style={onClick ? { cursor: 'pointer' } : {}}>
      <div className="dashboard-card-body">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      {badge && (
        <span className="dashboard-card-badge">{badge}</span>
      )}
    </div>
  );
}