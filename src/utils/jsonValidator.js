/**
 * JSON Validator for Onboarding V2
 * 
 * Validates JSON structure and content for all onboarding sections
 * Provides detailed error messages for debugging
 */

import { getRequiredFields } from './jsonSchemas';

/**
 * Validate universal wrapper structure
 */
export function validateWrapper(json) {
  const errors = [];
  
  // Required top-level fields
  const requiredFields = ['sectionId', 'version', 'generatedAt', 'source', 'rawText', 'data'];
  
  for (const field of requiredFields) {
    if (!json.hasOwnProperty(field)) {
      errors.push(`Missing required field: ${field}`);
    }
  }
  
  // Validate sectionId
  const validSections = ['audience', 'buyerProfile', 'superPowers', 'voice', 'buckets'];
  if (json.sectionId && !validSections.includes(json.sectionId)) {
    errors.push(`Invalid sectionId: ${json.sectionId}`);
  }
  
  // Validate version
  if (json.version && json.version !== '2.0') {
    errors.push(`Invalid version: ${json.version} (expected "2.0")`);
  }
  
  // Validate source
  const validSources = ['ai', 'manual'];
  if (json.source && !validSources.includes(json.source)) {
    errors.push(`Invalid source: ${json.source} (expected "ai" or "manual")`);
  }
  
  // Validate aiProvider if source is 'ai'
  if (json.source === 'ai') {
    const validProviders = ['chatgpt', 'claude', 'gemini', 'other', null];
    if (json.aiProvider && !validProviders.includes(json.aiProvider)) {
      errors.push(`Invalid aiProvider: ${json.aiProvider}`);
    }
  }
  
  return errors;
}

/**
 * Validate section-specific data structure
 */
export function validateSectionData(sectionId, data) {
  const errors = [];
  const requiredFields = getRequiredFields(sectionId);
  
  // Check required fields exist
  for (const field of requiredFields) {
    if (!data.hasOwnProperty(field)) {
      errors.push(`Missing required field in data: ${field}`);
    }
  }
  
  // Section-specific validation
  switch (sectionId) {
    case 'audience':
      errors.push(...validateAudienceData(data));
      break;
    case 'buyerProfile':
      errors.push(...validateBuyerProfileData(data));
      break;
    case 'superPowers':
      errors.push(...validateSuperPowersData(data));
      break;
    case 'voice':
      errors.push(...validateVoiceData(data));
      break;
    case 'buckets':
      errors.push(...validateBucketsData(data));
      break;
  }
  
  return errors;
}

/**
 * Validate Audience section data
 */
function validateAudienceData(data) {
  const errors = [];
  
  if (data.description && typeof data.description !== 'string') {
    errors.push('description must be a string');
  }
  
  if (data.mainPainPoints && !Array.isArray(data.mainPainPoints)) {
    errors.push('mainPainPoints must be an array');
  }
  
  if (data.mainDesires && !Array.isArray(data.mainDesires)) {
    errors.push('mainDesires must be an array');
  }
  
  return errors;
}

/**
 * Validate Buyer Profile section data
 */
function validateBuyerProfileData(data) {
  const errors = [];
  
  if (data.topDog) {
    if (typeof data.topDog !== 'object') {
      errors.push('topDog must be an object');
    } else {
      if (!data.topDog.name) {
        errors.push('topDog.name is required');
      }
    }
  }
  
  if (data.comparison) {
    if (typeof data.comparison !== 'object') {
      errors.push('comparison must be an object');
    } else {
      if (!Array.isArray(data.comparison.similar)) {
        errors.push('comparison.similar must be an array');
      }
      if (!Array.isArray(data.comparison.different)) {
        errors.push('comparison.different must be an array');
      }
    }
  }
  
  return errors;
}

/**
 * Validate Super Powers section data
 */
function validateSuperPowersData(data) {
  const errors = [];
  
  if (data.name && typeof data.name !== 'string') {
    errors.push('name must be a string');
  }
  
  if (data.description && typeof data.description !== 'string') {
    errors.push('description must be a string');
  }
  
  if (data.coreStrength) {
    if (typeof data.coreStrength !== 'object') {
      errors.push('coreStrength must be an object');
    } else {
      const requiredKeys = ['what', 'how', 'why'];
      for (const key of requiredKeys) {
        if (!data.coreStrength[key]) {
          errors.push(`coreStrength.${key} is required`);
        }
      }
    }
  }
  
  return errors;
}

/**
 * Validate Voice section data
 */
function validateVoiceData(data) {
  const errors = [];
  
  if (data.traits && !Array.isArray(data.traits)) {
    errors.push('traits must be an array');
  }
  
  if (data.tonalAttributes) {
    if (typeof data.tonalAttributes !== 'object') {
      errors.push('tonalAttributes must be an object');
    }
  }
  
  if (data.writingSamples) {
    if (!Array.isArray(data.writingSamples)) {
      errors.push('writingSamples must be an array');
    } else {
      data.writingSamples.forEach((sample, index) => {
        if (!sample.type || !sample.sample) {
          errors.push(`writingSamples[${index}] must have type and sample fields`);
        }
      });
    }
  }
  
  return errors;
}

/**
 * Validate Buckets section data
 */
function validateBucketsData(data) {
  const errors = [];
  
  if (data.contextQuestions) {
    if (typeof data.contextQuestions !== 'object') {
      errors.push('contextQuestions must be an object');
    }
  }
  
  if (data.buckets) {
    if (!Array.isArray(data.buckets)) {
      errors.push('buckets must be an array');
    } else {
      if (data.buckets.length !== 6) {
        errors.push(`Expected 6 buckets, got ${data.buckets.length}`);
      }
      
      data.buckets.forEach((bucket, index) => {
        if (!bucket.number || !bucket.name || !bucket.description) {
          errors.push(`buckets[${index}] must have number, name, and description`);
        }
      });
    }
  }
  
  return errors;
}

/**
 * Main validation function
 * Returns { valid: boolean, errors: string[] }
 */
export function validateJSON(json) {
  let errors = [];
  
  // Check if json is actually an object
  if (typeof json !== 'object' || json === null) {
    return {
      valid: false,
      errors: ['Invalid JSON: not an object']
    };
  }
  
  // Validate wrapper
  errors = errors.concat(validateWrapper(json));
  
  // Validate section data
  if (json.sectionId && json.data) {
    errors = errors.concat(validateSectionData(json.sectionId, json.data));
  }
  
  return {
    valid: errors.length === 0,
    errors: errors
  };
}

/**
 * Validate and return result with warnings
 * Some fields are optional, so we differentiate between errors and warnings
 */
export function validateWithWarnings(json) {
  const validation = validateJSON(json);
  const warnings = [];
  
  // Check for optional but recommended fields
  if (!json.sessionId) {
    warnings.push('sessionId is missing (recommended for tracking)');
  }
  
  if (!json.questions || json.questions.length === 0) {
    warnings.push('questions array is empty (useful for pre-population)');
  }
  
  if (!json.rawText || json.rawText.length < 20) {
    warnings.push('rawText is missing or too short (important fallback)');
  }
  
  return {
    ...validation,
    warnings: warnings
  };
}

/**
 * Quick validation - just check if JSON has basic structure
 * Used for quick checks before saving
 */
export function quickValidate(json) {
  if (typeof json !== 'object' || json === null) {
    return false;
  }
  
  // Must have these minimum fields
  return (
    json.sectionId &&
    json.version &&
    json.data &&
    typeof json.data === 'object'
  );
}