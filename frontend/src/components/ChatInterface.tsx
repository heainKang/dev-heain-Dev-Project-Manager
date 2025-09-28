import React, { useState, useRef, useEffect } from 'react';
import { FiSend, FiLoader, FiMessageCircle, FiUser, FiCpu } from 'react-icons/fi';
import { ChatMessage } from '../types';

interface ChatInterfaceProps {
  onSendMessage: (message: string) => Promise<string>;
  initialMessages?: ChatMessage[];
  loading?: boolean;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({
  onSendMessage,
  initialMessages = [],
  loading = false
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [inputMessage, setInputMessage] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || sending) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: inputMessage.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setSending(true);

    try {
      const response = await onSendMessage(inputMessage.trim());
      
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: response,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Chat interface error:', error);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: error instanceof Error 
          ? `오류가 발생했습니다: ${error.message}` 
          : '죄송합니다. 메시지 처리 중 오류가 발생했습니다. 다시 시도해주세요.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (date: Date | string) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleTimeString('ko-KR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="flex flex-col h-[600px] border border-gray-200 rounded-lg bg-white">
      {/* Header */}
      <div className="flex items-center space-x-2 p-3 border-b border-gray-200 bg-gray-50 rounded-t-lg">
        <FiMessageCircle className="text-blue-600" />
        <h4 className="font-medium text-gray-900">AI 어시스턴트와 대화</h4>
        <span className="text-xs text-gray-500 ml-auto">
          궁금한 점을 자유롭게 물어보세요
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && !loading && (
          <div className="text-center py-8 text-gray-500">
            <FiMessageCircle className="text-4xl mx-auto mb-2 text-gray-300" />
            <p className="text-sm">AI와 대화를 시작해보세요!</p>
            <p className="text-xs mt-1">프로젝트에 대한 추가 질문이나 요청사항을 말씀해주세요.</p>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex items-start space-x-3 ${
              message.type === 'user' ? 'flex-row-reverse space-x-reverse' : ''
            }`}
          >
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
              message.type === 'user' 
                ? 'bg-blue-100 text-blue-600' 
                : 'bg-purple-100 text-purple-600'
            }`}>
              {message.type === 'user' ? <FiUser /> : <FiCpu />}
            </div>
            
            <div className={`flex-1 max-w-md lg:max-w-2xl ${
              message.type === 'user' ? 'text-right' : ''
            }`}>
              <div className={`p-3 rounded-lg ${
                message.type === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-900'
              }`}>
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {formatTime(message.timestamp)}
              </p>
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center">
              <FiCpu />
            </div>
            <div className="flex-1 max-w-xs lg:max-w-md">
              <div className="p-3 rounded-lg bg-gray-100 text-gray-900">
                <div className="flex items-center space-x-2">
                  <FiLoader className="animate-spin w-4 h-4" />
                  <p className="text-sm">AI가 답변을 생성하고 있습니다...</p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 p-3">
        <div className="flex space-x-2">
          <textarea
            ref={inputRef}
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="메시지를 입력하세요... (Shift+Enter로 줄바꿈)"
            className="flex-1 resize-none border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={2}
            disabled={sending}
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || sending}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-1"
          >
            {sending ? (
              <FiLoader className="animate-spin w-4 h-4" />
            ) : (
              <FiSend className="w-4 h-4" />
            )}
          </button>
        </div>
        
        <div className="mt-2 text-xs text-gray-500 space-y-1">
          <p>💡 <strong>추천 질문:</strong></p>
          <div className="flex flex-wrap gap-1">
            <button
              onClick={() => setInputMessage('이 프로젝트의 데이터베이스 구조를 어떻게 설계하면 좋을까요?')}
              className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs hover:bg-gray-200"
            >
              데이터베이스 설계
            </button>
            <button
              onClick={() => setInputMessage('보안 측면에서 고려해야 할 사항이 있나요?')}
              className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs hover:bg-gray-200"
            >
              보안 고려사항
            </button>
            <button
              onClick={() => setInputMessage('성능 최적화를 위한 방법을 알려주세요.')}
              className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs hover:bg-gray-200"
            >
              성능 최적화
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;