import React, { useState, useRef, useEffect } from 'react';

/**
 * JsonFieldEditor - Dynamic form builder for JSON editing
 * 
 * Recursively renders form fields based on JSON structure:
 * - Objects → Sections with headings
 * - Strings → Auto-sizing textareas
 * - Arrays → List of items
 * 
 * Usage:
 * <JsonFieldEditor 
 *   data={jsonObject}
 *   onChange={(updated) => setData(updated)}
 * />
 */
export default function JsonFieldEditor({ data, onChange, parentKey = '' }) {
  const [formData, setFormData] = useState(data);

  // Update parent when formData changes
  useEffect(() => {
    if (onChange) {
      onChange(formData);
    }
  }, [formData]);

  /**
   * Handle field value change
   */
  const handleFieldChange = (path, value) => {
    const updated = { ...formData };
    setNestedValue(updated, path, value);
    setFormData(updated);
  };

  /**
   * Set nested value using dot notation path
   */
  const setNestedValue = (obj, path, value) => {
    const keys = path.split('.');
    let current = obj;
    
    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) {
        current[keys[i]] = {};
      }
      current = current[keys[i]];
    }
    
    current[keys[keys.length - 1]] = value;
  };

  /**
   * Render field based on type
   */
  const renderField = (key, value, path) => {
    // Handle null/undefined
    if (value === null || value === undefined) {
      return (
        <TextField
          key={path}
          label={formatLabel(key)}
          value=""
          onChange={(newValue) => handleFieldChange(path, newValue)}
        />
      );
    }

    // Handle string
    if (typeof value === 'string') {
      return (
        <TextField
          key={path}
          label={formatLabel(key)}
          value={value}
          onChange={(newValue) => handleFieldChange(path, newValue)}
        />
      );
    }

    // Handle array of strings
    if (Array.isArray(value) && value.every(item => typeof item === 'string')) {
      return (
        <ArrayField
          key={path}
          label={formatLabel(key)}
          items={value}
          onChange={(newItems) => handleFieldChange(path, newItems)}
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
      <TextField
        key={path}
        label={formatLabel(key)}
        value={String(value)}
        onChange={(newValue) => handleFieldChange(path, newValue)}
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

  return (
    <div>
      {Object.entries(formData).map(([key, value]) =>
        renderField(key, value, key)
      )}
    </div>
  );
}

/**
 * TextField - Auto-sizing textarea for string values
 */
function TextField({ label, value, onChange }) {
  const textareaRef = useRef(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = (textareaRef.current.scrollHeight + 20) + 'px';
    }
  }, [value]);

  return (
    <div style={{ marginBottom: '20px' }}>
      <label style={{
        display: 'block',
        fontSize: '13px',
        fontWeight: 700,
        color: '#667eea',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        marginBottom: '8px'
      }}>
        {label}
      </label>
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: '100%',
          minHeight: '60px',
          padding: '12px 16px',
          fontSize: '15px',
          lineHeight: '1.6',
          color: '#1a1a2e',
          border: '2px solid #e5e7f5',
          borderRadius: '8px',
          resize: 'none',
          fontFamily: 'inherit',
          transition: 'border-color 0.2s'
        }}
        onFocus={(e) => e.target.style.borderColor = '#667eea'}
        onBlur={(e) => e.target.style.borderColor = '#e5e7f5'}
      />
    </div>
  );
}

/**
 * ArrayField - Edit array of strings as list
 */
function ArrayField({ label, items, onChange }) {
  const [editingIndex, setEditingIndex] = useState(null);

  const handleItemChange = (index, newValue) => {
    const updated = [...items];
    updated[index] = newValue;
    onChange(updated);
  };

  const handleAddItem = () => {
    onChange([...items, '']);
    setEditingIndex(items.length);
  };

  const handleRemoveItem = (index) => {
    const updated = items.filter((_, i) => i !== index);
    onChange(updated);
  };

  return (
    <div style={{ marginBottom: '24px' }}>
      <label style={{
        display: 'block',
        fontSize: '13px',
        fontWeight: 700,
        color: '#667eea',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        marginBottom: '12px'
      }}>
        {label}
      </label>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {items.map((item, idx) => (
          <div key={idx} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            <textarea
              value={item}
              onChange={(e) => handleItemChange(idx, e.target.value)}
              placeholder={`Item ${idx + 1}`}
              rows={2}
              style={{
                flex: 1,
                padding: '10px 12px',
                fontSize: '14px',
                lineHeight: '1.5',
                border: '2px solid #e5e7f5',
                borderRadius: '6px',
                resize: 'vertical',
                fontFamily: 'inherit'
              }}
            />
            <button
              onClick={() => handleRemoveItem(idx)}
              style={{
                padding: '8px 12px',
                background: '#ef4444',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 600
              }}
            >
              ×
            </button>
          </div>
        ))}
        <button
          onClick={handleAddItem}
          style={{
            padding: '10px 16px',
            background: '#10b981',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: 600,
            alignSelf: 'flex-start'
          }}
        >
          + Add Item
        </button>
      </div>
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