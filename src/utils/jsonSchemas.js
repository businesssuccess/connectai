/**
 * JSON Schemas for Onboarding V2
 * 
 * Defines the structure for all 5 onboarding sections
 * Each section includes:
 * - Universal wrapper (metadata, questions, rawText)
 * - Section-specific data structure
 */

/**
 * Universal wrapper that all sections use
 */
export const UNIVERSAL_WRAPPER = {
  sectionId: '', // 'audience' | 'buyerProfile' | 'superPowers' | 'voice' | 'buckets'
  version: '2.0',
  generatedAt: '', // ISO timestamp
  source: '', // 'ai' | 'manual'
  aiProvider: null, // 'chatgpt' | 'claude' | 'gemini' | 'other' | null
  sessionId: '', // Session identifier
  questions: [], // Array of {number, question, guidance?, userAnswer}
  rawText: '', // Clean text fallback
  data: {} // Section-specific structured data
};

/**
 * Section 1: Audience
 */
export const AUDIENCE_SCHEMA = {
  sectionId: 'audience',
  version: '2.0',
  generatedAt: '',
  source: 'ai',
  aiProvider: null,
  sessionId: '',
  questions: [
    {
      number: 1,
      question: 'Who do you serve? Describe your target audience in detail.',
      guidance: 'Be specific about demographics, psychographics, pain points, and desires.',
      userAnswer: ''
    }
  ],
  rawText: '',
  data: {
    description: '', // Main audience description (2-3 sentences)
    experience: '', // Experience level of audience
    businessStage: '', // Current business stage
    revenue: '', // Revenue range if applicable
    mainPainPoints: [], // Array of strings
    mainDesires: [], // Array of strings
    notFor: '' // Who this is NOT for
  }
};

/**
 * Section 2: Buyer Profile
 */
export const BUYER_PROFILE_SCHEMA = {
  sectionId: 'buyerProfile',
  version: '2.0',
  generatedAt: '',
  source: 'ai',
  aiProvider: null,
  sessionId: '',
  questions: [
    {
      number: 1,
      question: "Who is the 'TOP DOG' Guru in your space that already attracts your ideal audience?",
      userAnswer: ''
    },
    {
      number: 2,
      question: 'In what ways are you SIMILAR to [TOP DOG]?',
      userAnswer: ''
    },
    {
      number: 3,
      question: 'In what ways are you DIFFERENT from [TOP DOG]?',
      userAnswer: ''
    },
    {
      number: 4,
      question: 'Copy and paste sales page copy from [TOP DOG]',
      userAnswer: ''
    },
    {
      number: 5,
      question: 'How does this offer reflect what your services provide?',
      userAnswer: ''
    }
  ],
  rawText: '',
  data: {
    topDog: {
      name: '',
      description: ''
    },
    comparison: {
      similar: [], // Array of strings
      different: [] // Array of strings
    },
    salesCopyAnalysis: {
      originalCopy: '',
      keyMessages: [], // Array of strings
      tone: ''
    },
    offerComparison: {
      similarities: '',
      differences: '',
      approach: ''
    }
  }
};

/**
 * Section 3: Super Powers
 */
export const SUPER_POWERS_SCHEMA = {
  sectionId: 'superPowers',
  version: '2.0',
  generatedAt: '',
  source: 'ai',
  aiProvider: null,
  sessionId: '',
  questions: [
    {
      number: 1,
      question: 'What is your unique superpower?',
      guidance: 'What do you do better than anyone else? What transformation do you create?',
      userAnswer: ''
    }
  ],
  rawText: '',
  data: {
    name: '', // Name of superpower
    tagline: '', // Short tagline
    description: '', // Full description
    coreStrength: {
      what: '',
      how: '',
      why: ''
    },
    transformation: {
      from: '',
      to: ''
    },
    buyerPainItSolves: '',
    buyerDreamItEnables: '',
    vsTopDog: {
      topDogName: '',
      differentiation: ''
    },
    proofPoints: [], // Array of strings
    articulation: {
      elevator: '', // Elevator pitch
      salesCall: '', // Sales call version
      contentHook: '' // Content hook version
    }
  }
};

/**
 * Section 4: Voice
 */
