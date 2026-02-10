'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import { FileText, Send, Download, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate, formatCurrency } from '@/lib/utils';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedService, setSelectedService] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');
  const [showServiceDropdown, setShowServiceDropdown] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null);
  const [formData, setFormData] = useState({
    discount_amount: '0',
    gst_rate: '18',
    is_interstate: false,
  });

  useEffect(() => {
    fetchInvoices();
    fetchServices();
  }, []);

  // Close service dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.service-search-container')) {
        setShowServiceDropdown(false);
      }
    };

    if (showServiceDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showServiceDropdown]);

  const fetchInvoices = async () => {
    try {
      const response = await fetch('/api/invoices');
      const data = await response.json();
      if (response.ok) {
        setInvoices(data.invoices || []);
      }
    } catch (error) {
      toast.error('Failed to fetch invoices');
    } finally {
      setLoading(false);
    }
  };

  const fetchServices = async () => {
    try {
      const [servicesResponse, invoicesResponse] = await Promise.all([
        fetch('/api/services?limit=1000'),
        fetch('/api/invoices'),
      ]);
      
      const servicesData = await servicesResponse.json();
      const invoicesData = await invoicesResponse.json();
      
      if (servicesResponse.ok && invoicesResponse.ok) {
        // Get all services with invoice status
        const allServices = servicesData.services || [];
        const invoicedServiceIds = (invoicesData.invoices || []).map((inv: any) => {
          const serviceId = inv.service_id?._id || inv.service_id;
          return serviceId?.toString ? serviceId.toString() : String(serviceId);
        });
        
        // Add invoice status to each service
        const servicesWithStatus = allServices.map((service: any) => ({
          ...service,
          hasInvoice: invoicedServiceIds.includes(String(service._id)),
        }));
        
        // Sort: services without invoices first, then by date
        servicesWithStatus.sort((a: any, b: any) => {
          if (a.hasInvoice !== b.hasInvoice) {
            return a.hasInvoice ? 1 : -1;
          }
          return new Date(b.service_date).getTime() - new Date(a.service_date).getTime();
        });
        
        setServices(servicesWithStatus);
      }
    } catch (error) {
      console.error('Failed to fetch services:', error);
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService) {
      toast.error('Please select a service');
      return;
    }

    try {
      const response = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: selectedService,
          discount_amount: parseFloat(formData.discount_amount) || 0,
          gst_rate: parseFloat(formData.gst_rate) || 18,
          is_interstate: formData.is_interstate,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('Invoice created successfully');
        setShowModal(false);
        setSelectedService('');
        setServiceSearch('');
        setFormData({ discount_amount: '0', gst_rate: '18', is_interstate: false });
        fetchInvoices();
        fetchServices();
      } else {
        toast.error(data.error || 'Failed to create invoice');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const handleDownloadInvoice = async (invoiceId: string, invoiceNo: string) => {
    try {
      const response = await fetch(`/api/invoices/${invoiceId}/download`);
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Invoice-${invoiceNo}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success('Invoice downloaded successfully');
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to download invoice');
      }
    } catch (error) {
      toast.error('An error occurred while downloading invoice');
    }
  };

  const handleSendInvoice = (invoiceId: string) => {
    setConfirmAction(() => async () => {
      setShowConfirmDialog(false);
      try {
        const response = await fetch(`/api/invoices/${invoiceId}/send`, {
          method: 'POST',
        });

        const data = await response.json();

        if (response.ok && data.success) {
          toast.success('Invoice sent successfully via WhatsApp');
          fetchInvoices();
        } else {
          toast.error(data.message || data.error || 'Failed to send invoice');
        }
      } catch (error) {
        toast.error('An error occurred');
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

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Invoices</h1>
          <button
            onClick={() => {
              setServiceSearch('');
              setSelectedService('');
              setShowModal(true);
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
          >
            <FileText size={20} />
            Create Invoice
          </button>
        </div>

        {/* Invoices Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Invoice No</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Service Details</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Final Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {invoices.map((invoice) => (
                  <tr key={invoice._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {invoice.invoice_no}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="font-medium">{invoice.service_id?.user_id?.name || 'N/A'}</div>
                      {invoice.service_id?.user_id?.vehicle_no && (
                        <div className="text-xs text-gray-500">{invoice.service_id.user_id.vehicle_no}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div className="font-medium">{invoice.service_id?.service_type || 'N/A'}</div>
                      <div className="text-xs text-gray-500">
                        {invoice.service_id?.service_date ? formatDate(invoice.service_id.service_date) : 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatCurrency(invoice.total_amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {formatCurrency(invoice.final_amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {invoice.sent_on_whatsapp ? (
                        <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                          Sent
                        </span>
                      ) : (
                        <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs">
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleDownloadInvoice(invoice._id, invoice.invoice_no)}
                          className="text-green-600 hover:text-green-900 flex items-center gap-1"
                          title="Download Invoice"
                        >
                          <Download size={18} />
                        </button>
                        {!invoice.sent_on_whatsapp && (
                          <button
                            onClick={() => handleSendInvoice(invoice._id)}
                            className="text-blue-600 hover:text-blue-900 flex items-center gap-1"
                            title="Send via WhatsApp"
                          >
                            <Send size={18} />
                          </button>
                        )}
                        {invoice.sent_on_whatsapp && (
                          <span className="text-xs text-gray-500" title={`Sent on ${invoice.sent_at ? new Date(invoice.sent_at).toLocaleString() : 'N/A'}`}>
                            Sent
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Create Invoice Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg p-6 max-w-md w-full">
              <h2 className="text-xl font-bold mb-4">Create Invoice</h2>
              <form onSubmit={handleCreateInvoice} className="space-y-4">
                <div className="service-search-container relative">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Service *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={serviceSearch}
                      onChange={(e) => {
                        setServiceSearch(e.target.value);
                        setShowServiceDropdown(true);
                        // If input is cleared, clear selection
                        if (!e.target.value) {
                          setSelectedService('');
                        }
                      }}
                      onFocus={() => setShowServiceDropdown(true)}
                      placeholder="Search service by customer name, vehicle, or service type..."
                      className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white placeholder-gray-400"
                    />
                    <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                    {showServiceDropdown && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                        {(() => {
                          let filteredServices = services;
                          
                          // Filter if there's a search term
                          if (serviceSearch.trim()) {
                            const searchTerm = serviceSearch.toLowerCase();
                            filteredServices = services.filter(service => {
                              const customerName = (service.user_id?.name || '').toLowerCase();
                              const vehicleNo = (service.user_id?.vehicle_no || '').toLowerCase();
                              const serviceType = (service.service_type || '').toLowerCase();
                              const mobile = (service.user_id?.mobile || '').toLowerCase();
                              return customerName.includes(searchTerm) || 
                                     vehicleNo.includes(searchTerm) || 
                                     serviceType.includes(searchTerm) ||
                                     mobile.includes(searchTerm);
                            });
                          }
                          
                          if (filteredServices.length === 0) {
                            return (
                              <div className="px-4 py-3 text-sm text-gray-500">
                                No services found
                              </div>
                            );
                          }
                          
                          return filteredServices.map((service) => (
                            <div
                              key={service._id}
                              onClick={() => {
                                if (service.hasInvoice) {
                                  toast.error('This service already has an invoice');
                                  return;
                                }
                                setSelectedService(service._id);
                                const serviceDate = new Date(service.service_date).toLocaleDateString();
                                setServiceSearch(`${service.user_id?.name || 'N/A'} - ${service.service_type} - ₹${service.amount_paid || 0} - ${serviceDate}`);
                                setShowServiceDropdown(false);
                              }}
                              className={`px-4 py-3 cursor-pointer border-b border-gray-100 last:border-b-0 ${
                                service.hasInvoice 
                                  ? 'bg-gray-100 opacity-60 cursor-not-allowed' 
                                  : 'hover:bg-blue-50'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <div className="font-medium text-gray-900">
                                    {service.user_id?.name || 'N/A'}
                                    {service.hasInvoice && (
                                      <span className="ml-2 text-xs px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded-full">
                                        Invoice Exists
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-sm text-gray-500">
                                    {service.service_type} • ₹{formatCurrency(service.amount_paid || 0)}
                                    {service.user_id?.vehicle_no && <span> • {service.user_id.vehicle_no}</span>}
                                  </div>
                                  <div className="text-xs text-gray-400 mt-1">
                                    Service Date: {new Date(service.service_date).toLocaleDateString()}
                                    {service.user_id?.mobile && <span> • {service.user_id.mobile}</span>}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                    )}
                  </div>
                  {selectedService && (() => {
                    const selected = services.find(s => s._id === selectedService);
                    if (!selected) return null;
                    return (
                      <div className="mt-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="text-sm font-medium text-gray-900">Selected Service:</div>
                        <div className="text-xs text-gray-700 mt-1">
                          <div><strong>Customer:</strong> {selected.user_id?.name || 'N/A'}</div>
                          <div><strong>Vehicle:</strong> {selected.user_id?.vehicle_no || 'N/A'}</div>
                          <div><strong>Service Type:</strong> {selected.service_type}</div>
                          <div><strong>Service Date:</strong> {new Date(selected.service_date).toLocaleDateString()}</div>
                          <div><strong>Total Amount:</strong> ₹{formatCurrency(selected.amount_paid || 0)}</div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Discount Amount
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={formData.discount_amount}
                    onChange={(e) => setFormData({ ...formData, discount_amount: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white placeholder-gray-400"
                    placeholder="Enter discount amount"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    GST Rate (%)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={formData.gst_rate}
                    onChange={(e) => setFormData({ ...formData, gst_rate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white placeholder-gray-400"
                    placeholder="Default: 18"
                  />
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_interstate"
                    checked={formData.is_interstate}
                    onChange={(e) => setFormData({ ...formData, is_interstate: e.target.checked })}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="is_interstate" className="ml-2 block text-sm text-gray-700">
                    Interstate (IGST)
                  </label>
                </div>
                <div className="flex gap-3 justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setServiceSearch('');
                      setSelectedService('');
                    }}
                    className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Create Invoice
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Confirmation Dialog */}
        <ConfirmDialog
          isOpen={showConfirmDialog}
          title="Send Invoice via WhatsApp"
          message="Are you sure you want to send this invoice via WhatsApp?"
          confirmText="Send"
          cancelText="Cancel"
          type="info"
          onConfirm={() => {
            if (confirmAction) {
              confirmAction();
              setConfirmAction(null);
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

