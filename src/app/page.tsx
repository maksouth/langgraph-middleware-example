'use client';

import { useState, useRef, useEffect } from "react";

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface HITLRequest { 
  actionRequests: Array<{
    name: string;
    tool: string;
    args: Record<string, any>;
  }>;
  reviewConfigs?: any;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [threadId] = useState(() => `thread-${Date.now()}`);
  const [hitlRequest, setHitlRequest] = useState<HITLRequest | null>(null);
  const [editedArgs, setEditedArgs] = useState<Record<string, any>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: userMessage,
        threadId,
      }),
    });
    
    const data = await response.json();

    if (data.interrupted && data.hitlRequest) {
      setHitlRequest(data.hitlRequest);
      setEditedArgs(data.hitlRequest.actionRequests[0].args || {})
    } else {
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: data.response || 'No response'}
      ]);
    }

    setLoading(false);
  }

  const handleApproval = async (decision: 'approve' | 'edit' | 'reject') => {
    if (!hitlRequest) return;

    const actionRequest = hitlRequest.actionRequests[0];
    if (!actionRequest) return;

    let decisions: any[] = [];
    if (decision === 'approve') {
      decisions = [{ type: 'approve'}];
    } else if (decision === 'edit') {
      decisions = [
        {
          type: 'edit',
          editedAction: {
            name: actionRequest.name,
            args: editedArgs,
          }
        }
      ]
    } else if (decision === 'reject') {
      decisions = [{ type: 'reject'}];
    }

    setLoading(true);
    setHitlRequest(null);

    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        threadId,
        decisions,
        isResume: true,
      })
    })

    const data = await response.json();
    setMessages(prev => [
      ...prev,
      { role: 'assistant', content: data.response || 'Action completed'}
    ]);

    setLoading(false);
  }

  return (
    <div className='flex h-screen flex-col bg-zinc-50'>
      <header className='border-b border-zinc-200 bg-white px-4 py-3'>
        <h1 className='text-xl font-semibold text-black'>
          LangChain Agent Chat
        </h1>
        <p className='text-sm text-zinc-600'>
          Thread ID: {threadId}
        </p>
      </header>

      <div className='flex-1 overflow-y-auto p-4'>
        {messages.map((message, index) => (
          <div 
            key={index}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[80%] rounder-lg px-4 py-2 ${
              message.role === 'user' ? 'bg-blue-500 text-white' : 'bg-white text-black'
            }`}
            >
              <p className='whitespace-pre-wrap'>{message.content}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className='flex justify-center items-center'>
            <div className='animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500'></div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {hitlRequest && (
        <div className='p-4'>
          <h2 className='text-lg font-semibold text-black'>
            Tool Execution Requires Approval
          </h2>
          <p className='text-sm text-zinc-600'>
            Tool: {hitlRequest.actionRequests[0]?.tool}
          </p>
          <div className="space-y-2">
            {Object.entries(editedArgs).map(([key, value]) => (
              <div key={key}>
                <label className='text-xs text-zinc-600'>{key}</label>
                <input
                  type='text'
                  className='w-full border border-zinc-300 rounded-md p-1 text-sm'
                  value={String(value)}
                  onChange={e => setEditedArgs(prev => ({ ...prev, [key]: e.target.value }))}
                />
              </div>
            ))}
          </div>
          <div className='mt-4 flex gap-2'>
            <button
              className='bg-green-500 text-white px-4 py-2 rounded-md'
              onClick={() => handleApproval('approve')}
            >
              Approve
            </button>
            <button
              className='bg-red-500 text-white px-4 py-2 rounded-md'
              onClick={() => handleApproval('reject')}
            >
              Reject
            </button>
            <button
              className='bg-yellow-500 text-white px-4 py-2 rounded-md'
              onClick={() => handleApproval('edit')}
            >
              Edit
            </button>
          </div>
        </div>
      )}

      <div className='border-t border-zinc-200 bg-white px-4 py-3'>
        <div className='mx-auto flex max-w-2xl gap-2'>
          <input
            type='text'
            className='flex-1 border border-zinc-300 rounded-md p-2 text-sm'
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder='Type your message...'
            disabled={loading || !!hitlRequest}
          />
          <button
            className='bg-blue-500 text-white px-4 py-2 rounded-md'
            onClick={sendMessage}
            disabled={loading || !!hitlRequest || !input.trim()}
          >
            Send
          </button>
        </div>
      </div>
    </div>
  )
}