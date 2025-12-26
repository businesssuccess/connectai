/**
 * AI Prompt Templates for Onboarding Sections
 * 
 * Each section has prompts optimized for different AI providers
 * Format: Return JSON or structured text for easy parsing
 */

export const AI_PROMPTS = {
  // ===== AUDIENCE SECTION =====
  audience: {
    goal: "Define Your Ideal Audience",
    explanation: "We need to understand who you serve so we can create content that resonates with them.",
    whatWeNeed: [
      "Who are they? (demographics, role, life stage)",
      "What problems do they face?",
      "What transformation do you provide them?"
    ],
    
    // ChatGPT Prompt (conversational, needs structure)
    chatgpt: `Using what you know about me, my business, and who I serve, please help me define my ideal audience.

Please answer these questions based on your knowledge of my work:

1. **Who do I serve?** (Be specific about demographics, role, life stage)
2. **What are their main problems/pain points?** (Top 3-5 challenges they face)
3. **What transformation do I help them achieve?** (What changes for them after working with me?)

Please format your response like this:

**TARGET AUDIENCE:**
[Your answer here - be specific and detailed]

Example format:
"I help busy professionals in their 30s and 40s who are overwhelmed by work demands and family responsibilities, struggling to find balance and feeling burned out. They want to reclaim their time and energy so they can be fully present with their loved ones while still excelling in their careers."

Please write this in a single paragraph that I can copy and use directly.`,

    // Claude Prompt (follows instructions precisely)
    claude: `I need your help defining my ideal audience based on what you know about my business and the people I serve.

Please provide a detailed audience description that answers:
1. Who they are (demographics, role, life stage)
2. What problems/challenges they face
3. What transformation I help them achieve

Format your response as a single, detailed paragraph following this structure:

"I help [specific audience] who are [main situation/challenge], [secondary challenges]. They want to [desired outcome] so they can [deeper benefit/transformation]."

Please base this on your knowledge of my work and keep it conversational and specific. I'll paste this directly into my onboarding, so make it ready to use.`,

    // Gemini Prompt (better with examples)
    gemini: `Based on our previous conversations about my business and who I serve, help me write a clear audience description.

Here's what I need:

**Who I Serve:**
- Demographics/role
- Life stage/situation
- Key characteristics

**Their Problems:**
- Main challenges they face
- Pain points I address
- What they're struggling with

**Transformation I Provide:**
- What changes for them
- End result they want
- How their life improves

Please write this as one cohesive paragraph I can use directly, similar to this example:

"I help busy professionals in their 30s and 40s who are overwhelmed by work demands and family responsibilities, struggling to find balance and feeling burned out. They want to reclaim their time and energy so they can be fully present with their loved ones while still excelling in their careers."

Use what you know about my business to create my version.`
  },

  // ===== BUYER PROFILE SECTION =====
  buyerProfile: {
    goal: "Understand Your Buyer's Journey",
    explanation: "We'll map out how your ideal customer goes from unaware to ready to buy.",
    whatWeNeed: [
      "What triggers them to start looking for a solution?",
      "What do they search for? What questions do they ask?",
      "What stops them from buying?",
      "What makes them say 'yes' and commit?"
    ],
    
    chatgpt: `Based on what you know about my business and customers, help me understand my buyer's journey.

Please answer these questions:

1. **Trigger Event**: What happens that makes them realize they need a solution like mine?
2. **Research Phase**: What do they search for online? What questions do they ask?
3. **Objections**: What stops them from buying? What are their fears or concerns?
4. **Decision Point**: What finally makes them commit and say "yes"?

Please write detailed answers for each, based on your knowledge of my work and target audience.`,

    claude: `I need to map out my buyer's journey. Using what you know about my business and customers, help me understand:

1. **Trigger Event**: What specific situation or realization causes them to start looking for help?
2. **Research Behavior**: What terms do they search? What questions do they ask themselves or Google?
3. **Purchase Barriers**: What makes them hesitate? What objections do they have?
4. **Conversion Moment**: What specific thing tips them from "maybe" to "yes, I'm in"?

Please provide specific, detailed answers for each stage based on your understanding of my business.`,

    gemini: `Help me understand my buyer's journey using what you know about my business.

For each stage, give me specific details:

**AWARENESS (The Trigger)**
- What event or realization starts their search?
- What pain point becomes unbearable?

**RESEARCH (Active Search)**
- What do they Google?
- What questions do they ask?
- Where do they look for answers?

**CONSIDERATION (Evaluating Options)**
- What stops them from buying?
- What objections come up?
- What are they afraid of?

**DECISION (Ready to Commit)**
- What makes them finally say yes?
- What pushes them over the edge?
- What specific outcome do they want?

Be detailed and specific based on my audience.`,

    // Q1: Top Dog Identification
    q1_topDog: {
      goal: "Identify Your Top Dog",
      explanation: "We'll help you find the leading expert who attracts your ideal clients.",
      
      chatgpt: `Here is my audience: {{AUDIENCE_CONTEXT}}
	  
Based on what you know about me, my industry, and who I serve, suggest 3-5 "top dog" experts or brands that successfully attract my ideal audience.

For each, provide:
- Their name
- Why they're successful  
- Who they attract
- How they position themselves

Make it easy for me to choose the best one to study.`,

      claude: `Here is my audience: {{AUDIENCE_CONTEXT}}

Based on what you know about me and my business, I need help identifying the "top dog" in my space - someone who already attracts my ideal clients.

Suggest 3-5 leading experts/brands I should study.

For each person/brand:
- Name
- Their main audience
- What makes them successful
- Their positioning approach

Help me pick the best match for my business.`,

      gemini: `Here is my audience: {{AUDIENCE_CONTEXT}}

		Based on what you know about my business and who I serve, help me identify top experts in my industry who attract my ideal clients.

		Suggest 3-5 options with:
		- Name & background
		- Target audience
		- Success factors
		- Positioning strategy`,
		
		
	// PERPLEXITY VERSION:
	perplexity: `Here is my audience: {{AUDIENCE_CONTEXT}}

	Based on what you know about me, suggest 3-5 "top dog" experts who attract my ideal audience.

	For each:
	- Name
	- Why they're successful
	- Their audience
	- Positioning approach`
		
    },

    // Q2: Compare Similar/Different
    q2_compare: {
      goal: "Compare Yourself to Top Dog",
      explanation: "We'll identify how you're similar and different from your chosen expert.",
      
      chatgpt: `{{AUDIENCE_CONTEXT}}I've identified {{TOP_DOG}} as the top expert who attracts my ideal audience.

Now I need to compare myself to {{TOP_DOG}}.

Please provide TWO sections:

**SIMILAR:**
List 5-7 specific ways I'm similar to {{TOP_DOG}}. Write in first person ("I am...", "I serve...", "I offer...").

Focus on:
- Target audience overlap
- Approach or methodology
- Values or philosophy
- Content style or energy
- Service delivery format
- Price positioning

**DIFFERENT:**
List 5-7 specific ways I'm different from {{TOP_DOG}}. Write in first person ("I am...", "I serve...", "I offer...").

Focus on:
- Target audience specificity
- Unique approach or methodology
- Different values or philosophy
- Content style or brand personality
- Service delivery differences
- Price or accessibility differences

Be specific and authentic to what you know about my business.`,

      claude: `{{AUDIENCE_CONTEXT}}I need to compare myself to {{TOP_DOG}}, who attracts my ideal audience.

Please analyze and provide TWO distinct sections:

**SIMILAR:**
Identify 5-7 ways I'm similar to {{TOP_DOG}}. Write in first person.

Consider:
- Audience overlap (who we both serve)
- Shared methodology or approach
- Similar values or philosophy
- Comparable content or teaching style
- Similar delivery formats
- Overlapping price points

**DIFFERENT:**
Identify 5-7 ways I differ from {{TOP_DOG}}. Write in first person.

Consider:
- More specific audience niche
- Unique methodology or approach  
- Different values or emphasis
- Distinct content style or brand voice
- Different service formats
- Price or accessibility differences

Make each point specific and grounded in what you know about my work.`,

      gemini: `{{AUDIENCE_CONTEXT}}I'm comparing myself to {{TOP_DOG}} to understand my positioning.

Generate TWO sections (write in first person - "I am...", "I serve...", "I offer..."):

**SIMILAR:**
5-7 ways I'm similar to {{TOP_DOG}}:
- Target audience
- Methodology/approach
- Values
- Content style
- Delivery format
- Pricing

**DIFFERENT:**
5-7 ways I'm different from {{TOP_DOG}}:
- More specific niche
- Unique approach
- Different emphasis
- Brand personality
- Service differences
- Accessibility

Be authentic and specific based on what you know about my business.`,

      perplexity: `{{AUDIENCE_CONTEXT}}Compare me to {{TOP_DOG}} who attracts my ideal audience.

Provide TWO sections in first person ("I am...", "I serve..."):

**SIMILAR:**
List 5-7 similarities:
- Audience overlap
- Shared approach
- Similar values
- Content style
- Delivery format
- Price range

**DIFFERENT:**
List 5-7 differences:
- Audience specificity
- Unique methodology
- Different focus
- Brand voice
- Service differences
- Pricing/access

Base this on your knowledge of my business and be specific.`
    },

    // Q3: Find Sales Copy
    q3_salesCopy: {
      goal: "Find Sales Copy",
      explanation: "We'll help you locate sales material from your chosen top dog.",
      
      chatgpt: `{{AUDIENCE_CONTEXT}}I've chosen {{TOP_DOG}} as the expert to study.

Help me find their best sales copy:
1. What specific sales pages should I look at?
2. What lead magnets do they offer?
3. What books/programs are most popular?
4. Where can I find this content? (Give me URLs if possible)

Tell me exactly where to look and what to grab.`,

      claude: `{{AUDIENCE_CONTEXT}}I need to find sales copy from {{TOP_DOG}}.

Please help me locate:
- Their main sales pages (URLs if you know them)
- Popular lead magnets or free offers
- Best-selling books/programs
- Any other compelling sales material

Be specific about where to find these materials.`,

      gemini: `{{AUDIENCE_CONTEXT}}Help me find sales copy from {{TOP_DOG}}.

I need:
- Sales page locations
- Lead magnet examples
- Popular products/programs
- Direct links where possible

Where should I look?`
    },

    // Q4: Offer Description
    q4_offer: {
      goal: "Describe Your Offer",
      explanation: "We'll help you articulate what you sell and how it compares.",
      
      chatgpt: `{{AUDIENCE_CONTEXT}}I'm creating an offer description.

Based on:
- My audience: {{AUDIENCE}}
- Top dog: {{TOP_DOG}}
- Their sales copy: {{SALES_COPY}}

Help me describe my offer in first person ("I am...", "I offer...").

Please provide:

**MY OFFER:**
Describe what I sell/offer in 2-3 sentences.

**SIMILAR TO {{TOP_DOG}}:**
List 2-3 ways my offer is similar to theirs.

**DIFFERENT FROM {{TOP_DOG}}:**
List 3-4 ways my offer is different from theirs.

Focus on:
- Duration/timeframe
- Delivery format (group vs 1-on-1, live vs self-paced)
- Price/accessibility
- Specific audience focus
- Methodology or approach
- Support level

Write in first person and be specific.`,

      claude: `{{AUDIENCE_CONTEXT}}I need to articulate my offer and position it relative to {{TOP_DOG}}.

Context:
- My audience: {{AUDIENCE}}
- Their sales copy: {{SALES_COPY}}

Please help me describe:

**WHAT I OFFER:**
2-3 sentences describing my core offer/service (in first person).

**SIMILARITIES:**
2-3 ways my offer resembles {{TOP_DOG}}'s approach.

**DIFFERENCES:**
3-4 specific ways my offer differs:
- Program length
- Delivery method
- Pricing
- Audience specificity
- Approach
- Support structure

Be specific and write in first person.`,

      gemini: `{{AUDIENCE_CONTEXT}}Describe my offer relative to {{TOP_DOG}}.

Given:
- Audience: {{AUDIENCE}}
- Their approach: {{SALES_COPY}}

Write in first person:

**MY OFFER:**
Brief description (2-3 sentences)

**SIMILAR:**
- Promise/transformation
- Format elements
- Approach

**DIFFERENT:**
- Duration (8 weeks vs 3 days)
- Format (intimate vs large group)
- Price point
- Specific focus
- Methodology
- Support level

Make it authentic to my business.`,

      perplexity: `{{AUDIENCE_CONTEXT}}Help me describe my offer.

Context:
- Audience: {{AUDIENCE}}
- Top dog: {{TOP_DOG}}
- Their copy: {{SALES_COPY}}

In first person:

**OFFER:**
What I sell (2-3 sentences)

**SIMILAR:**
Shared elements with {{TOP_DOG}}

**DIFFERENT:**
My unique aspects:
- Timeframe
- Format
- Price
- Focus
- Method
- Support

Be specific.`
    }
  },

  // ===== SUPER POWERS SECTION =====
  superPowers: {
    goal: "Identify Your Unique Strengths",
    explanation: "What makes you different? We'll capture your unique expertise and approach.",
    whatWeNeed: [
      "What's your unique background or experience?",
      "What do you see that others miss?",
      "What's your signature approach or methodology?",
      "What results do you consistently deliver?"
    ],
    
    chatgpt: `Using what you know about me and my work, help me identify my unique strengths and differentiators.

Please answer:

1. **Unique Background**: What experiences or credentials set me apart?
2. **Special Insight**: What do I see or understand that others in my field often miss?
3. **Signature Method**: Do I have a specific approach, framework, or process that's uniquely mine?
4. **Proven Results**: What outcomes do I consistently deliver for clients?

Be specific about what makes me different from others in my space.`,

    claude: `I need to articulate what makes me uniquely qualified and different. Based on your knowledge of my work, help me identify:

1. **Distinctive Background**: What combination of experiences, training, or credentials do I bring that's unusual or valuable?
2. **Unique Perspective**: What insights do I have that others might overlook? What do I "get" about my audience that others don't?
3. **Proprietary Approach**: Is there a specific method, framework, or process I use that's distinctly mine?
4. **Track Record**: What specific results or transformations have I delivered consistently?

Please be detailed and specific - this should feel true to my actual strengths.`,

    gemini: `Based on our conversations, help me articulate what makes me uniquely qualified to help my audience.

**BACKGROUND & CREDENTIALS**
- What experiences do I have that are relevant?
- What's unusual or valuable about my background?
- What qualifies me specifically for this work?

**UNIQUE INSIGHTS**
- What do I understand about my audience that others miss?
- What perspective do I bring?
- What do I "see" that others don't?

**METHODOLOGY**
- Do I have a specific process or framework?
- What's my signature approach?
- How is my method different?

**PROVEN RESULTS**
- What outcomes do I deliver?
- What transformations have I created?
- What's my track record?

Be specific and make it sound like me.`
  },

  // ===== VOICE SECTION =====
  voice: {
    goal: "Define Your Brand Voice",
    explanation: "How do you want to sound? We'll capture your unique communication style.",
    whatWeNeed: [
      "How would you describe your personality in 3-5 words?",
      "What tone do you want to avoid?",
      "Are there any phrases or words you love/hate?",
      "How formal or casual should your content be?"
    ],
    
    chatgpt: `Based on how I communicate and my personality, help me define my brand voice.

Please answer:

1. **Personality Traits**: How would you describe my communication style in 3-5 adjectives?
2. **Tone to Avoid**: What tones or styles would feel inauthentic for me?
3. **Signature Language**: Are there specific words, phrases, or expressions that feel "me"?
4. **Formality Level**: On a scale of "very casual" to "highly professional," where do I naturally land?
5. **Examples**: Can you give me 2-3 examples of how I might start an email or social post?

Make this sound like how I actually communicate.`,

    claude: `I need to document my natural brand voice. Based on our conversations and how I communicate, help me define:

1. **Core Personality**: 3-5 words that capture my communication style
2. **Avoid These Tones**: What would sound fake or wrong coming from me?
3. **Signature Phrases**: Are there specific expressions or words I use often that feel authentically "me"?
4. **Formality Spectrum**: Where do I land between casual/conversational and formal/professional?
5. **Voice Examples**: Write 2-3 sample opening lines (email or social post) that sound like me

Be specific and make sure this actually reflects how I communicate.`,

    gemini: `Using what you know about my communication style, help me define my brand voice.

**PERSONALITY DESCRIPTORS**
- 3-5 adjectives that describe how I communicate
- What makes my style distinctive?

**TONE GUIDELINES**
- What should I sound like?
- What should I avoid sounding like?
- What would feel inauthentic?

**LANGUAGE PATTERNS**
- Favorite words or phrases I use
- Things I'd never say
- How formal vs casual am I?

**EXAMPLES**
- Write 2-3 opening lines that sound like me
- Show how I'd naturally start an email or post
- Make it feel authentic to my voice

Base this on how I actually write and talk.`
  },

  // ===== SUPERPOWER SECTION =====
  superPower: {
    goal: "Discover Your Superpowers",
    explanation: "We'll identify what makes you uniquely valuable to your audience - both what you see and what you might not realize about yourself.",
    whatWeNeed: [
      "What transformation do you create?",
      "What comes naturally to you that's hard for others?",
      "Your unique gifts that align with audience needs"
    ],

    // Q1: Transformation Question AI Helper
    transformation: {
      chatgpt: `{{AUDIENCE_CONTEXT}}Based on what you know about me and how I serve my audience, help me describe the transformation I create.

If someone worked with me for 6 months, what would be different about them? Not just results (more clients, more revenue) - but who they'd BECOME.

Help me articulate:
- What they'd feel differently
- How they'd show up differently  
- What they'd stop doing or start believing

{{TOP_DOG_CONTEXT}}Please write this as a transformation description I can use directly. Make it specific to MY approach and my audience's needs.`,

      claude: `{{AUDIENCE_CONTEXT}}I need help articulating the transformation I create for my clients.

For context: If someone worked with me for 6 months, they'd experience both external results and internal shifts.

Based on your knowledge of my work, help me describe:
1. The internal transformation (how they feel, what they believe)
2. The external changes (how they show up, what they do differently)
3. What makes this transformation unique to MY approach

{{TOP_DOG_CONTEXT}}Format this as a paragraph I can copy directly - specific, authentic, focused on transformation not just tactics.`,

      gemini: `{{AUDIENCE_CONTEXT}}Help me describe the 6-month transformation my clients experience.

What I need:
- Internal shifts (feelings, beliefs, identity)
- External changes (behavior, results, presence)
- What's unique about MY approach

{{TOP_DOG_CONTEXT}}Base this on what you know about my work and audience. Write it in a single, detailed paragraph I can use as-is.`
    },

    // Q2: Proof Story AI Helper  
    proof: {
      chatgpt: `I need help identifying my superpower through a client success story.

Think about patterns in how I help people:
- The way I explain complex concepts
- Questions I ask that create breakthroughs
- How I reframe their challenges
- The safe space I create
- Systems or frameworks I provide

Based on what you know about my work, what do you think I specifically do that makes the biggest difference for my clients?

Help me see the pattern - what's my unique way of creating transformation?`,

      claude: `I'm trying to identify what I uniquely bring that creates client breakthroughs.

From what you know about my approach, help me see:
1. What I do that's different from typical coaching/teaching
2. How I show up that creates safety or insight
3. The gift I bring that might feel "ordinary" to me but is powerful for clients

Please share what you observe about my unique approach, based on our conversations and what you know about my work.`,

      gemini: `Help me discover my superpower through understanding my client impact.

What do I specifically do or bring that unlocks success for my clients?

Consider:
- My communication style
- My frameworks or systems
- How I reframe problems
- The space I hold
- My unique perspective

Based on what you know, what's my signature way of creating transformation?`
    },

    // Q3: Natural Gifts AI Helper
    naturalGifts: {
      chatgpt: `{{AUDIENCE_CONTEXT}}Help me identify what comes naturally to me that others find difficult.

Looking at my audience's needs and my approach, what gifts might I have that I take for granted?

Consider:
- Ways of thinking (seeing patterns, making connections)
- Ways of communicating (making complex simple, creating safety)
- Ways of being (staying calm, holding space, energizing)
- Skills that feel effortless to me

{{TOP_DOG_CONTEXT}}What do you notice about my natural abilities based on how I've described my work and approach?`,

      claude: `{{AUDIENCE_CONTEXT}}I'm trying to see my natural gifts more clearly - things that feel easy to me but might be hard for others.

Based on what you know about my work and approach, what do you observe?

Look for:
- How I think differently
- How I communicate or explain things
- How I create space or energy
- What feels effortless but is actually exceptional

{{TOP_DOG_CONTEXT}}Please share your observations about my natural strengths, especially ones I might not realize are unique.`,

      gemini: `{{AUDIENCE_CONTEXT}}Help me discover my natural gifts - abilities that feel ordinary to me but are actually exceptional.

From what you know about my work:
- What ways of thinking set me apart?
- What communication strengths do I have?
- What energy or presence do I bring?
- What skills feel effortless to me?

{{TOP_DOG_CONTEXT}}Please point out the gifts you notice, especially ones I might undervalue.`
    },

    // Q4: Blind Spot Discovery (AI generates, user validates)
    blindSpots: {
      chatgpt: `{{AUDIENCE_CONTEXT}}{{TRANSFORMATION_CONTEXT}}{{PROOF_CONTEXT}}{{GIFTS_CONTEXT}}

Based on everything I've shared about my audience, approach, and the transformation I create, I need you to identify 3 potential "blind spot" superpowers - things I'm exceptional at but might not recognize as unique.

For each blind spot superpower, provide:

1. **Name** (3-5 words)
2. **Evidence** (what from my answers or positioning reveals this)
3. **Why It Matters** (how it addresses my audience's specific needs)

Format each like this:

**[Superpower Name]**
Evidence: [What you observed in my answers]
Why it matters: [Connection to my audience's pain/desire]

Please identify 3 blind spot superpowers I should consider.`,

      claude: `{{AUDIENCE_CONTEXT}}{{TRANSFORMATION_CONTEXT}}{{PROOF_CONTEXT}}{{GIFTS_CONTEXT}}

I need you to surface blind spot superpowers - exceptional abilities I have that I might not see as special.

Based on:
- My audience and their needs
- The transformation I described
- My client success patterns  
- My natural gifts

Identify 3 blind spot superpowers using this format:

**[Name]**
Evidence: [Specific observations from my answers]
Why it matters: [How it serves my audience]

Focus on abilities that:
- I might take for granted
- Others would find exceptional
- Directly address my audience's needs`,

      gemini: `{{AUDIENCE_CONTEXT}}{{TRANSFORMATION_CONTEXT}}{{PROOF_CONTEXT}}{{GIFTS_CONTEXT}}

Discover my blind spot superpowers - things I'm uniquely good at but may not realize.

Analyze:
- My audience's specific challenges
- My transformation approach
- My success patterns
- My stated natural gifts

Identify 3 blind spots in this format:

**[Superpower Name]**  
Evidence: [From my answers/positioning]
Why it matters: [Audience alignment]

Look for abilities I downplay or haven't named as strengths.`
    }
  },

  // ===== BUCKETS SECTION =====
  buckets: {
    goal: "Identify Your Content Themes",
    explanation: "We'll organize your expertise into 6 core problem areas (buckets) that your content will address.",
    whatWeNeed: [
      "What are the main problem categories your audience faces?",
      "What topics do you want to be known for?",
      "What questions do people ask you repeatedly?",
      "What areas of expertise do you want to showcase?"
    ],
    
    chatgpt: `Based on my expertise and what my audience needs, help me identify 6 core content themes (we call them "buckets").

These should be:
- Specific problem areas my audience faces
- Topics I want to be known for
- Areas where I have deep expertise
- Things people ask me about repeatedly

For each bucket, provide:
1. **Bucket Name**: 2-4 words (e.g., "Time Management," "Work-Life Balance")
2. **Description**: 1-2 sentences explaining what this bucket covers

Please suggest 6 buckets based on your knowledge of my work and audience.`,

    claude: `I need to organize my expertise into 6 content themes. Based on what you know about my work and my audience's needs, suggest 6 "buckets" that represent:

- Core problem categories my audience faces
- Topics I should create content about
- Areas of my expertise to showcase
- Questions I get asked frequently

For each bucket:
**Name**: [2-4 word label]
**Description**: [1-2 sentences explaining the problem area and what solutions I provide]

Make these specific to my business and audience.`,

    gemini: `Help me identify 6 core content themes based on my expertise and my audience's needs.

For each theme/bucket:

**BUCKET NAME**: [Short, clear label]
**COVERS**: [What problems/topics does this include?]
**WHY IT MATTERS**: [Why is this important for my audience?]

Guidelines:
- Make them specific to my business
- Focus on problems my audience actually has
- Cover different aspects of my expertise
- Be areas I want to create content about

Suggest 6 buckets that make sense for my business.`
  },

  // ===== VOICE SECTION =====
  voice: {
    // Q1: Reader Feeling
    readerFeeling: {
      goal: "Identify Desired Reader Feeling",
      explanation: "Based on your SuperPowers and audience, identify the emotional response you should create.",
      
      chatgpt: `{{AUDIENCE_CONTEXT}}{{SUPERPOWER_CONTEXT}}

Based on my SuperPowers and who I serve, what feeling should I create in my readers?

Consider:
- The transformation I provide
- My core superpower approach
- My audience's current emotional state
- The shift I help them make

Suggest 2-3 specific feelings (like "calm and clear" or "inspired and motivated") that align with my work.

Write in first person as if I'm describing it: "I want them to feel..."`,

      claude: `{{AUDIENCE_CONTEXT}}{{SUPERPOWER_CONTEXT}}

Help me identify the emotional response I should create in my content.

Given:
- My audience's pains and desires
- My SuperPower approach
- The transformation I provide

What 2-3 feelings should my readers experience?

Format as: "I want them to feel [feeling 1], [feeling 2], and [feeling 3]"`,

      gemini: `{{AUDIENCE_CONTEXT}}{{SUPERPOWER_CONTEXT}}

Based on my work, what feeling should I create in readers?

Consider my SuperPower and transformation approach.

Suggest 2-3 specific feelings that align with my work.`,

      perplexity: `{{AUDIENCE_CONTEXT}}{{SUPERPOWER_CONTEXT}}

What emotional response should I create in my readers?

Suggest feelings that fit my approach.`
    },

    // Q2: Voice Personality
    personality: {
      goal: "Identify Voice Personality",
      explanation: "Based on your SuperPowers, identify your natural communication style.",
      
      chatgpt: `{{AUDIENCE_CONTEXT}}{{SUPERPOWER_CONTEXT}}

Based on my SuperPowers and how I work with clients, what's my natural communication style?

Consider:
- My core superpower approach
- How I help people (gentle vs direct, analytical vs emotional)
- My audience's needs

Choose from these or suggest your own:
- Warm and encouraging
- Direct and challenging
- Thoughtful and analytical
- Playful and energetic
- Calm and reassuring

Explain why this fits my approach and write it in first person.`,

      claude: `{{AUDIENCE_CONTEXT}}{{SUPERPOWER_CONTEXT}}

Help me identify my communication personality.

Based on my SuperPower approach and audience needs, what's my natural style?

Options: Warm / Direct / Thoughtful / Playful / Calm

Write as: "My style is [personality] because [reason]"`,

      gemini: `{{AUDIENCE_CONTEXT}}{{SUPERPOWER_CONTEXT}}

What communication style fits my SuperPower approach?

Options: Warm, Direct, Thoughtful, Playful, Calm

Choose and explain.`,

      perplexity: `{{SUPERPOWER_CONTEXT}}

Based on my SuperPower, what's my voice personality?

Suggest one: Warm / Direct / Thoughtful / Playful / Calm`
    },

    // Q3: Energy & Rhythm (Sample-based)
    energyRhythm: {
      goal: "Analyze Energy & Rhythm from Samples",
      explanation: "Extract sentence patterns and energy from your writing samples.",
      
      chatgpt: `Analyze these writing samples to identify my sentence rhythm and energy level:

{{SAMPLES}}

What patterns do you see in:
- Sentence length (short/medium/long/varied)
- Sentence structure (simple/complex/mixed)
- Energy level (high energy/calm confidence/moderate)
- Flow (punchy/conversational/flowing)

Describe my natural rhythm in 1-2 sentences, written in first person.

Example: "I use a mix of short punchy sentences and longer flowing thoughts with calm confidence"`,

      claude: `Analyze my writing samples for sentence patterns:

{{SAMPLES}}

Extract:
- Typical sentence length
- Rhythm pattern
- Energy level

Describe in first person format.`,

      gemini: `From these samples:

{{SAMPLES}}

What's my sentence rhythm and energy?`,

      perplexity: `Analyze sentence patterns:

{{SAMPLES}}

Describe my rhythm and energy.`
    },

    // Q4: Common Phrases (Sample extraction)
    commonPhrases: {
      goal: "Extract Common Phrases",
      explanation: "Identify repeated phrases from your writing samples.",
      
      chatgpt: `Extract 5-10 phrases or expressions I use repeatedly in these writing samples:

{{SAMPLES}}

Look for:
- Repeated expressions
- Signature phrases
- Common transitions
- Distinctive word choices

List them separated by " · " like this:
"phrase 1 · phrase 2 · phrase 3"`,

      claude: `From these samples:

{{SAMPLES}}

Extract 5-10 phrases I use often.

Format: "phrase 1 · phrase 2 · phrase 3"`,

      gemini: `Identify repeated phrases:

{{SAMPLES}}

List 5-10 common phrases.`,

      perplexity: `Extract signature phrases:

{{SAMPLES}}

List with " · " separator.`
    },

    // Q5: Metaphor Preference (Sample extraction)
    metaphors: {
      goal: "Identify Metaphor Themes",
      explanation: "Extract metaphor and analogy patterns from samples.",
      
      chatgpt: `Analyze these samples to identify my metaphor themes:

{{SAMPLES}}

What types of comparisons or analogies do I naturally use?

Look for patterns like:
- Building/construction metaphors
- Journey/path metaphors
- Nature/organic metaphors
- Technical/systems metaphors
- Transformation metaphors

List 2-4 metaphor themes I use, separated by " · "

Example: "LEGO pieces and building · journeys and paths · invisible connections"`,

      claude: `From these samples:

{{SAMPLES}}

What metaphor themes do I use?

List 2-4 themes with " · " separator.`,

      gemini: `Identify metaphor patterns:

{{SAMPLES}}

What comparisons do I use?`,

      perplexity: `Extract metaphor themes:

{{SAMPLES}}

List 2-4 patterns.`
    },

    // Q6: Formality Level (Sample analysis)
    formality: {
      goal: "Analyze Formality Level",
      explanation: "Determine formality from writing samples.",
      
      chatgpt: `Analyze the formality level in these samples:

{{SAMPLES}}

How formal or casual is my writing?

Options:
- Casual (like talking to a friend)
- Professional (like a colleague)
- Professional but warm (mix of both)
- Formal (expert authority)

Choose one and explain why it fits.

Write as: "My formality level is [choice] because [reason]"`,

      claude: `From these samples:

{{SAMPLES}}

What's my formality level?

Casual / Professional / Professional-but-warm / Formal

Explain choice.`,

      gemini: `Analyze formality:

{{SAMPLES}}

Choose level and explain.`,

      perplexity: `Formality level:

{{SAMPLES}}

Identify and explain.`
    },

    // Q7: Humor & Edge (Sample detection)
    humor: {
      goal: "Identify Humor Style",
      explanation: "Detect humor and edge tolerance from samples.",
      
      chatgpt: `Analyze humor and edge in these samples:

{{SAMPLES}}

Do I use:
- Playful and witty humor
- Subtle relatable humor
- Straightforward (no jokes)
- Sarcastic with edge

Describe my approach to humor and how I use it (or don't).

Write in first person.`,

      claude: `From these samples:

{{SAMPLES}}

What's my humor style?

Describe in first person.`,

      gemini: `Identify humor approach:

{{SAMPLES}}

How do I use humor?`,

      perplexity: `Humor style:

{{SAMPLES}}

Describe approach.`
    },

    // Q8: Storytelling (Sample analysis)
    storytelling: {
      goal: "Identify Storytelling Style",
      explanation: "Extract storytelling approach from samples.",
      
      chatgpt: `Analyze storytelling in these samples:

{{SAMPLES}}

How do I use stories or examples?

- Do I lead with stories or principles?
- Are stories long or brief?
- Personal stories or client examples?
- Or do I skip stories and go straight to advice?

Describe my storytelling approach in first person.

Example: "I use brief personal examples to illustrate principles, not long stories"`,

      claude: `From these samples:

{{SAMPLES}}

What's my storytelling style?

Describe in first person.`,

      gemini: `Analyze storytelling:

{{SAMPLES}}

How do I use examples?`,

      perplexity: `Storytelling approach:

{{SAMPLES}}

Describe style.`
    },

    // Q9: Vulnerability (Sample analysis)
    vulnerability: {
      goal: "Analyze Vulnerability Level",
      explanation: "Determine how personal the writing gets.",
      
      chatgpt: `Analyze personal disclosure in these samples:

{{SAMPLES}}

How personal or vulnerable do I get?

- Very personal and vulnerable
- Honest but not oversharing
- Professional with minimal personal
- Completely professional only

Choose one and explain.

Write as: "My vulnerability level is [choice] because [reason]"`,

      claude: `From these samples:

{{SAMPLES}}

How personal do I get?

Analyze and explain.`,

      gemini: `Personal disclosure:

{{SAMPLES}}

What's my vulnerability level?`,

      perplexity: `Vulnerability analysis:

{{SAMPLES}}

Describe level.`
    },

    // Q10: Reassurance Line (SuperPower-based)
    reassurance: {
      goal: "Suggest Reassurance Line",
      explanation: "Based on SuperPowers, suggest a reassuring message.",
      
      chatgpt: `{{AUDIENCE_CONTEXT}}{{SUPERPOWER_CONTEXT}}

Based on my SuperPowers and audience, suggest a 10-second reassurance message I could give to a struggling ideal client.

Consider:
- Their main pain and what they struggle with
- My core superpower and how I help
- The reframe I naturally provide

Write it as something I would actually say, in first person, under 20 words.

Example: "You're not behind - your business just needs the pieces connected in the right order"`,

      claude: `{{SUPERPOWER_CONTEXT}}{{AUDIENCE_CONTEXT}}

Based on my approach and audience pain, suggest a 10-second reassurance message.

Under 20 words, first person, authentic to my style.`,

      gemini: `{{SUPERPOWER_CONTEXT}}

Based on my SuperPower, what reassuring message fits my approach?

10 seconds, first person.`,

      perplexity: `{{SUPERPOWER_CONTEXT}}

Suggest reassurance message based on my approach.`
    }
  },

  // ===== PART 5: MARKETING BUCKETS =====
  buckets: {
    // Q1: End Result
    endResult: {
      goal: "Define End Result",
      explanation: "What's the ultimate end result you help clients achieve?",
      
      chatgpt: `{{AUDIENCE_CONTEXT}}{{SUPERPOWER_CONTEXT}}{{BUYER_PROFILE_CONTEXT}}

Based on my SuperPowers and the transformation I provide, help me define the ultimate end result my clients achieve after working with me.

REQUIREMENTS:
- Focus on the TRANSFORMATION, not the process
- Be specific and tangible
- Include both practical and emotional outcomes
- Should take 1-2 sentences maximum
- Use language that feels natural to me

EXAMPLES:
❌ BAD: "They achieve success and growth"
✅ GOOD: "A sustainable, aligned business that consistently attracts ideal clients without burnout or guesswork"

❌ BAD: "They get results"
✅ GOOD: "Clarity, confidence, and a business model that feels natural and produces predictable income"

Generate a specific end result statement for me now.`,

      claude: `{{SUPERPOWER_CONTEXT}}{{AUDIENCE_CONTEXT}}{{BUYER_PROFILE_CONTEXT}}

What's the ultimate end result I help clients achieve?

Based on my transformation, suggest:
- Specific outcome
- Both practical + emotional
- 1-2 sentences
- Natural language

Give me something copy-paste ready.`,

      gemini: `{{SUPERPOWER_CONTEXT}}{{BUYER_PROFILE_CONTEXT}}

Ultimate end result my clients achieve?

Transformation-focused, specific, 1-2 sentences.`,

      perplexity: `{{SUPERPOWER_CONTEXT}}

End result I create for clients?`
    },

    // Q2: Big Problems
    bigProblems: {
      goal: "Identify Big Problems",
      explanation: "What big problems do they face trying to achieve this themselves?",
      
      chatgpt: `{{AUDIENCE_CONTEXT}}{{BUYER_PROFILE_CONTEXT}}

Based on my Buyer Profile and audience, help me identify the big problems they face trying to achieve the end result on their own.

REQUIREMENTS:
- Focus on real obstacles that STOP them
- Include both practical and emotional blocks
- Be specific to their situation
- Mention 3-5 key problems
- Connect to their identity and psychology

EXAMPLES:
❌ BAD: "They don't know what to do"
✅ GOOD: "Unclear positioning that makes every marketing decision paralyzing, offers that don't convert because they weren't tested first, inconsistent leads from following conflicting advice, overwhelm from trying to do everything at once"

❌ BAD: "They lack confidence"
✅ GOOD: "Deep self-doubt about their legitimacy as a coach, imposter syndrome that stops them from charging what they're worth, fear of visibility keeping them invisible, paralysis from comparing themselves to established experts"

Generate specific big problems for my audience now.`,

      claude: `{{BUYER_PROFILE_CONTEXT}}{{AUDIENCE_CONTEXT}}

What are the BIG problems my audience faces trying to achieve the result themselves?

Include:
- Practical obstacles
- Emotional blocks
- Identity conflicts
- 3-5 specific problems

Make it real and grounded.`,

      gemini: `{{BUYER_PROFILE_CONTEXT}}

Big problems they face doing it themselves?

3-5 specific obstacles - practical + emotional.`,

      perplexity: `{{BUYER_PROFILE_CONTEXT}}

Main problems stopping them?`
    },

    // Q3: Solutions
    solutions: {
      goal: "Define Your Approach",
      explanation: "What do you do to help them reach this end result?",
      
      chatgpt: `{{SUPERPOWER_CONTEXT}}{{AUDIENCE_CONTEXT}}

Based on my SuperPowers and approach, help me articulate what I actually DO to help clients reach the end result.

REQUIREMENTS:
- Focus on YOUR specific methodology
- Be concrete about your approach
- Mention 3-5 key things you do
- Connect to your SuperPower
- Show what makes your help effective

EXAMPLES:
❌ BAD: "I coach them and help them grow"
✅ GOOD: "Help them test offers with simple validation before building anything, connect their existing pieces (skills, audience, content) in the right order for momentum, provide clear positioning frameworks so they stop sounding like everyone else, teach them to read market signals instead of guessing"

❌ BAD: "I give them strategies and support"
✅ GOOD: "Show them how to leverage their natural gifts they've been overlooking, create simple systems that feel aligned not forced, guide them to make decisions from clarity not overwhelm, help them see patterns in their client results they couldn't see before"

Generate specific things I do to help, based on my SuperPowers.`,

      claude: `{{SUPERPOWER_CONTEXT}}{{AUDIENCE_CONTEXT}}

What do I actually DO to help them reach the end result?

Based on my SuperPowers:
- My specific methodology
- 3-5 concrete things
- What makes it effective

Be specific and authentic.`,

      gemini: `{{SUPERPOWER_CONTEXT}}

What I do to help them?

3-5 specific approaches based on my SuperPower.`,

      perplexity: `{{SUPERPOWER_CONTEXT}}

My approach to help?`
    },

    // Holistic Refinement
    holisticRefinement: {
      goal: "Refine All 6 Buckets",
      explanation: "Review all buckets for overlaps, urgency, and clarity",
      
      chatgpt: `CURRENT BUCKETS:

{{ALL_BUCKETS}}

---

MY BUSINESS CONTEXT:

**Audience:**
{{AUDIENCE_CONTEXT}}

**End Result I Help Them Achieve:**
{{END_RESULT}}

**Big Problems They Face:**
{{BIG_PROBLEMS}}

**What I Do to Help:**
{{SOLUTIONS}}

**My SuperPowers:**
{{SUPERPOWER_CONTEXT}}

**My Buyer Profile:**
{{BUYER_PROFILE_CONTEXT}}

---

TASK:
Review these 6 marketing buckets and refine them for:

1. **Eliminate Overlaps**: Ensure each bucket is completely distinct
2. **Emotional Urgency**: Order by what hurts most → what blocks action → daily friction → identity conflicts → early steps → future aspirations
3. **Psychological Depth**: Each should address a real internal conflict or identity stake
4. **Clarity**: Names should be immediately clear and memorable
5. **Business Alignment**: Connect to my actual transformation and approach
6. **Authenticity**: Should feel like MY voice and MY methodology

RETURN FORMAT:

Return EXACTLY in this format (copy this structure):

Bucket 1: [refined name]
Description: [refined 2-3 sentence description]
Rationale: [refined 1-2 sentence psychological rationale]

Bucket 2: [refined name]
Description: [refined 2-3 sentence description]
Rationale: [refined 1-2 sentence psychological rationale]

Bucket 3: [refined name]
Description: [refined 2-3 sentence description]
Rationale: [refined 1-2 sentence psychological rationale]

Bucket 4: [refined name]
Description: [refined 2-3 sentence description]
Rationale: [refined 1-2 sentence psychological rationale]

Bucket 5: [refined name]
Description: [refined 2-3 sentence description]
Rationale: [refined 1-2 sentence psychological rationale]

Bucket 6: [refined name]
Description: [refined 2-3 sentence description]
Rationale: [refined 1-2 sentence psychological rationale]

IMPORTANT: Return ONLY this format. No extra commentary before or after. I will copy/paste this directly back into my system.`,

      claude: `Review these 6 buckets:

{{ALL_BUCKETS}}

Context:
- Audience: {{AUDIENCE_CONTEXT}}
- End Result: {{END_RESULT}}
- Big Problems: {{BIG_PROBLEMS}}
- My Approach: {{SOLUTIONS}}
- SuperPowers: {{SUPERPOWER_CONTEXT}}

Refine for:
- No overlaps
- Emotional urgency order
- Psychological depth
- Clarity

Return format:

Bucket 1: [name]
Description: [description]
Rationale: [rationale]

(Continue for all 6)`,

      gemini: `Refine these buckets:

{{ALL_BUCKETS}}

Check for overlaps, urgency, clarity.

Format:
Bucket 1: [name]
Description: [description]
Rationale: [rationale]

All 6.`,

      perplexity: `Refine buckets:

{{ALL_BUCKETS}}

Return structured format for all 6.`
    },

    // Individual Bucket Alternative
    alternative: {
      goal: "Generate Alternative Bucket",
      explanation: "Get a different bucket suggestion",
      
      chatgpt: `{{AUDIENCE_CONTEXT}}{{SUPERPOWER_CONTEXT}}

I need an alternative marketing bucket.

CURRENT BUCKET:
{{CURRENT_BUCKET}}

OTHER BUCKETS I HAVE:
{{ALL_BUCKETS}}

TASK: Generate ONE alternative bucket that:
1. Is distinct from the current bucket and all other buckets
2. Stays within my zone of genius
3. Addresses a different aspect of buyer journey or pain points
4. Complements the other buckets without duplication

OUTPUT FORMAT:
Name: [2-4 word bucket name]
Description: [1-2 sentence description of what this bucket covers]

REQUIREMENTS:
- Name must be clear and specific
- Description must explain purpose and value
- Must be different from existing buckets
- Must align with my SuperPowers and audience needs

Generate the alternative bucket now.`,

      claude: `{{SUPERPOWER_CONTEXT}}{{AUDIENCE_CONTEXT}}

Current bucket: {{CURRENT_BUCKET}}
Other buckets: {{ALL_BUCKETS}}

Generate ONE different bucket:
- Distinct from above
- Within my expertise
- Different journey stage/pain

Format:
Name: [name]
Description: [description]`,

      gemini: `{{SUPERPOWER_CONTEXT}}

Current: {{CURRENT_BUCKET}}
Others: {{ALL_BUCKETS}}

Alternative bucket?

Name + Description`,

      perplexity: `Alternative for: {{CURRENT_BUCKET}}

Given: {{ALL_BUCKETS}}`
    }
  }
};

