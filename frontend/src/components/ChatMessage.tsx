import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { User, Terminal } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

interface MessageProps {
  role: 'user' | 'agent';
  content: string;
}

const ChatMessage: React.FC<MessageProps> = ({ role, content }) => {
  const isUser = role === 'user';
  const { theme } = useTheme();

  return (
    <div
      style={{
        display: 'flex',
        gap: '12px',
        padding: '12px 0',
        flexDirection: isUser ? 'row-reverse' : 'row',
        width: '100%'
      }}
    >
      {/* Avatar */}
      <div
        style={{
          width: '28px',
          height: '28px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          backgroundColor: isUser ? (theme === 'dark' ? '#2f2f2f' : '#f3f4f6') : '#10a37f',
          marginTop: '2px'
        }}
      >
        {isUser ? (
          <User size={14} style={{ color: theme === 'dark' ? '#ececec' : '#111827' }} />
        ) : (
          <Terminal size={14} style={{ color: 'white' }} />
        )}
      </div>

      {/* Message content */}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          maxWidth: '85%',
          textAlign: isUser ? 'right' : 'left'
        }}
      >
        <div
          style={{
            fontSize: '10px',
            fontWeight: '600',
            marginBottom: '4px',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: theme === 'dark' ? '#8e8e8e' : '#9ca3af'
          }}
        >
          {isUser ? 'You' : 'SQL Agent'}
        </div>
        <div
          style={{
            fontSize: '13px',
            lineHeight: '1.5',
            padding: isUser ? '10px 14px' : '0',
            borderRadius: '12px',
            backgroundColor: isUser ? (theme === 'dark' ? '#2f2f2f' : '#f3f4f6') : 'transparent',
            color: theme === 'dark' ? '#ececec' : '#111827',
            display: 'inline-block',
            textAlign: 'left'
          }}
        >
          {isUser ? (
            content
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                p: ({ children }) => <p style={{ margin: '0 0 8px 0', lineHeight: '1.5' }}>{children}</p>,
                h1: ({ children }) => <h1 style={{ fontSize: '18px', fontWeight: '600', margin: '12px 0 6px 0', color: '#ececec' }}>{children}</h1>,
                h2: ({ children }) => <h2 style={{ fontSize: '16px', fontWeight: '600', margin: '10px 0 5px 0', color: '#ececec' }}>{children}</h2>,
                h3: ({ children }) => <h3 style={{ fontSize: '14px', fontWeight: '600', margin: '8px 0 4px 0', color: '#ececec' }}>{children}</h3>,
                ul: ({ children }) => <ul style={{ margin: '6px 0', paddingLeft: '18px', lineHeight: '1.4' }}>{children}</ul>,
                ol: ({ children }) => <ol style={{ margin: '6px 0', paddingLeft: '18px', lineHeight: '1.4' }}>{children}</ol>,
                li: ({ children }) => <li style={{ margin: '2px 0' }}>{children}</li>,
                code: ({ className, children }) => {
                  const isBlock = className?.includes('language-');
                  if (isBlock) {
                    return (
                      <pre style={{
                        backgroundColor: '#0d0d0d',
                        padding: '10px 14px',
                        borderRadius: '6px',
                        overflow: 'auto',
                        margin: '6px 0',
                        fontSize: '12px',
                        border: '1px solid #2f2f2f'
                      }}>
                        <code style={{ color: '#d4d4d4', whiteSpace: 'pre' }}>{children}</code>
                      </pre>
                    );
                  }
                  return (
                    <code style={{
                      backgroundColor: '#0d0d0d',
                      padding: '1px 5px',
                      borderRadius: '3px',
                      fontSize: '12px',
                      color: '#e06c75'
                    }}>
                      {children}
                    </code>
                  );
                },
                pre: ({ children }) => <>{children}</>,
                table: ({ children }) => (
                  <div style={{ overflowX: 'auto', margin: '8px 0' }}>
                    <table style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      fontSize: '12px',
                      border: '1px solid #333'
                    }}>
                      {children}
                    </table>
                  </div>
                ),
                thead: ({ children }) => <thead style={{ backgroundColor: '#1a1a1a' }}>{children}</thead>,
                tbody: ({ children }) => <tbody>{children}</tbody>,
                tr: ({ children }) => <tr style={{ borderBottom: '1px solid #333' }}>{children}</tr>,
                th: ({ children }) => (
                  <th style={{
                    padding: '6px 10px',
                    textAlign: 'left',
                    fontWeight: '600',
                    borderRight: '1px solid #333',
                    whiteSpace: 'nowrap'
                  }}>
                    {children}
                  </th>
                ),
                td: ({ children }) => (
                  <td style={{
                    padding: '5px 10px',
                    borderRight: '1px solid #333',
                    maxWidth: '200px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {children}
                  </td>
                ),
                blockquote: ({ children }) => (
                  <blockquote style={{
                    borderLeft: '3px solid #10a37f',
                    paddingLeft: '12px',
                    margin: '8px 0',
                    color: '#b4b4b4',
                    fontStyle: 'italic'
                  }}>
                    {children}
                  </blockquote>
                ),
                a: ({ href, children }) => (
                  <a href={href} target="_blank" rel="noopener noreferrer" style={{
                    color: '#10a37f',
                    textDecoration: 'underline'
                  }}>
                    {children}
                  </a>
                ),
                strong: ({ children }) => <strong style={{ fontWeight: '600' }}>{children}</strong>,
                em: ({ children }) => <em style={{ fontStyle: 'italic' }}>{children}</em>,
                hr: () => <hr style={{ border: 'none', borderTop: '1px solid #333', margin: '12px 0' }} />,
              }}
            >
              {content}
            </ReactMarkdown>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;