export const VOICE_SCHEMA = {
  sectionId: 'voice',
  version: '2.0',
  generatedAt: '',
  source: 'ai',
  aiProvider: null,
  sessionId: '',
  questions: [
    {
      number: 1,
      question: 'Upload 3 writing samples',
      guidance: 'These should be examples of your actual writing - emails, social posts, blog articles, etc.',
      userAnswer: '[3 samples provided]'
    }
  ],
  rawText: '',
  data: {
    traits: [], // Array of voice traits
    tonalAttributes: {
      formality: '', // 'casual' | 'casual-professional' | 'professional' | 'formal'
      energy: '', // 'low' | 'medium' | 'medium-high' | 'high'
      humor: '', // 'none' | 'subtle' | 'frequent'
      empathy: '', // 'low' | 'medium' | 'high'
      pace: '' // 'slow' | 'medium' | 'quick'
    },
    writingSamples: [
      // {
      //   type: 'email' | 'social' | 'blog',
      //   sample: '',
      //   analysis: ''
      // }
    ],
    vocabulary: {
      favorites: [], // Array of favorite words/phrases
      avoid: [], // Array of words to avoid
      signature: [] // Array of signature phrases
    },
    styleGuide: {
      sentenceLength: '',
      paragraphs: '',
      structure: '',
      punctuation: ''
    },
    aiGuidance: '', // Instructions for AI to mimic this voice
    signature: {
      signOff: '',
      name: ''
    }
  }
};

/**
 * Section 5: Buckets
 */
export const BUCKETS_SCHEMA = {
  sectionId: 'buckets',
  version: '2.0',
  generatedAt: '',
  source: 'ai',
  aiProvider: null,
  sessionId: '',
  questions: [
    {
      number: 1,
      question: "After working with you, what's the END RESULT your clients achieve?",
      userAnswer: ''
    },
    {
      number: 2,
      question: 'What are the BIG PROBLEMS they face trying to get that result on their own?',
      userAnswer: ''
    },
    {
      number: 3,
      question: 'What do YOU actually do to help them get that result?',
      userAnswer: ''
    }
  ],
  rawText: '',
  data: {
    contextQuestions: {
      endResult: '',
      bigProblems: '',
      solutions: ''
    },
    buckets: [
      // {
      //   number: 1,
      //   name: '',
      //   description: '',
      //   rationale: '',
      //   contentPillars: [],
      //   targetEmotions: [],
      //   contentTypes: []
      // }
      // ... 6 buckets total
    ],
    metadata: {
      methodology: 'psychology-based-hybrid',
      orderedBy: 'emotional-urgency',
      generationModel: '',
      contextUsed: {
        audience: false,
        buyerProfile: false,
        superPowers: false,
        voice: false,
        topDog: false,
        endResult: false,
        bigProblems: false,
        solutions: false
      }
    }
  }
};

/**
 * Get schema template for a section
 */
export function getSchemaTemplate(sectionId) {
  switch (sectionId) {
    case 'audience':
      return JSON.parse(JSON.stringify(AUDIENCE_SCHEMA));
    case 'buyerProfile':
      return JSON.parse(JSON.stringify(BUYER_PROFILE_SCHEMA));
    case 'superPowers':
      return JSON.parse(JSON.stringify(SUPER_POWERS_SCHEMA));
    case 'voice':
      return JSON.parse(JSON.stringify(VOICE_SCHEMA));
    case 'buckets':
      return JSON.parse(JSON.stringify(BUCKETS_SCHEMA));
    default:
      throw new Error(`Unknown section: ${sectionId}`);
  }
}

/**
 * Get required fields for a section's data object
 */
export function getRequiredFields(sectionId) {
  switch (sectionId) {
    case 'audience':
      return ['description', 'mainPainPoints', 'mainDesires'];
    case 'buyerProfile':
      return ['topDog', 'comparison'];
    case 'superPowers':
      return ['name', 'description', 'coreStrength'];
    case 'voice':
      return ['traits', 'tonalAttributes', 'writingSamples'];
    case 'buckets':
      return ['contextQuestions', 'buckets'];
    default:
      return [];
  }
}

/**
 * Create a complete JSON object for saving
 */
export function createSectionJSON(sectionId, source, aiProvider, questions, rawText, data, sessionId) {
  const template = getSchemaTemplate(sectionId);
  
  return {
    ...template,
    generatedAt: new Date().toISOString(),
    source: source || 'ai',
    aiProvider: aiProvider || null,
    sessionId: sessionId || null,
    questions: questions || template.questions,
    rawText: rawText || '',
    data: {
      ...template.data,
      ...data
    }
  };
}