/**
 * Get AI provider URLs for opening in new window
 */
export const AI_PROVIDER_URLS = {
  chatgpt: 'https://chat.openai.com/',
  claude: 'https://claude.ai/',
  gemini: 'https://gemini.google.com/',
  other: '' // User will need to navigate manually
};

/**
 * Get prompt for specific section and AI provider
 * Supports nested sections (e.g., 'buyerProfile.q1_topDog')
 * and template variable replacement
 */
export function getPrompt(section, provider = 'chatgpt', vars = {}) {
  // Handle nested section keys (e.g., 'buyerProfile.q1_topDog')
  const parts = section.split('.');
  let config = AI_PROMPTS;
  
  for (const part of parts) {
    config = config[part];
    if (!config) {
      console.error(`Section not found: ${section}`);
      return '';
    }
  }
  
  // Get the prompt for the provider
  let prompt = config[provider] || config.chatgpt || '';
  
  console.log('=== GETPROMPT DEBUG ===');
  console.log('Section:', section);
  console.log('Variables provided:', Object.keys(vars));
  
  // Handle audience context - if exists, add it; if not, remove placeholder
  if (vars.audienceAnswer && vars.audienceAnswer.trim()) {
    const audienceContext = `I serve this audience:\n\n${vars.audienceAnswer}\n\n`;
    prompt = prompt.replace(/\{\{AUDIENCE_CONTEXT\}\}/g, audienceContext);
    console.log('✅ Added audience context');
  } else {
    prompt = prompt.replace(/\{\{AUDIENCE_CONTEXT\}\}/g, '');
    console.log('ℹ️ No audience data');
  }
  
  // Handle top dog context (for SuperPower section)
  if (vars.topDogName && vars.topDogDifferent) {
    const topDogContext = `For context: My audience struggles with the same challenges as ${vars.topDogName}'s audience, but I approach it differently:\n\n${vars.topDogDifferent}\n\n`;
    prompt = prompt.replace(/\{\{TOP_DOG_CONTEXT\}\}/g, topDogContext);
    console.log('✅ Added top dog context');
  } else if (vars.topDogName) {
    const topDogContext = `For context: I position myself in contrast to ${vars.topDogName}.\n\n`;
    prompt = prompt.replace(/\{\{TOP_DOG_CONTEXT\}\}/g, topDogContext);
    console.log('✅ Added basic top dog context');
  } else {
    prompt = prompt.replace(/\{\{TOP_DOG_CONTEXT\}\}/g, '');
  }
  
  // Handle transformation context (from Q1 answer)
  if (vars.transformationAnswer) {
    const transformationContext = `The transformation I create:\n${vars.transformationAnswer}\n\n`;
    prompt = prompt.replace(/\{\{TRANSFORMATION_CONTEXT\}\}/g, transformationContext);
    console.log('✅ Added transformation context');
  } else {
    prompt = prompt.replace(/\{\{TRANSFORMATION_CONTEXT\}\}/g, '');
  }
  
  // Handle proof context (from Q2 answer)
  if (vars.proofAnswer) {
    const proofContext = `My client success pattern:\n${vars.proofAnswer}\n\n`;
    prompt = prompt.replace(/\{\{PROOF_CONTEXT\}\}/g, proofContext);
    console.log('✅ Added proof context');
  } else {
    prompt = prompt.replace(/\{\{PROOF_CONTEXT\}\}/g, '');
  }
  
  // Handle natural gifts context (from Q3 answer)
  if (vars.giftsAnswer) {
    const giftsContext = `My natural gifts:\n${vars.giftsAnswer}\n\n`;
    prompt = prompt.replace(/\{\{GIFTS_CONTEXT\}\}/g, giftsContext);
    console.log('✅ Added gifts context');
  } else {
    prompt = prompt.replace(/\{\{GIFTS_CONTEXT\}\}/g, '');
  }
  
  // Replace simple {{TOP_DOG}} placeholders (for Buyer Profile section)
  if (vars.topDogName) {
    prompt = prompt.replace(/\{\{TOP_DOG\}\}/g, vars.topDogName);
    console.log('✅ Replaced {{TOP_DOG}} placeholder');
  } else {
    prompt = prompt.replace(/\{\{TOP_DOG\}\}/g, '');
  }
  
  // Replace {{AUDIENCE}} placeholder (inline audience reference, not full context)
  // Used in Q4 offer prompt: "My audience: {{AUDIENCE}}"
  if (vars.audienceAnswer) {
    prompt = prompt.replace(/\{\{AUDIENCE\}\}/g, vars.audienceAnswer);
    console.log('✅ Replaced {{AUDIENCE}} placeholder');
  } else {
    prompt = prompt.replace(/\{\{AUDIENCE\}\}/g, '');
  }
  
  // Replace {{SALES_COPY}} placeholder (for Q4 offer)
  // Contains the sales copy from Q3
  if (vars.salesCopy) {
    prompt = prompt.replace(/\{\{SALES_COPY\}\}/g, vars.salesCopy);
    console.log('✅ Replaced {{SALES_COPY}} placeholder');
  } else {
    prompt = prompt.replace(/\{\{SALES_COPY\}\}/g, '');
  }
  
  // ===== VOICE SECTION VARIABLES =====
  
  // Handle writing samples (for Voice section)
  if (vars.samples) {
    let samplesText = '';
    if (vars.samples.email) samplesText += `Email Sample:\n${vars.samples.email}\n\n`;
    if (vars.samples.social) samplesText += `Social Media Sample:\n${vars.samples.social}\n\n`;
    if (vars.samples.group) samplesText += `Group Post Sample:\n${vars.samples.group}\n\n`;
    if (vars.samples.other) samplesText += `Other Sample:\n${vars.samples.other}\n\n`;
    
    prompt = prompt.replace(/\{\{SAMPLES\}\}/g, samplesText);
    console.log('✅ Added writing samples');
  } else {
    prompt = prompt.replace(/\{\{SAMPLES\}\}/g, '');
  }
  
  // Handle SuperPower context (for Voice section)
  if (vars.superPowerData) {
    const superPowerContext = `My SuperPower:\n${JSON.stringify(vars.superPowerData.coreSuperpower, null, 2)}\n\n`;
    prompt = prompt.replace(/\{\{SUPERPOWER_CONTEXT\}\}/g, superPowerContext);
    console.log('✅ Added SuperPower context');
    
    // Also handle simple {{CORE_SUPERPOWER}} placeholder
    if (vars.superPowerData.coreSuperpower?.name) {
      prompt = prompt.replace(/\{\{CORE_SUPERPOWER\}\}/g, vars.superPowerData.coreSuperpower.name);
    }
  } else {
    prompt = prompt.replace(/\{\{SUPERPOWER_CONTEXT\}\}/g, '');
    prompt = prompt.replace(/\{\{CORE_SUPERPOWER\}\}/g, '');
  }
  
  // Handle buyer profile context (for Voice and Buckets sections)
  if (vars.buyerProfileData) {
    const buyerContext = typeof vars.buyerProfileData === 'string'
      ? vars.buyerProfileData
      : JSON.stringify(vars.buyerProfileData, null, 2);
    prompt = prompt.replace(/\{\{BUYER_PROFILE_CONTEXT\}\}/g, buyerContext);
    console.log('✅ Added BuyerProfile context');
    
    // Handle specific buyer profile pain (for Voice reassurance)
    if (vars.buyerProfileData.corePain) {
      prompt = prompt.replace(/\{\{CORE_PAIN\}\}/g, vars.buyerProfileData.corePain);
    }
  } else {
    prompt = prompt.replace(/\{\{BUYER_PROFILE_CONTEXT\}\}/g, '');
    prompt = prompt.replace(/\{\{CORE_PAIN\}\}/g, '');
  }
  
  // ===== BUCKETS SECTION VARIABLES =====
  
  // Handle end result (from context questions)
  if (vars.contextAnswers?.endResult) {
    prompt = prompt.replace(/\{\{END_RESULT\}\}/g, vars.contextAnswers.endResult);
    console.log('✅ Added END_RESULT');
  } else {
    prompt = prompt.replace(/\{\{END_RESULT\}\}/g, '');
  }
  
  // Handle big problems (from context questions)
  if (vars.contextAnswers?.bigProblems) {
    prompt = prompt.replace(/\{\{BIG_PROBLEMS\}\}/g, vars.contextAnswers.bigProblems);
    console.log('✅ Added BIG_PROBLEMS');
  } else {
    prompt = prompt.replace(/\{\{BIG_PROBLEMS\}\}/g, '');
  }
  
  // Handle solutions (from context questions)
  if (vars.contextAnswers?.solutions) {
    prompt = prompt.replace(/\{\{SOLUTIONS\}\}/g, vars.contextAnswers.solutions);
    console.log('✅ Added SOLUTIONS');
  } else {
    prompt = prompt.replace(/\{\{SOLUTIONS\}\}/g, '');
  }
  
  // Handle bucket alternative context
  if (section.includes('buckets.alternative')) {
    // Replace current bucket
    if (vars.currentBucket) {
      prompt = prompt.replace(
        /\{\{CURRENT_BUCKET\}\}/g,
        `Name: ${vars.currentBucket.name}\nDescription: ${vars.currentBucket.description}`
      );
      console.log('✅ Added current bucket context');
    }
    
    // Replace all buckets
    if (vars.allBuckets) {
      const bucketsList = vars.allBuckets
        .map(b => `${b.number}. ${b.name}: ${b.description}`)
        .join('\n');
      prompt = prompt.replace(/\{\{ALL_BUCKETS\}\}/g, bucketsList);
      console.log('✅ Added all buckets context');
    }
  }
  
  // Handle holistic refinement - different format for ALL_BUCKETS
  if (section.includes('buckets.holisticRefinement')) {
    if (vars.allBuckets) {
      const bucketsList = vars.allBuckets
        .map(b => {
          let text = `Bucket ${b.number}: ${b.name}\n`;
          text += `Description: ${b.description || b.summary || ''}\n`;
          if (b.rationale) {
            text += `Rationale: ${b.rationale}\n`;
          }
          return text;
        })
        .join('\n');
      prompt = prompt.replace(/\{\{ALL_BUCKETS\}\}/g, bucketsList);
      console.log('✅ Added all buckets for holistic refinement');
    }
  }
  
  console.log('Final prompt length:', prompt.length);
  console.log('=======================');
  
  return prompt;
}

/**
 * Get section metadata (goal, explanation, needs)
 */
export function getSectionMetadata(section) {
  // Handle nested section keys (e.g., 'buyerProfile.q1_topDog')
  const parts = section.split('.');
  let config = AI_PROMPTS;
  
  for (const part of parts) {
    config = config[part];
    if (!config) {
      return {
        goal: 'Complete This Section',
        explanation: 'Please complete the following questions.',
        whatWeNeed: []
      };
    }
  }
  
  return {
    goal: config.goal || 'Complete This Section',
    explanation: config.explanation || 'Please complete the following questions.',
    whatWeNeed: config.whatWeNeed || []
  };
}