import React, { useState, useImperativeHandle, forwardRef } from 'react';
import ChatButton from './ChatButton';
import ChatWindow from './ChatWindow';
import { useClaude } from './useClaude';

/**
 * ChatBox - Main component that orchestrates the chat functionality
 * Now supports two modes:
 * 1. Conversational - Natural back-and-forth (Send button)
 * 2. Generation - Create formal output (Generate button)
 * 
 * Usage:
 * const chatBoxRef = useRef();
 * 
 * <ChatBox 
 *   config={{
 *     enabled: true,
 *     actionText: "Ask",
 *     pageName: "Voice Editor",
 *     sectionType: "voice", // NEW: for generation
 *     systemPrompt: "You help users discuss their voice...",
 *     pageContext: { currentVoice: "...", hasContent: true }
 *   }}
 *   ref={chatBoxRef}
 * />
 * 
 * // Trigger from button:
 * chatBoxRef.current.openWithPrompt("I want to enhance my voice profile...");
 */
const ChatBox = forwardRef(({ config }, ref) => {
  const [isOpen, setIsOpen] = useState(false);
  const { messages, isLoading, sendMessage, generateOutput, clearMessages } = useClaude();

  /**
   * Handle sending a conversational message
   */
  const handleSendMessage = async (message) => {
    try {
      const systemPrompt = config?.systemPrompt || 'You are a helpful AI assistant.';
      const pageContext = config?.pageContext || {};
      await sendMessage(message, systemPrompt, pageContext);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  /**
   * Handle generating formal output
   */
  const handleGenerate = async () => {
    try {
      const sectionType = config?.sectionType || 'content';
      const originalContent = config?.pageContext?.currentVoice || 
                            config?.pageContext?.currentAudience ||
                            config?.pageContext?.buckets ||
                            '';
      const pageContext = config?.pageContext || {};
      
      await generateOutput(sectionType, originalContent, pageContext);
    } catch (error) {
      console.error('Error generating output:', error);
    }
  };

  /**
   * Open chat with optional pre-filled prompt
   * Can be called via ref from parent component
   */
  const openWithPrompt = (prompt) => {
    setIsOpen(true);
    if (prompt) {
      // Small delay to ensure chat is open before sending
      setTimeout(() => {
        handleSendMessage(prompt);
      }, 300);
    }
  };

  /**
   * Open chat window
   */
  const open = () => {
    setIsOpen(true);
  };

  /**
   * Close chat window
   */
  const close = () => {
    setIsOpen(false);
  };

  /**
   * Expose methods to parent via ref
   */
  useImperativeHandle(ref, () => ({
    open,
    close,
    openWithPrompt,
    clearMessages
  }));

  // If config not provided or disabled, don't render
  if (!config || !config.enabled) {
    return null;
  }

  const {
    actionText = 'Ask',
    pageName = 'Page',
    sectionType = 'content',
    pageContext = {}
  } = config;

  /**
   * Handle button click
   */
  const handleButtonClick = () => {
    setIsOpen(true);
  };

  /**
   * Handle closing window
   */
  const handleClose = () => {
    setIsOpen(false);
  };

  return (
    <>
      {/* Floating Button */}
      {!isOpen && (
        <ChatButton 
          actionText={actionText}
          onClick={handleButtonClick}
        />
      )}

      {/* Chat Window */}
      <ChatWindow
        isOpen={isOpen}
        onClose={handleClose}
        messages={messages}
        isLoading={isLoading}
        onSendMessage={handleSendMessage}
        onGenerate={handleGenerate} // NEW: Pass generate handler
        pageName={pageName}
        sectionType={sectionType} // NEW: Pass section type
        pageContext={pageContext}
      />
    </>
  );
});

ChatBox.displayName = 'ChatBox';

export default ChatBox;