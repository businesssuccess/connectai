/**
 * JSON Parser for Onboarding V2
 * 
 * Parses AI responses and converts them to structured JSON
 * Handles edge cases like markdown code blocks, extra text, etc.
 */

import { validateJSON, quickValidate } from './jsonValidator';
import { createSectionJSON } from './jsonSchemas';

/**
 * Clean AI response before parsing
 * Removes markdown code blocks, extra whitespace, etc.
 */
export function cleanAIResponse(response) {
  if (!response || typeof response !== 'string') {
    return '';
  }
  
  let cleaned = response.trim();
  
  // Remove markdown code blocks
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/```json\n?/g, '').replace(/```\n?/g, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/```\n?/g, '');
  }
  
  // Remove common AI preambles
  const preambles = [
    /^Here's? (the|a) JSON.*?:/i,
    /^Here (is|are) the results?.*?:/i,
    /^Based on.*?, here.*?:/i,
    /^I've created.*?:/i,
  ];
  
  for (const pattern of preambles) {
    cleaned = cleaned.replace(pattern, '');
  }
  
  // Trim again
  cleaned = cleaned.trim();
  
  return cleaned;
}

/**
 * Try to extract JSON from text that might have extra content
 * Looks for JSON objects between curly braces
 */
export function extractJSON(text) {
  if (!text) return null;
  
  // Find first { and last }
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  
  if (firstBrace === -1 || lastBrace === -1) {
    return null;
  }
  
  const jsonString = text.substring(firstBrace, lastBrace + 1);
  
  try {
    return JSON.parse(jsonString);
  } catch (e) {
    return null;
  }
}

/**
 * Parse AI response into JSON
 * Returns { success: boolean, data: object|null, error: string|null }
 */
export function parseAIResponse(response, sectionId) {
  // Step 1: Clean the response
  const cleaned = cleanAIResponse(response);
  
  if (!cleaned) {
    return {
      success: false,
      data: null,
      error: 'Empty response'
    };
  }
  
  // Step 2: Try to parse directly
  let parsed = null;
  try {
    parsed = JSON.parse(cleaned);
  } catch (e) {
    // Direct parsing failed, try extraction
    parsed = extractJSON(cleaned);
  }
  
  if (!parsed) {
    return {
      success: false,
      data: null,
      error: 'Could not parse JSON from response'
    };
  }
  
  // Step 3: Quick validate
  if (!quickValidate(parsed)) {
    return {
      success: false,
      data: null,
      error: 'Parsed JSON is missing required fields'
    };
  }
  
  // Step 4: Full validation
  const validation = validateJSON(parsed);
  
  if (!validation.valid) {
    return {
      success: false,
      data: parsed, // Return it anyway for debugging
      error: 'Validation failed: ' + validation.errors.join(', ')
    };
  }
  
  // Step 5: Success!
  return {
    success: true,
    data: parsed,
    error: null
  };
}

/**
 * Parse manual input into JSON structure
 * Used when user fills out manually instead of using AI
 */
export function parseManualInput(sectionId, rawText, sessionId = null) {
  // Create basic structure
  const json = createSectionJSON(
    sectionId,
    'manual',
    null, // no AI provider
    [], // questions filled separately
    rawText,
    {}, // data filled separately
    sessionId
  );
  
  // For manual input, we just store the raw text
  // The structured data will be extracted later or left empty
  return {
    success: true,
    data: json,
    error: null
  };
}

/**
 * Parse multi-field response (for Buyer Profile similar/different)
 * Expects object with keys matching field names
 */
export function parseMultiFieldResponse(responses, sectionId) {
  if (!responses || typeof responses !== 'object') {
    return {
      success: false,
      data: null,
      error: 'Invalid multi-field response format'
    };
  }
  
  // For Buyer Profile Q2 (similar/different)
  if (sectionId === 'buyerProfile') {
    const similar = responses.similar || responses.SIMILAR || '';
    const different = responses.different || responses.DIFFERENT || '';
    
    if (!similar && !different) {
      return {
        success: false,
        data: null,
        error: 'Both similar and different fields are empty'
      };
    }
    
    return {
      success: true,
      data: {
        similar: similar.trim(),
        different: different.trim()
      },
      error: null
    };
  }
  
  return {
    success: false,
    data: null,
    error: 'Multi-field parsing not implemented for this section'
  };
}

/**
 * Extract rawText from JSON data
 * Creates a clean text summary from structured data
 */
export function extractRawText(sectionId, data) {
  switch (sectionId) {
    case 'audience':
      return extractAudienceRawText(data);
    case 'buyerProfile':
      return extractBuyerProfileRawText(data);
    case 'superPowers':
      return extractSuperPowersRawText(data);
    case 'voice':
      return extractVoiceRawText(data);
    case 'buckets':
      return extractBucketsRawText(data);
    default:
      return '';
  }
}

function extractAudienceRawText(data) {
  if (!data) return '';
  
  const parts = [];
  
  if (data.description) {
    parts.push(data.description);
  }
  
  if (data.experience || data.businessStage || data.revenue) {
    const details = [data.experience, data.businessStage, data.revenue]
      .filter(Boolean)
      .join(', ');
    if (details) {
      parts.push(`(${details})`);
    }
  }
  
  if (data.mainPainPoints && data.mainPainPoints.length > 0) {
    parts.push(`Main pain points: ${data.mainPainPoints.join(', ')}`);
  }
  
  if (data.mainDesires && data.mainDesires.length > 0) {
    parts.push(`Main desires: ${data.mainDesires.join(', ')}`);
  }
  
  return parts.join(' ');
}

function extractBuyerProfileRawText(data) {
  if (!data) return '';
  
  const parts = [];
  
  if (data.topDog && data.topDog.name) {
    parts.push(`Top Dog: ${data.topDog.name}`);
  }
  
  if (data.comparison) {
    if (data.comparison.similar && data.comparison.similar.length > 0) {
      parts.push(`Similar: ${data.comparison.similar.join(', ')}`);
    }
    if (data.comparison.different && data.comparison.different.length > 0) {
      parts.push(`Different: ${data.comparison.different.join(', ')}`);
    }
  }
  
  return parts.join('. ');
}

function extractSuperPowersRawText(data) {
  if (!data) return '';
  
  const parts = [];
  
  if (data.name) {
    parts.push(`Superpower: ${data.name}`);
  }
  
  if (data.tagline) {
    parts.push(data.tagline);
  }
  
  if (data.description) {
    parts.push(data.description);
  }
  
  return parts.join(' - ');
}

function extractVoiceRawText(data) {
  if (!data) return '';
  
  const parts = [];
  
  if (data.traits && data.traits.length > 0) {
    parts.push(`Voice traits: ${data.traits.join(', ')}`);
  }
  
  if (data.tonalAttributes) {
    const attrs = [];
    if (data.tonalAttributes.formality) attrs.push(`formality: ${data.tonalAttributes.formality}`);
    if (data.tonalAttributes.energy) attrs.push(`energy: ${data.tonalAttributes.energy}`);
    if (attrs.length > 0) {
      parts.push(`Tone: ${attrs.join(', ')}`);
    }
  }
  
  return parts.join('. ');
}

function extractBucketsRawText(data) {
  if (!data) return '';
  
  const parts = [];
  
  if (data.contextQuestions) {
    if (data.contextQuestions.endResult) {
      parts.push(`End Result: ${data.contextQuestions.endResult}`);
    }
    if (data.contextQuestions.bigProblems) {
      parts.push(`Problems: ${data.contextQuestions.bigProblems}`);
    }
  }
  
  if (data.buckets && data.buckets.length > 0) {
    const bucketNames = data.buckets.map(b => b.name).join(', ');
    parts.push(`Buckets: ${bucketNames}`);
  }
  
  return parts.join(' | ');
}

/**
 * Sanitize user input for safety
 * Removes potentially dangerous content
 */
export function sanitizeInput(text) {
  if (!text || typeof text !== 'string') {
    return '';
  }
  
  // Remove any <script> tags (shouldn't happen, but safety first)
  let sanitized = text.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  
  // Remove any event handlers
  sanitized = sanitized.replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');
  
  // Trim and normalize whitespace
  sanitized = sanitized.trim().replace(/\s+/g, ' ');
  
  return sanitized;
}

/**
 * Merge AI data with existing user answers
 * Used when user has already answered questions and AI enhances them
 */
export function mergeWithExistingData(existingJSON, newData) {
  if (!existingJSON || !newData) {
    return newData;
  }
  
  return {
    ...existingJSON,
    data: {
      ...existingJSON.data,
      ...newData
    },
    generatedAt: new Date().toISOString() // Update timestamp
  };
}