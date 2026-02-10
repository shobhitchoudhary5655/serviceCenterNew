'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import { ArrowLeft, Send, CheckCircle, XCircle, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate } from '@/lib/utils';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function CampaignDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [campaign, setCampaign] = useState<any>(null);
  const [recipients, setRecipients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null);

  const fetchCampaign = useCallback(async () => {
    try {
      const response = await fetch(`/api/campaigns/${params.id}`);
      const data = await response.json();
      if (response.ok) {
        setCampaign(data.campaign);
      } else {
        toast.error('Failed to fetch campaign details');
      }
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  const fetchRecipients = useCallback(async () => {
    try {
      const response = await fetch(`/api/campaigns/${params.id}/recipients`);
      const data = await response.json();
      if (response.ok) {
        setRecipients(data.recipients || []);
      }
    } catch (error) {
      console.error('Failed to fetch recipients');
    }
  }, [params.id]);

  useEffect(() => {
    if (params.id) {
      fetchCampaign();
      fetchRecipients();
    }
  }, [params.id, fetchCampaign, fetchRecipients]);

  const handleSend = () => {
    setConfirmAction(() => async () => {
      setShowConfirmDialog(false);
      setSending(true);
      try {
        const response = await fetch(`/api/campaigns/${params.id}/send`, {
          method: 'POST',
        });

        const data = await response.json();

        if (response.ok) {
          toast.success(data.message || 'Campaign sent successfully');
          fetchCampaign();
          fetchRecipients();
        } else {
          toast.error(data.error || 'Failed to send campaign');
        }
      } catch (error) {
        toast.error('An error occurred');
      } finally {
        setSending(false);
        setConfirmAction(null);
      }
    });
    setShowConfirmDialog(true);
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  if (!campaign) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-gray-500">Campaign not found</p>
        </div>
      </Layout>
    );
  }

  const statusColors: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-800',
    scheduled: 'bg-blue-100 text-blue-800',
    sending: 'bg-yellow-100 text-yellow-800',
    completed: 'bg-green-100 text-green-800',
    paused: 'bg-orange-100 text-orange-800',
    cancelled: 'bg-red-100 text-red-800',
  };

  const typeLabels: Record<string, string> = {
    promotion: 'Promotion',
    reminder: 'Reminder',
    announcement: 'Announcement',
    birthday: 'Birthday',
    custom: 'Custom',
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft size={24} />
            </button>
            <h1 className="text-3xl font-bold text-gray-900">{campaign.name}</h1>
          </div>
          {(campaign.status === 'draft' || campaign.status === 'scheduled') && (
            <button
              onClick={handleSend}
              disabled={sending}
              className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-green-700 disabled:opacity-50"
            >
              <Send size={20} />
              {sending ? 'Sending...' : 'Send Campaign'}
            </button>
          )}
        </div>

        {/* Campaign Info */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Campaign Information</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-500">Type</p>
              <p className="text-lg font-medium text-gray-900">
                {typeLabels[campaign.type] || campaign.type}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Status</p>
              <p className="text-lg">
                <span className={`px-2 py-1 rounded-full text-sm ${statusColors[campaign.status] || 'bg-gray-100 text-gray-800'}`}>
                  {campaign.status}
                </span>
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Recipients</p>
              <p className="text-lg font-medium text-gray-900">
                {campaign.total_recipients || 0}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Created</p>
              <p className="text-lg font-medium text-gray-900">
                {formatDate(campaign.created_at)}
              </p>
            </div>
          </div>

          {campaign.sent_at && (
            <div className="mt-4">
              <p className="text-sm text-gray-500">Sent At</p>
              <p className="text-lg font-medium text-gray-900">
                {formatDate(campaign.sent_at)}
              </p>
            </div>
          )}
        </div>

        {/* Statistics */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Statistics</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <p className="text-2xl font-bold text-blue-600">{campaign.sent_count || 0}</p>
              <p className="text-sm text-gray-600">Sent</p>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <p className="text-2xl font-bold text-green-600">{campaign.delivered_count || 0}</p>
              <p className="text-sm text-gray-600">Delivered</p>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-lg">
              <p className="text-2xl font-bold text-red-600">{campaign.failed_count || 0}</p>
              <p className="text-sm text-gray-600">Failed</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-gray-600">
                {campaign.total_recipients - (campaign.sent_count || 0)}
              </p>
              <p className="text-sm text-gray-600">Pending</p>
            </div>
          </div>
        </div>

        {/* Message Template */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Message Template</h2>
          <div className="bg-gray-50 p-4 rounded-lg">
            <pre className="whitespace-pre-wrap text-sm text-gray-900 font-mono">
              {campaign.message_template}
            </pre>
          </div>
        </div>

        {/* Recipients */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Recipients</h2>
          {recipients.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              No recipients yet. Send the campaign to see recipients.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Phone
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Sent At
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {recipients.map((recipient) => (
                    <tr key={recipient._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {recipient.customer_id?.name || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {recipient.phone_number}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {recipient.status === 'sent' && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs flex items-center gap-1">
                            <Send size={12} />
                            Sent
                          </span>
                        )}
                        {recipient.status === 'delivered' && (
                          <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs flex items-center gap-1">
                            <CheckCircle size={12} />
                            Delivered
                          </span>
                        )}
                        {recipient.status === 'failed' && (
                          <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs flex items-center gap-1">
                            <XCircle size={12} />
                            Failed
                          </span>
                        )}
                        {recipient.status === 'pending' && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs flex items-center gap-1">
                            <Clock size={12} />
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {recipient.sent_at ? formatDate(recipient.sent_at) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showConfirmDialog}
        title="Send Campaign"
        message="Are you sure you want to send this campaign? This will send WhatsApp messages to all selected customers."
        confirmText="Send"
        cancelText="Cancel"
        type="info"
        onConfirm={() => {
          if (confirmAction) {
            confirmAction();
          }
        }}
        onCancel={() => {
          setShowConfirmDialog(false);
          setConfirmAction(null);
        }}
      />
    </Layout>
  );
}

