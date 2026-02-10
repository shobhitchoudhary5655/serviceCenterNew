'use client';

import { useEffect, useState, useCallback } from 'react';
import Layout from '@/components/Layout';
import { Plus, Search, Edit, Trash2, X, Send, Eye, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate } from '@/lib/utils';
import Link from 'next/link';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [previewData, setPreviewData] = useState<any>(null);
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState<string | null>(null);
  const [serviceTypes, setServiceTypes] = useState<any[]>([]);
  const [messageTemplates, setMessageTemplates] = useState<any[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [templateSearch, setTemplateSearch] = useState('');
  const [showTemplateDropdown, setShowTemplateDropdown] = useState(false);
  const [campaignTypeSearch, setCampaignTypeSearch] = useState('');
  const [showCampaignTypeDropdown, setShowCampaignTypeDropdown] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null);
  const [confirmTitle, setConfirmTitle] = useState('');
  const [confirmMessage, setConfirmMessage] = useState('');
  const [confirmType, setConfirmType] = useState<'danger' | 'warning' | 'info'>('warning');
  const [userRole, setUserRole] = useState<string>('');

  useEffect(() => {
    // Get user role from localStorage
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const userData = JSON.parse(storedUser);
        setUserRole(userData.role || '');
      } catch (error) {
        console.error('Failed to parse user data:', error);
      }
    }
  }, []);
  
  const [formData, setFormData] = useState({
    name: '',
    type: 'promotion',
    message_template: '',
    status: 'draft',
    scheduled_date: '',
    filter_criteria: {
      include_all: false,
      service_types: [] as string[],
      last_service_days_min: '',
      last_service_days_max: '',
      min_total_spent: '',
      max_total_spent: '',
    },
  });

  const fetchCampaigns = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filterStatus !== 'all') {
        params.append('status', filterStatus);
      }

      const response = await fetch(`/api/campaigns?${params.toString()}`);
      const data = await response.json();
      if (response.ok) {
        setCampaigns(data.campaigns || []);
      } else {
        console.error('Failed to fetch campaigns:', data);
        toast.error(data.error || 'Failed to fetch campaigns');
        setCampaigns([]);
      }
    } catch (error: any) {
      console.error('Error fetching campaigns:', error);
      toast.error('Failed to fetch campaigns. Please try again.');
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  const fetchServiceTypes = useCallback(async () => {
    try {
      const response = await fetch('/api/service-types?is_active=true');
      const data = await response.json();
      if (response.ok) {
        setServiceTypes(data.serviceTypes || []);
      }
    } catch (error) {
      console.error('Failed to fetch service types');
    }
  }, []);

  const fetchMessageTemplates = useCallback(async () => {
    try {
      const response = await fetch('/api/message-templates?is_active=true');
      const data = await response.json();
      if (response.ok) {
        setMessageTemplates(data.templates || []);
      }
    } catch (error) {
      console.error('Failed to fetch message templates');
    }
  }, []);

  useEffect(() => {
    fetchCampaigns();
    fetchServiceTypes();
    fetchMessageTemplates();
  }, [fetchCampaigns, fetchServiceTypes, fetchMessageTemplates]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.template-search-container')) {
        setShowTemplateDropdown(false);
      }
      if (!target.closest('.campaign-type-search-container')) {
        setShowCampaignTypeDropdown(false);
      }
    };

    if (showTemplateDropdown || showCampaignTypeDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showTemplateDropdown, showCampaignTypeDropdown]);

  const handlePreviewCustomers = async () => {
    try {
      const filterCriteria: any = {
        include_all: formData.filter_criteria.include_all,
      };

      if (!formData.filter_criteria.include_all) {
        if (formData.filter_criteria.service_types.length > 0) {
          filterCriteria.service_types = formData.filter_criteria.service_types;
        }
        if (formData.filter_criteria.last_service_days_min) {
          filterCriteria.last_service_days_min = parseInt(formData.filter_criteria.last_service_days_min);
        }
        if (formData.filter_criteria.last_service_days_max) {
          filterCriteria.last_service_days_max = parseInt(formData.filter_criteria.last_service_days_max);
        }
        if (formData.filter_criteria.min_total_spent) {
          filterCriteria.min_total_spent = parseFloat(formData.filter_criteria.min_total_spent);
        }
        if (formData.filter_criteria.max_total_spent) {
          filterCriteria.max_total_spent = parseFloat(formData.filter_criteria.max_total_spent);
        }
      }

      const response = await fetch('/api/campaigns/preview-customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filter_criteria: filterCriteria }),
      });

      const data = await response.json();
      if (response.ok) {
        setPreviewData(data);
        setShowPreview(true);
        // Pre-select all customers by default
        if (data.customers && data.customers.length > 0) {
          setSelectedCustomerIds(new Set(data.customers.map((c: any) => c._id)));
        } else {
          setSelectedCustomerIds(new Set());
        }
      } else {
        toast.error(data.error || 'Failed to preview customers');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const filterCriteria: any = {
        include_all: formData.filter_criteria.include_all,
      };

      if (!formData.filter_criteria.include_all) {
        if (formData.filter_criteria.service_types.length > 0) {
          filterCriteria.service_types = formData.filter_criteria.service_types;
        }
        if (formData.filter_criteria.last_service_days_min) {
          filterCriteria.last_service_days_min = parseInt(formData.filter_criteria.last_service_days_min);
        }
        if (formData.filter_criteria.last_service_days_max) {
          filterCriteria.last_service_days_max = parseInt(formData.filter_criteria.last_service_days_max);
        }
        if (formData.filter_criteria.min_total_spent) {
          filterCriteria.min_total_spent = parseFloat(formData.filter_criteria.min_total_spent);
        }
        if (formData.filter_criteria.max_total_spent) {
          filterCriteria.max_total_spent = parseFloat(formData.filter_criteria.max_total_spent);
        }
      }

      // Convert selected customer IDs set to array
      const selectedIdsArray = Array.from(selectedCustomerIds);
      
      const payload = {
        ...formData,
        filter_criteria: filterCriteria,
        scheduled_date: formData.scheduled_date || undefined,
        selected_customer_ids: selectedIdsArray.length > 0 ? selectedIdsArray : undefined,
      };

      const url = editingId 
        ? `/api/campaigns/${editingId}`
        : '/api/campaigns';
      const method = editingId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(editingId ? 'Campaign updated' : 'Campaign created');
        setShowModal(false);
        resetForm();
        fetchCampaigns();
      } else {
        toast.error(data.error || 'Failed to save campaign');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const handleEdit = (campaign: any) => {
    setEditingId(campaign._id);
    
    // Find the template if message_template matches a template's content
    const matchingTemplate = messageTemplates.find(t => t.content === campaign.message_template);
    if (matchingTemplate) {
      setSelectedTemplateId(matchingTemplate._id);
      setTemplateSearch(`${matchingTemplate.name} (${matchingTemplate.category})`);
    } else {
      setSelectedTemplateId('');
      setTemplateSearch('');
    }
    
    // Set campaign type search text
    const typeLabelsMap: Record<string, string> = {
      promotion: 'Promotion',
      reminder: 'Reminder',
      announcement: 'Announcement',
      birthday: 'Birthday',
      custom: 'Custom',
    };
    setCampaignTypeSearch(typeLabelsMap[campaign.type] || campaign.type);
    
    setFormData({
      name: campaign.name,
      type: campaign.type,
      message_template: campaign.message_template,
      status: campaign.status,
      scheduled_date: campaign.scheduled_date ? new Date(campaign.scheduled_date).toISOString().split('T')[0] : '',
      filter_criteria: {
        include_all: campaign.filter_criteria?.include_all || false,
        service_types: campaign.filter_criteria?.service_types || [],
        last_service_days_min: campaign.filter_criteria?.last_service_days_min?.toString() || '',
        last_service_days_max: campaign.filter_criteria?.last_service_days_max?.toString() || '',
        min_total_spent: campaign.filter_criteria?.min_total_spent?.toString() || '',
        max_total_spent: campaign.filter_criteria?.max_total_spent?.toString() || '',
      },
    });
    
    // Load selected customer IDs if they exist
    if (campaign.selected_customer_ids && campaign.selected_customer_ids.length > 0) {
      setSelectedCustomerIds(new Set(campaign.selected_customer_ids.map((id: any) => id.toString())));
    } else {
      setSelectedCustomerIds(new Set());
    }
    
    setShowModal(true);
  };

  const handleDelete = (id: string) => {
    setConfirmTitle('Delete Campaign');
    setConfirmMessage('Are you sure you want to delete this campaign?');
    setConfirmType('danger');
    setConfirmAction(() => async () => {
      setShowConfirmDialog(false);
      try {
        const response = await fetch(`/api/campaigns/${id}`, {
          method: 'DELETE',
        });

        const data = await response.json();

        if (response.ok) {
          toast.success('Campaign deleted');
          fetchCampaigns();
        } else {
          toast.error(data.error || 'Failed to delete campaign');
        }
      } catch (error) {
        toast.error('An error occurred');
      } finally {
        setConfirmAction(null);
      }
    });
    setShowConfirmDialog(true);
  };

  const handleSend = (id: string) => {
    setConfirmTitle('Send Campaign');
    setConfirmMessage('Are you sure you want to send this campaign? This will send WhatsApp messages to all selected customers.');
    setConfirmType('info');
    setConfirmAction(() => async () => {
      setShowConfirmDialog(false);
      setSending(id);
      try {
        const response = await fetch(`/api/campaigns/${id}/send`, {
          method: 'POST',
        });

        const data = await response.json();

        if (response.ok) {
          toast.success(data.message || 'Campaign sent successfully');
          fetchCampaigns();
        } else {
          toast.error(data.error || 'Failed to send campaign');
        }
      } catch (error) {
        toast.error('An error occurred');
      } finally {
        setSending(null);
        setConfirmAction(null);
      }
    });
    setShowConfirmDialog(true);
  };

  const handleTemplateSelect = async (templateId: string) => {
    if (!templateId) {
      setSelectedTemplateId('');
      setTemplateSearch('');
      return;
    }

    try {
      const response = await fetch(`/api/message-templates/${templateId}`);
      const data = await response.json();
      if (response.ok && data.template) {
        setSelectedTemplateId(templateId);
        setTemplateSearch(`${data.template.name} (${data.template.category})`);
        setFormData({
          ...formData,
          message_template: data.template.content,
          type: data.template.category, // Auto-set campaign type from template category
        });
        setShowTemplateDropdown(false);
        toast.success('Template loaded successfully');
      } else {
        toast.error('Failed to load template');
      }
    } catch (error) {
      toast.error('An error occurred while loading template');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'promotion',
      message_template: '',
      status: 'draft',
      scheduled_date: '',
      filter_criteria: {
        include_all: false,
        service_types: [],
        last_service_days_min: '',
        last_service_days_max: '',
        min_total_spent: '',
        max_total_spent: '',
      },
    });
    setEditingId(null);
    setPreviewData(null);
    setSelectedCustomerIds(new Set());
    setSelectedTemplateId('');
    setTemplateSearch('');
    setShowTemplateDropdown(false);
    setCampaignTypeSearch('');
    setShowCampaignTypeDropdown(false);
  };

  const openModal = () => {
    resetForm();
    setShowModal(true);
  };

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

  // Filter campaigns by search term
  const filteredCampaigns = campaigns.filter(campaign => {
    const searchLower = searchTerm.toLowerCase();
    return (
      campaign.name.toLowerCase().includes(searchLower) ||
      campaign.type.toLowerCase().includes(searchLower) ||
      campaign.message_template.toLowerCase().includes(searchLower)
    );
  });

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Campaigns</h1>
          {(userRole === 'owner' || userRole === 'admin') && (
            <button
              onClick={openModal}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
            >
              <Plus size={20} />
              Create Campaign
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search campaigns..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white placeholder-gray-400"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
            >
              <option value="all">All Status</option>
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
              <option value="sending">Sending</option>
              <option value="completed">Completed</option>
              <option value="paused">Paused</option>
            </select>
          </div>
        </div>

        {/* Campaigns Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Recipients</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sent</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Created</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredCampaigns.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                      No campaigns found. Click &quot;Create Campaign&quot; to create one.
                    </td>
                  </tr>
                ) : (
                  filteredCampaigns.map((campaign) => (
                    <tr key={campaign._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {campaign.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {typeLabels[campaign.type] || campaign.type}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={`px-2 py-1 rounded-full text-xs ${statusColors[campaign.status] || 'bg-gray-100 text-gray-800'}`}>
                          {campaign.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {campaign.total_recipients || 0}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {campaign.sent_count || 0} / {campaign.total_recipients || 0}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(campaign.created_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex gap-2">
                          <Link
                            href={`/campaigns/${campaign._id}`}
                            className="text-blue-600 hover:text-blue-900"
                            title="View Details"
                          >
                            <Eye size={18} />
                          </Link>
                          {(userRole === 'owner' || userRole === 'admin') && (
                            <>
                              {campaign.status === 'draft' && (
                                <button
                                  onClick={() => handleEdit(campaign)}
                                  className="text-green-600 hover:text-green-900"
                                  title="Edit"
                                >
                                  <Edit size={18} />
                                </button>
                              )}
                              {(campaign.status === 'draft' || campaign.status === 'scheduled') && (
                                <button
                                  onClick={() => handleSend(campaign._id)}
                                  disabled={sending === campaign._id}
                                  className="text-purple-600 hover:text-purple-900 disabled:opacity-50"
                                  title="Send Campaign"
                                >
                                  <Send size={18} />
                                </button>
                              )}
                              {campaign.status === 'draft' && (
                                <button
                                  onClick={() => handleDelete(campaign._id)}
                                  className="text-red-600 hover:text-red-900"
                                  title="Delete"
                                >
                                  <Trash2 size={18} />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Create/Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[95vh] overflow-y-auto">
              {/* Header */}
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center z-10">
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingId ? 'Edit Campaign' : 'Create New Campaign'}
                </h2>
                <button
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {/* Section 1: Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                    Basic Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Campaign Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g., Summer Service Offer 2024"
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white placeholder-gray-400"
                      />
                    </div>
                    <div className="campaign-type-search-container relative">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Campaign Type <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          required
                          value={campaignTypeSearch}
                          onChange={(e) => {
                            setCampaignTypeSearch(e.target.value);
                            setShowCampaignTypeDropdown(true);
                            // If input is cleared, clear selection
                            if (!e.target.value) {
                              setFormData({ ...formData, type: '' });
                            }
                          }}
                          onFocus={() => setShowCampaignTypeDropdown(true)}
                          placeholder="Search or select campaign type..."
                          className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white placeholder-gray-400"
                        />
                        <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                        {showCampaignTypeDropdown && (
                          <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                            {(() => {
                              const campaignTypes = [
                                { value: 'promotion', label: 'Promotion' },
                                { value: 'reminder', label: 'Reminder' },
                                { value: 'announcement', label: 'Announcement' },
                                { value: 'birthday', label: 'Birthday' },
                                { value: 'custom', label: 'Custom' },
                              ];
                              
                              let filteredTypes = campaignTypes;
                              
                              // Filter if there's a search term
                              if (campaignTypeSearch.trim()) {
                                const searchTerm = campaignTypeSearch.toLowerCase();
                                filteredTypes = campaignTypes.filter(type => 
                                  type.label.toLowerCase().includes(searchTerm) ||
                                  type.value.toLowerCase().includes(searchTerm)
                                );
                              }
                              
                              if (filteredTypes.length === 0) {
                                return (
                                  <div className="px-4 py-3 text-sm text-gray-500">
                                    No campaign types found
                                  </div>
                                );
                              }
                              
                              return filteredTypes.map((type) => (
                                <div
                                  key={type.value}
                                  onClick={() => {
                                    setFormData({ ...formData, type: type.value });
                                    setCampaignTypeSearch(type.label);
                                    setShowCampaignTypeDropdown(false);
                                  }}
                                  className="px-4 py-3 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                                >
                                  <div className="font-medium text-gray-900">{type.label}</div>
                                </div>
                              ));
                            })()}
                          </div>
                        )}
                      </div>
                      {formData.type && (
                        <div className="mt-2 text-xs text-gray-600">
                          Selected: {(() => {
                            const typeLabels: Record<string, string> = {
                              promotion: 'Promotion',
                              reminder: 'Reminder',
                              announcement: 'Announcement',
                              birthday: 'Birthday',
                              custom: 'Custom',
                            };
                            return typeLabels[formData.type] || 'N/A';
                          })()}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Section 2: Message Template */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                    Message Template
                  </h3>
                  
                  {/* Template Selector */}
                  <div className="template-search-container relative">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Template (Optional)
                    </label>
                    <div className="flex gap-2">
                      <div className="flex-1 relative">
                        <input
                          type="text"
                          value={templateSearch}
                          onChange={(e) => {
                            setTemplateSearch(e.target.value);
                            setShowTemplateDropdown(true);
                            // If input is cleared, clear selection
                            if (!e.target.value) {
                              setSelectedTemplateId('');
                              setFormData({ ...formData, message_template: '' });
                            }
                          }}
                          onFocus={() => setShowTemplateDropdown(true)}
                          placeholder="Search or select template..."
                          className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white placeholder-gray-400"
                        />
                        <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                        {showTemplateDropdown && (
                          <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                            {(() => {
                              let filteredTemplates = messageTemplates;
                              
                              // Filter if there's a search term
                              if (templateSearch.trim()) {
                                const searchTerm = templateSearch.toLowerCase();
                                filteredTemplates = messageTemplates.filter(template => 
                                  template.name.toLowerCase().includes(searchTerm) ||
                                  template.category.toLowerCase().includes(searchTerm) ||
                                  (template.description && template.description.toLowerCase().includes(searchTerm))
                                );
                              }
                              
                              if (filteredTemplates.length === 0) {
                                return (
                                  <div className="px-4 py-3 text-sm text-gray-500">
                                    No templates found
                                  </div>
                                );
                              }
                              
                              return filteredTemplates.map((template) => (
                                <div
                                  key={template._id}
                                  onClick={() => handleTemplateSelect(template._id)}
                                  className="px-4 py-3 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                                >
                                  <div className="font-medium text-gray-900">{template.name}</div>
                                  <div className="text-sm text-gray-500">
                                    {template.category}
                                    {template.description && <span> • {template.description}</span>}
                                  </div>
                                </div>
                              ));
                            })()}
                          </div>
                        )}
                      </div>
                      {selectedTemplateId && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTemplateId('');
                            setTemplateSearch('');
                            setFormData({ ...formData, message_template: '' });
                          }}
                          className="px-4 py-2.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm font-medium"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Select a template to auto-fill the message, or write your own message below
                    </p>
                    {selectedTemplateId && (
                      <div className="mt-2 text-xs text-gray-600">
                        Selected: {messageTemplates.find(t => t._id === selectedTemplateId)?.name || 'N/A'}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      WhatsApp Message <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      required
                      rows={8}
                      value={formData.message_template}
                      onChange={(e) => setFormData({ ...formData, message_template: e.target.value })}
                      placeholder="Hi {customer_name}! Your vehicle {vehicle_no} is due for service. Last service: {last_service_date}. Visit us soon!"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white placeholder-gray-400 resize-none"
                    />
                    <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-xs font-semibold text-blue-900 mb-2">Available Placeholders:</p>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        <code className="bg-white px-2 py-1 rounded text-xs text-gray-700 border border-blue-200">&#123;customer_name&#125;</code>
                        <code className="bg-white px-2 py-1 rounded text-xs text-gray-700 border border-blue-200">&#123;vehicle_no&#125;</code>
                        <code className="bg-white px-2 py-1 rounded text-xs text-gray-700 border border-blue-200">&#123;phone_number&#125;</code>
                        <code className="bg-white px-2 py-1 rounded text-xs text-gray-700 border border-blue-200">&#123;last_service_date&#125;</code>
                        <code className="bg-white px-2 py-1 rounded text-xs text-gray-700 border border-blue-200">&#123;next_due_date&#125;</code>
                        <code className="bg-white px-2 py-1 rounded text-xs text-gray-700 border border-blue-200">&#123;total_spent&#125;</code>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 3: Customer Targeting */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                    Target Customers
                  </h3>
                  
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <label className="flex items-center space-x-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.filter_criteria.include_all}
                        onChange={(e) => setFormData({
                          ...formData,
                          filter_criteria: {
                            ...formData.filter_criteria,
                            include_all: e.target.checked,
                          },
                        })}
                        className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm font-medium text-gray-700">Send to all customers</span>
                    </label>
                  </div>

                  {!formData.filter_criteria.include_all && (
                    <div className="space-y-5 bg-gray-50 p-5 rounded-lg border border-gray-200">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                          Filter by Service Types
                        </label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-h-40 overflow-y-auto p-2 bg-white rounded border border-gray-200">
                          {serviceTypes.map((st) => (
                            <label key={st._id} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
                              <input
                                type="checkbox"
                                checked={formData.filter_criteria.service_types.includes(st.name)}
                                onChange={(e) => {
                                  const current = formData.filter_criteria.service_types;
                                  if (e.target.checked) {
                                    setFormData({
                                      ...formData,
                                      filter_criteria: {
                                        ...formData.filter_criteria,
                                        service_types: [...current, st.name],
                                      },
                                    });
                                  } else {
                                    setFormData({
                                      ...formData,
                                      filter_criteria: {
                                        ...formData.filter_criteria,
                                        service_types: current.filter(t => t !== st.name),
                                      },
                                    });
                                  }
                                }}
                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                              />
                              <span className="text-sm text-gray-700">{st.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Last Service (Minimum Days)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={formData.filter_criteria.last_service_days_min}
                            onChange={(e) => setFormData({
                              ...formData,
                              filter_criteria: {
                                ...formData.filter_criteria,
                                last_service_days_min: e.target.value,
                              },
                            })}
                            placeholder="e.g., 30"
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white placeholder-gray-400"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Last Service (Maximum Days)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={formData.filter_criteria.last_service_days_max}
                            onChange={(e) => setFormData({
                              ...formData,
                              filter_criteria: {
                                ...formData.filter_criteria,
                                last_service_days_max: e.target.value,
                              },
                            })}
                            placeholder="e.g., 180"
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white placeholder-gray-400"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Minimum Total Spent (₹)
                          </label>
                          <input
                            type="number"
                            step="1"
                            min="0"
                            value={formData.filter_criteria.min_total_spent}
                            onChange={(e) => setFormData({
                              ...formData,
                              filter_criteria: {
                                ...formData.filter_criteria,
                                min_total_spent: e.target.value,
                              },
                            })}
                            placeholder="e.g., 1000"
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white placeholder-gray-400"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Maximum Total Spent (₹)
                          </label>
                          <input
                            type="number"
                            step="1"
                            min="0"
                            value={formData.filter_criteria.max_total_spent}
                            onChange={(e) => setFormData({
                              ...formData,
                              filter_criteria: {
                                ...formData.filter_criteria,
                                max_total_spent: e.target.value,
                              },
                            })}
                            placeholder="e.g., 50000"
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white placeholder-gray-400"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handlePreviewCustomers}
                        className="w-full px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 font-medium"
                      >
                        <Users size={18} />
                        Preview Matching Customers
                      </button>
                    </div>
                  )}

                  {showPreview && previewData && (
                    <div className="p-4 bg-green-50 border-2 border-green-200 rounded-lg">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-sm font-bold text-green-900">
                          Total Matching Customers: <span className="text-lg">{previewData.total_customers}</span>
                        </p>
                        <p className="text-sm font-medium text-green-800">
                          Selected: <span className="text-lg">{selectedCustomerIds.size}</span> / {previewData.total_customers}
                        </p>
                      </div>
                      
                      {previewData.customers && previewData.customers.length > 0 && (
                        <div className="mt-4">
                          {/* Select All Checkbox */}
                          <div className="mb-3 pb-3 border-b border-green-300">
                            <label className="flex items-center space-x-3 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={selectedCustomerIds.size === previewData.customers.length && previewData.customers.length > 0}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    // Select all
                                    setSelectedCustomerIds(new Set(previewData.customers.map((c: any) => c._id)));
                                  } else {
                                    // Deselect all
                                    setSelectedCustomerIds(new Set());
                                  }
                                }}
                                className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                              />
                              <span className="text-sm font-semibold text-green-900">
                                {selectedCustomerIds.size === previewData.customers.length ? 'Deselect All' : 'Select All'} ({previewData.customers.length} customers)
                              </span>
                            </label>
                          </div>
                          
                          {/* Customer List with Checkboxes */}
                          <div className="max-h-96 overflow-y-auto bg-white rounded border border-green-200">
                            <table className="min-w-full divide-y divide-gray-200">
                              <thead className="bg-gray-50 sticky top-0">
                                <tr>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase w-12">
                                    <input
                                      type="checkbox"
                                      checked={selectedCustomerIds.size === previewData.customers.length && previewData.customers.length > 0}
                                      onChange={(e) => {
                                        if (e.target.checked) {
                                          setSelectedCustomerIds(new Set(previewData.customers.map((c: any) => c._id)));
                                        } else {
                                          setSelectedCustomerIds(new Set());
                                        }
                                      }}
                                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                    />
                                  </th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Vehicle No</th>
                                </tr>
                              </thead>
                              <tbody className="bg-white divide-y divide-gray-200">
                                {previewData.customers.map((customer: any) => (
                                  <tr key={customer._id} className="hover:bg-gray-50">
                                    <td className="px-4 py-2">
                                      <input
                                        type="checkbox"
                                        checked={selectedCustomerIds.has(customer._id)}
                                        onChange={(e) => {
                                          const newSelected = new Set(selectedCustomerIds);
                                          if (e.target.checked) {
                                            newSelected.add(customer._id);
                                          } else {
                                            newSelected.delete(customer._id);
                                          }
                                          setSelectedCustomerIds(newSelected);
                                        }}
                                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                      />
                                    </td>
                                    <td className="px-4 py-2 text-sm text-gray-900">{customer.name}</td>
                                    <td className="px-4 py-2 text-sm text-gray-900">{customer.phone}</td>
                                    <td className="px-4 py-2 text-sm text-gray-900">{customer.vehicle_no}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          
                          {previewData.customers.length === 0 && (
                            <p className="text-sm text-gray-500 text-center py-4">No customers match the filter criteria.</p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Section 4: Schedule & Status */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                    Schedule & Status
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Scheduled Date & Time (Optional)
                      </label>
                      <input
                        type="datetime-local"
                        value={formData.scheduled_date}
                        onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white"
                      />
                      <p className="text-xs text-gray-500 mt-1">Leave empty to send immediately</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Campaign Status
                      </label>
                      <select
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white"
                      >
                        <option value="draft">Draft</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="paused">Paused</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      resetForm();
                    }}
                    className="px-6 py-2.5 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 hover:border-gray-400 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm"
                  >
                    {editingId ? 'Update Campaign' : 'Create Campaign'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Confirmation Dialog */}
        <ConfirmDialog
          isOpen={showConfirmDialog}
          title={confirmTitle}
          message={confirmMessage}
          confirmText="Confirm"
          cancelText="Cancel"
          type={confirmType}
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
      </div>
    </Layout>
  );
}

