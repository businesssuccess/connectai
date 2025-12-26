import { useState, useCallback } from 'react';

/**
 * Custom hook for Claude API interactions
 * Supports two modes:
 * 1. Conversational - Natural back-and-forth discussion
 * 2. Generation - Creating formal output based on conversation
 */
export function useClaude() {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Send a message to Claude for conversation (Webhook 1)
   * @param {string} userMessage - The user's message
   * @param {string} systemPrompt - Context/instructions for Claude
   * @param {object} pageContext - Additional context from the page
   */
  const sendMessage = useCallback(async (userMessage, systemPrompt, pageContext) => {
    setIsLoading(true);
    setError(null);

    // Add user message to history
    const userMsg = {
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, userMsg]);

    try {
      console.log('📤 Sending to Claude (Conversational):', { userMessage, systemPrompt, pageContext });

      // Call Claude API via n8n webhook proxy (conversational mode)
      const response = await fetch('https://automation.connectingpieces.com/webhook/connect-ai-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          systemPrompt,
          userMessage,
          pageContext,
          conversationHistory: messages.slice(-10), // Send last 10 messages for context
          mode: 'conversation' // Conversational mode
        })
      });

      if (!response.ok) {
        throw new Error(`Claude API error: ${response.status}`);
      }

      const data = await response.json();
      console.log('📥 Claude response (Conversational):', data);

      // Extract assistant message from n8n response
      const assistantMessage = data.response || data.message || data.content || 'Sorry, I received an empty response.';

      // Add assistant response to history
      const assistantMsg = {
        role: 'assistant',
        content: assistantMessage,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, assistantMsg]);

      return assistantMessage;

    } catch (err) {
      console.error('❌ Claude API error:', err);
      setError(err.message);
      
      // Add error message to chat
      const errorMsg = {
        role: 'assistant',
        content: `Sorry, I encountered an error: ${err.message}`,
        timestamp: new Date().toISOString(),
        isError: true
      };
      setMessages(prev => [...prev, errorMsg]);
      
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [messages]);

  /**
   * Generate formal output based on conversation (Webhook 2)
   * @param {string} sectionType - Type of section (voice, audience, buckets, etc.)
   * @param {object} originalContent - The original content being enhanced
   * @param {object} pageContext - Additional context from the page
   */
  const generateOutput = useCallback(async (sectionType, originalContent, pageContext) => {
    setIsLoading(true);
    setError(null);

    // Add system message indicating generation started
    const systemMsg = {
      role: 'system',
      content: '⚙️ Generating your updated content...',
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, systemMsg]);

    try {
      console.log('🎨 Generating output:', { sectionType, originalContent, conversationLength: messages.length });

      // Call generator webhook
      const response = await fetch('https://automation.connectingpieces.com/webhook/connect-ai-generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sectionType,
          originalContent,
          conversationHistory: messages, // Send full conversation for context
          pageContext,
          mode: 'generation' // Generation mode
        })
      });

      if (!response.ok) {
        throw new Error(`Generator API error: ${response.status}`);
      }

      const data = await response.json();
      console.log('📥 Generated output:', data);

      // Extract generated content
      const generatedContent = data.response || data.generatedContent || data.content || 'Sorry, generation failed.';

      // Remove the system "generating" message
      setMessages(prev => prev.filter(msg => msg.role !== 'system'));

      // Add generated content with special type
      const generatedMsg = {
        role: 'assistant',
        content: generatedContent,
        timestamp: new Date().toISOString(),
        isGenerated: true // Flag for special styling
      };
      setMessages(prev => [...prev, generatedMsg]);

      return generatedContent;

    } catch (err) {
      console.error('❌ Generator error:', err);
      setError(err.message);
      
      // Remove the system "generating" message
      setMessages(prev => prev.filter(msg => msg.role !== 'system'));
      
      // Add error message to chat
      const errorMsg = {
        role: 'assistant',
        content: `Sorry, I encountered an error while generating: ${err.message}`,
        timestamp: new Date().toISOString(),
        isError: true
      };
      setMessages(prev => [...prev, errorMsg]);
      
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [messages]);

  /**
   * Clear all messages (reset conversation)
   */
  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    generateOutput, // New function for generation
    clearMessages
  };
}