import React from 'react';

/**
 * JsonFieldDisplay - Read-only display for JSON data
 * 
 * Mirrors JsonFieldEditor structure but renders as formatted text
 * 
 * Recursively displays:
 * - Objects → Sections with headings
 * - Strings → Formatted text blocks
 * - Arrays → Numbered/bulleted lists
 * 
 * Usage:
 * <JsonFieldDisplay data={jsonObject} />
 */
export default function JsonFieldDisplay({ data, parentKey = '' }) {
  /**
   * Render field based on type
   */
  const renderField = (key, value, path) => {
    // Handle null/undefined
    if (value === null || value === undefined || value === '') {
      return null;
    }

    // Handle string
    if (typeof value === 'string') {
      return (
        <DisplayField
          key={path}
          label={formatLabel(key)}
          value={value}
        />
      );
    }

    // Handle array of strings
    if (Array.isArray(value) && value.every(item => typeof item === 'string')) {
      return (
        <DisplayArrayField
          key={path}
          label={formatLabel(key)}
          items={value}
        />
      );
    }

    // Handle array of objects
    if (Array.isArray(value) && value.some(item => typeof item === 'object')) {
      return (
        <div key={path} style={{ marginBottom: '32px' }}>
          <SectionHeading>{formatLabel(key)}</SectionHeading>
          {value.map((item, idx) => (
            <div key={`${path}.${idx}`} style={{
              padding: '20px',
              background: '#f8f9fd',
              borderRadius: '8px',
              marginBottom: '16px',
              border: '1px solid #e5e7f5'
            }}>
              <h4 style={{ 
                margin: '0 0 16px 0', 
                color: '#667eea',
                fontSize: '16px',
                fontWeight: 600
              }}>
                {item.name || `Item ${idx + 1}`}
              </h4>
              {Object.entries(item).map(([itemKey, itemValue]) => 
                renderField(itemKey, itemValue, `${path}.${idx}.${itemKey}`)
              )}
            </div>
          ))}
        </div>
      );
    }

    // Handle nested object
    if (typeof value === 'object') {
      return (
        <div key={path} style={{ marginBottom: '32px' }}>
          <SectionHeading>{formatLabel(key)}</SectionHeading>
          {Object.entries(value).map(([nestedKey, nestedValue]) =>
            renderField(nestedKey, nestedValue, `${path}.${nestedKey}`)
          )}
        </div>
      );
    }

    // Handle boolean, number, etc
    return (
      <DisplayField
        key={path}
        label={formatLabel(key)}
        value={String(value)}
      />
    );
  };

  /**
   * Format field key into readable label
   */
  const formatLabel = (key) => {
    return key
      .replace(/([A-Z])/g, ' $1') // Add space before capital letters
      .replace(/^./, str => str.toUpperCase()) // Capitalize first letter
      .trim();
  };

  if (!data || typeof data !== 'object') {
    return null;
  }

  return (
    <div>
      {Object.entries(data).map(([key, value]) =>
        renderField(key, value, key)
      )}
    </div>
  );
}

/**
 * DisplayField - Read-only text display for string values
 */
function DisplayField({ label, value }) {
  if (!value) return null;

  return (
    <div style={{ marginBottom: '20px' }}>
      <div style={{
        fontSize: '13px',
        fontWeight: 700,
        color: '#667eea',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        marginBottom: '8px'
      }}>
        {label}
      </div>
      <div style={{
        fontSize: '15px',
        lineHeight: '1.6',
        color: '#1a1a2e',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word'
      }}>
        {value}
      </div>
    </div>
  );
}

/**
 * DisplayArrayField - Display array of strings as list
 */
function DisplayArrayField({ label, items }) {
  if (!items || items.length === 0) return null;

  return (
    <div style={{ marginBottom: '24px' }}>
      <div style={{
        fontSize: '13px',
        fontWeight: 700,
        color: '#667eea',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        marginBottom: '12px'
      }}>
        {label}
      </div>
      <ul style={{
        margin: 0,
        paddingLeft: '24px',
        listStyle: 'disc'
      }}>
        {items.map((item, idx) => (
          <li key={idx} style={{
            fontSize: '15px',
            lineHeight: '1.6',
            color: '#1a1a2e',
            marginBottom: '8px'
          }}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * SectionHeading - Visual separator for nested objects
 */
function SectionHeading({ children }) {
  return (
    <h3 style={{
      fontSize: '18px',
      fontWeight: 600,
      color: '#1a1a2e',
      marginBottom: '16px',
      paddingBottom: '8px',
      borderBottom: '2px solid #e5e7f5'
    }}>
      {children}
    </h3>
  );
}