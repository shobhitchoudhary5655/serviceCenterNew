'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import { Send, CheckCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function TestWhatsAppPage() {
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('Hello! This is a test message from Service Center.');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleTest = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!phone || !message) {
      toast.error('Please enter phone number and message');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const response = await fetch('/api/test-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, message }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setResult({
          success: true,
          message: data.message,
          sid: data.sid,
        });
        toast.success('Message sent successfully!');
      } else {
        setResult({
          success: false,
          error: data.error || 'Failed to send message',
        });
        toast.error(data.error || 'Failed to send message');
      }
    } catch (error: any) {
      setResult({
        success: false,
        error: error.message || 'An error occurred',
      });
      toast.error('An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Test WhatsApp Message</h1>
          <p className="text-gray-600 mt-2">
            Test sending WhatsApp messages via Twilio to verify the integration is working.
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6 space-y-4">
          <form onSubmit={handleTest} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number *
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g., +919876543210 or 9876543210"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white placeholder-gray-400"
              />
              <p className="text-xs text-gray-500 mt-1">
                Enter phone number with country code (e.g., +91 for India)
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Message *
              </label>
              <textarea
                required
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Enter your test message"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white placeholder-gray-400"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Sending...
                </>
              ) : (
                <>
                  <Send size={20} />
                  Send Test Message
                </>
              )}
            </button>
          </form>

          {result && (
            <div className={`mt-4 p-4 rounded-lg ${
              result.success 
                ? 'bg-green-50 border border-green-200' 
                : 'bg-red-50 border border-red-200'
            }`}>
              <div className="flex items-start gap-3">
                {result.success ? (
                  <CheckCircle className="text-green-600 mt-0.5" size={24} />
                ) : (
                  <XCircle className="text-red-600 mt-0.5" size={24} />
                )}
                <div className="flex-1">
                  <h3 className={`font-semibold ${
                    result.success ? 'text-green-800' : 'text-red-800'
                  }`}>
                    {result.success ? 'Success!' : 'Failed'}
                  </h3>
                  <p className={`text-sm mt-1 ${
                    result.success ? 'text-green-700' : 'text-red-700'
                  }`}>
                    {result.success ? result.message : result.error}
                  </p>
                  {result.sid && (
                    <p className="text-xs text-green-600 mt-2">
                      Message SID: {result.sid}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="text-sm font-semibold text-blue-800 mb-2">Testing Tips:</h3>
            <ul className="text-xs text-blue-700 space-y-1 list-disc list-inside">
              <li>Make sure the phone number includes country code (e.g., +91 for India)</li>
              <li>If using Twilio Sandbox, the recipient must join the sandbox first</li>
              <li>Check your server console logs for detailed error information</li>
              <li>Verify your Twilio WhatsApp number is approved in Twilio Console</li>
            </ul>
          </div>
        </div>
      </div>
    </Layout>
  );
}

