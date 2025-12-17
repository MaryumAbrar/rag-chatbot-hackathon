import React, { useState, useEffect, useRef } from 'react';

const ChatBot = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [selectedText, setSelectedText] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const inputContainerRef = useRef(null);

  const API_URL = 'https://giaic-backend.onrender.com';

  // Handle text selection
  useEffect(() => {
    const handleSelection = () => {
      const selection = window.getSelection().toString().trim();
      if (selection.length > 0) {
        setSelectedText(selection);
      }
    };

    document.addEventListener('mouseup', handleSelection);
    return () => document.removeEventListener('mouseup', handleSelection);
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-resize textarea WITHOUT causing layout shift
  useEffect(() => {
    if (textareaRef.current && inputContainerRef.current) {
      // Reset height to get accurate scrollHeight
      textareaRef.current.style.height = 'auto';
      const newHeight = Math.min(textareaRef.current.scrollHeight, 200);
      textareaRef.current.style.height = newHeight + 'px';
    }
  }, [input]);

  // Format markdown-style text to HTML-like rendering
  const formatMessage = (text) => {
    const lines = text.split('\n');
    const formatted = [];
    let currentParagraph = [];

    lines.forEach((line, idx) => {
      // Handle bold text (**text** or __text__)
      line = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      line = line.replace(/__(.+?)__/g, '<strong>$1</strong>');
      
      // Handle italic text (*text* or _text_)
      line = line.replace(/\*(.+?)\*/g, '<em>$1</em>');
      line = line.replace(/_(.+?)_/g, '<em>$1</em>');
      
      // Handle code (`code`)
      line = line.replace(/`(.+?)`/g, '<code>$1</code>');

      if (line.trim() === '') {
        if (currentParagraph.length > 0) {
          formatted.push({ type: 'paragraph', content: currentParagraph.join(' ') });
          currentParagraph = [];
        }
      } else if (line.match(/^\d+\./)) {
        // Numbered list
        if (currentParagraph.length > 0) {
          formatted.push({ type: 'paragraph', content: currentParagraph.join(' ') });
          currentParagraph = [];
        }
        formatted.push({ type: 'list-item', content: line });
      } else if (line.match(/^[-*]\s/)) {
        // Bullet list
        if (currentParagraph.length > 0) {
          formatted.push({ type: 'paragraph', content: currentParagraph.join(' ') });
          currentParagraph = [];
        }
        formatted.push({ type: 'list-item', content: line.replace(/^[-*]\s/, '• ') });
      } else if (line.match(/^#{1,6}\s/)) {
        // Headers
        if (currentParagraph.length > 0) {
          formatted.push({ type: 'paragraph', content: currentParagraph.join(' ') });
          currentParagraph = [];
        }
        formatted.push({ type: 'header', content: line.replace(/^#{1,6}\s/, '') });
      } else {
        currentParagraph.push(line);
      }
    });

    if (currentParagraph.length > 0) {
      formatted.push({ type: 'paragraph', content: currentParagraph.join(' ') });
    }

    return formatted;
  };

  const renderFormattedText = (htmlString) => {
    return { __html: htmlString };
  };

  const sendMessage = async () => {
    if (!input.trim() && !selectedText) return;

    const questionText = selectedText 
      ? `About this text: "${selectedText}"\n\nQuestion: ${input}`
      : input;

    const userMessage = {
      role: 'user',
      content: input
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: questionText
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.answer
      }]);
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.'
      }]);
    } finally {
      setLoading(false);
      setSelectedText('');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div style={{
      height: '80vh',
      background: 'linear-gradient(135deg, #0a0e27 0%, #1a1f3a 50%, #0f1729 100%)',
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Animated background grid */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: `
          linear-gradient(rgba(99, 102, 241, 0.1) 1px, transparent 1px),
          linear-gradient(90deg, rgba(99, 102, 241, 0.1) 1px, transparent 1px)
        `,
        backgroundSize: '50px 50px',
        animation: 'gridMove 20s linear infinite',
        opacity: 0.3
      }} />

      {/* Glowing orbs */}
      <div style={{
        position: 'absolute',
        top: '10%',
        left: '10%',
        width: '300px',
        height: '300px',
        background: 'radial-gradient(circle, rgba(139, 92, 246, 0.3) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(60px)',
        animation: 'float 8s ease-in-out infinite'
      }} />
      <div style={{
        position: 'absolute',
        bottom: '20%',
        right: '15%',
        width: '250px',
        height: '250px',
        background: 'radial-gradient(circle, rgba(59, 130, 246, 0.3) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(60px)',
        animation: 'float 10s ease-in-out infinite reverse'
      }} />

      <style>{`
        @keyframes gridMove {
          0% { transform: translateY(0); }
          100% { transform: translateY(50px); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0) translateX(0); }
          50% { transform: translateY(-30px) translateX(20px); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes scanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100%); }
        }
        
        strong {
          font-weight: 700;
          color: #ffffff;
        }
        
        em {
          font-style: italic;
          color: #cbd5e1;
        }
        
        code {
          background: rgba(99, 102, 241, 0.2);
          padding: 2px 6px;
          border-radius: 4px;
          font-family: 'Courier New', monospace;
          font-size: 14px;
          color: #a5b4fc;
        }
      `}</style>

      {/* Messages Area */}
      <div style={{
        flex: 1,
        padding: '40px 20px 20px 20px',
        maxWidth: '768px',
        width: '100%',
        margin: '0 auto',
        position: 'relative',
        zIndex: 1,
        overflowY: 'auto'
      }}>
        {messages.length === 0 ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '24px',
            height: '100%'
          }}>
            <div style={{
              width: '120px',
              height: '120px',
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              borderRadius: '30px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              boxShadow: '0 0 60px rgba(99, 102, 241, 0.4)'
            }}>
              <span style={{ fontSize: '64px' }}>🤖</span>
              <div style={{
                position: 'absolute',
                inset: -4,
                borderRadius: '30px',
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                opacity: 0.3,
                filter: 'blur(20px)',
                zIndex: -1,
                animation: 'pulse 2s ease-in-out infinite'
              }} />
            </div>
            <div style={{ textAlign: 'center' }}>
              <h2 style={{
                fontSize: '28px',
                fontWeight: '700',
                background: 'linear-gradient(135deg, #ffffff 0%, #a5b4fc 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                margin: '0 0 8px 0'
              }}>
                Welcome to the Future
              </h2>
              <p style={{
                fontSize: '16px',
                color: '#94a3b8',
                margin: 0
              }}>
                Ask me anything about robotics, AI, and automation
              </p>
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  marginBottom: '32px',
                  display: 'flex',
                  gap: '16px',
                  animation: 'fadeIn 0.3s ease-out'
                }}
              >
                {/* Avatar */}
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: msg.role === 'user' 
                    ? 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)'
                    : 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  fontSize: '18px',
                  color: '#ffffff',
                  fontWeight: '700',
                  boxShadow: msg.role === 'user'
                    ? '0 0 20px rgba(99, 102, 241, 0.4)'
                    : '0 0 20px rgba(59, 130, 246, 0.3)',
                  border: '2px solid rgba(255, 255, 255, 0.1)',
                  position: 'relative'
                }}>
                  {msg.role === 'user' ? '👤' : '🤖'}
                </div>

                {/* Message Content */}
                <div style={{
                  flex: 1,
                  background: msg.role === 'user'
                    ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%)'
                    : 'linear-gradient(135deg, rgba(30, 41, 59, 0.5) 0%, rgba(51, 65, 85, 0.5) 100%)',
                  borderRadius: '16px',
                  padding: '16px 20px',
                  border: '1px solid',
                  borderColor: msg.role === 'user'
                    ? 'rgba(99, 102, 241, 0.3)'
                    : 'rgba(100, 116, 139, 0.3)',
                  backdropFilter: 'blur(10px)',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  {/* Scanline effect */}
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '2px',
                    background: 'linear-gradient(90deg, transparent, rgba(99, 102, 241, 0.5), transparent)',
                    animation: 'scanline 3s linear infinite'
                  }} />
                  
                  <div style={{
                    color: '#e2e8f0',
                    fontSize: '15px',
                    lineHeight: '1.7',
                    fontWeight: '400'
                  }}>
                    {msg.role === 'assistant' ? (
                      formatMessage(msg.content).map((block, i) => (
                        <div key={i} style={{
                          marginBottom: block.type === 'paragraph' ? '12px' : '8px',
                          ...(block.type === 'header' && {
                            fontSize: '17px',
                            fontWeight: '700',
                            color: '#ffffff',
                            marginTop: '16px',
                            marginBottom: '8px'
                          }),
                          ...(block.type === 'list-item' && {
                            paddingLeft: '8px',
                            marginBottom: '4px'
                          })
                        }}>
                          <span dangerouslySetInnerHTML={renderFormattedText(block.content)} />
                        </div>
                      ))
                    ) : (
                      msg.content
                    )}
                  </div>
                </div>
              </div>
            ))}
            {loading && (
              <div style={{
                marginBottom: '32px',
                display: 'flex',
                gap: '16px'
              }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  fontSize: '18px',
                  boxShadow: '0 0 20px rgba(59, 130, 246, 0.3)',
                  border: '2px solid rgba(255, 255, 255, 0.1)',
                  animation: 'pulse 1.5s ease-in-out infinite'
                }}>
                  🤖
                </div>
                <div style={{
                  flex: 1,
                  background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.5) 0%, rgba(51, 65, 85, 0.5) 100%)',
                  borderRadius: '16px',
                  padding: '16px 20px',
                  border: '1px solid rgba(100, 116, 139, 0.3)',
                  backdropFilter: 'blur(10px)',
                  display: 'flex',
                  gap: '8px',
                  alignItems: 'center'
                }}>
                  <div style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: '#6366f1',
                    animation: 'pulse 1.4s ease-in-out infinite'
                  }} />
                  <div style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: '#8b5cf6',
                    animation: 'pulse 1.4s ease-in-out 0.2s infinite'
                  }} />
                  <div style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: '#3b82f6',
                    animation: 'pulse 1.4s ease-in-out 0.4s infinite'
                  }} />
                  <span style={{
                    marginLeft: '8px',
                    color: '#94a3b8',
                    fontSize: '14px'
                  }}>
                    Processing...
                  </span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input Area - Fixed at bottom */}
      <div ref={inputContainerRef} style={{
        borderTop: '1px solid rgba(99, 102, 241, 0.2)',
        padding: '24px 20px',
        background: 'rgba(10, 14, 39, 0.8)',
        backdropFilter: 'blur(10px)',
        position: 'relative',
        zIndex: 10,
        flexShrink: 0
      }}>
        <div style={{
          maxWidth: '768px',
          width: '100%',
          margin: '0 auto'
        }}>
          {/* Selected Text Indicator */}
          {selectedText && (
            <div style={{
              marginBottom: '12px',
              padding: '12px 16px',
              background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%)',
              borderRadius: '12px',
              fontSize: '13px',
              color: '#94a3b8',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              border: '1px solid rgba(99, 102, 241, 0.2)'
            }}>
              <span>📎 Context: "{selectedText.substring(0, 60)}..."</span>
              <button
                onClick={() => setSelectedText('')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  fontSize: '20px',
                  padding: '0',
                  marginLeft: '8px',
                  transition: 'color 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.color = '#ffffff'}
                onMouseLeave={(e) => e.target.style.color = '#94a3b8'}
              >
                ×
              </button>
            </div>
          )}

          {/* Input Box */}
          <div style={{
            display: 'flex',
            gap: '12px',
            alignItems: 'flex-end',
            border: '2px solid rgba(99, 102, 241, 0.3)',
            borderRadius: '16px',
            padding: '16px',
            background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.5) 0%, rgba(51, 65, 85, 0.5) 100%)',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 0 30px rgba(99, 102, 241, 0.2)',
            position: 'relative'
          }}>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about robotics, AI systems, automation..."
              disabled={loading}
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                resize: 'none',
                fontSize: '15px',
                fontFamily: 'inherit',
                lineHeight: '1.6',
                minHeight: '24px',
                maxHeight: '200px',
                overflowY: 'auto',
                backgroundColor: 'transparent',
                color: '#e2e8f0',
                fontWeight: '400',
                scrollbarWidth: 'thin',
                scrollbarColor: 'rgba(99, 102, 241, 0.3) transparent'
              }}
              rows={1}
            />
            <button
              onClick={sendMessage}
              disabled={loading || (!input.trim() && !selectedText)}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: (!input.trim() && !selectedText) || loading 
                  ? 'rgba(51, 65, 85, 0.5)'
                  : 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                color: '#ffffff',
                border: 'none',
                cursor: (!input.trim() && !selectedText) || loading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                fontSize: '20px',
                transition: 'all 0.3s',
                boxShadow: (!input.trim() && !selectedText) || loading 
                  ? 'none'
                  : '0 0 20px rgba(99, 102, 241, 0.5)',
                fontWeight: '700'
              }}
              onMouseEnter={(e) => {
                if ((!input.trim() && !selectedText) || loading) return;
                e.target.style.transform = 'scale(1.05)';
                e.target.style.boxShadow = '0 0 30px rgba(99, 102, 241, 0.7)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'scale(1)';
                e.target.style.boxShadow = '0 0 20px rgba(99, 102, 241, 0.5)';
              }}
            >
              ↑
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatBot;