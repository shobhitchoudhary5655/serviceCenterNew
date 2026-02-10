'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Layout from '@/components/Layout';
import { Plus, Search, Edit2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { formatDate, formatCurrency } from '@/lib/utils';

export default function ServicesPage() {
  const [services, setServices] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [stock, setStock] = useState<any[]>([]);
  const [productPrices, setProductPrices] = useState<any[]>([]);
  const [serviceTypes, setServiceTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  // State for product search and dropdowns - nested by serviceType and index
  const [productSearch, setProductSearch] = useState<Record<string, Record<number, string>>>({});
  const [showProductDropdown, setShowProductDropdown] = useState<Record<string, Record<number, boolean>>>({});
  const [formData, setFormData] = useState({
    user_id: '',
    service_date: new Date().toISOString().split('T')[0],
    service_types: [] as string[], // Multiple service types
    service_prices: {} as Record<string, string>, // Price for each service type
    labour_charge: '',
    amount_paid: '',
    next_due_date: '',
    products_used: [] as any[],
    // Dynamic products stored by service type name
    service_products: {} as Record<string, Array<{ name: string; price: string; quantity: string }>>,
    // Services without products (manual price entry)
    service_prices_manual: {} as Record<string, string>,
  });

  const fetchServices = useCallback(async () => {
    try {
      const response = await fetch('/api/services');
      const data = await response.json();
      if (response.ok) {
        setServices(data.services || []);
      }
    } catch (error) {
      toast.error('Failed to fetch services');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCustomers = useCallback(async () => {
    try {
      const response = await fetch('/api/users?limit=1000');
      const data = await response.json();
      if (response.ok) {
        setCustomers(data.users || []);
      }
    } catch (error) {
      console.error('Failed to fetch customers:', error);
    }
  }, []);

  const fetchStock = useCallback(async () => {
    try {
      const response = await fetch('/api/stock?limit=1000');
      const data = await response.json();
      if (response.ok) {
        setStock(data.stocks || []);
      }
    } catch (error) {
      console.error('Failed to fetch stock:', error);
    }
  }, []);

  const fetchProductPrices = useCallback(async () => {
    try {
      // Only fetch active product prices for service creation
      const response = await fetch('/api/product-prices?is_active=true');
      const data = await response.json();
      if (response.ok) {
        // Filter to only active products (double check)
        const activeProducts = (data.productPrices || []).filter((p: any) => p.is_active === true);
        setProductPrices(activeProducts);
      }
    } catch (error) {
      console.error('Failed to fetch product prices:', error);
    }
  }, []);

  const fetchServiceTypes = useCallback(async () => {
    try {
      // Only fetch active service types
      const response = await fetch('/api/service-types?is_active=true');
      const data = await response.json();
      if (response.ok) {
        setServiceTypes(data.serviceTypes || []);
      }
    } catch (error) {
      console.error('Failed to fetch service types:', error);
    }
  }, []);

  useEffect(() => {
    fetchServices();
    fetchCustomers();
    fetchStock();
    fetchProductPrices();
    fetchServiceTypes();
  }, [fetchServices, fetchCustomers, fetchStock, fetchProductPrices, fetchServiceTypes]);

  // Close customer dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.customer-search-container')) {
        setShowCustomerDropdown(false);
      }
    };

    if (showCustomerDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showCustomerDropdown]);


  // Helper function to convert service type name to product type name
  const getProductTypeFromServiceType = (serviceType: string): string | null => {
    // Remove common suffixes like "_change", "_service", etc.
    // e.g., "tyre_change" -> "tyre", "oil_change" -> "oil", "battery_change" -> "battery"
    let productType = serviceType
      .replace(/_change$/, '')
      .replace(/_service$/, '')
      .replace(/_work$/, '');
    
    // Return null if no product type should be matched (services without products)
    return productType;
  };

  // Calculate total amount automatically
  const calculateTotal = useCallback(() => {
    const labour = parseFloat(formData.labour_charge) || 0;
    
    // Helper function to calculate total for any product array
    const calculateProductTotal = (products: Array<{ price: string; quantity: string }>) => {
      return products.reduce((sum, product) => {
        const unitPrice = parseFloat(product.price) || 0;
        const quantity = parseFloat(product.quantity || '1');
        return sum + (unitPrice * quantity);
      }, 0);
    };
    
    // Sum all service products dynamically
    let serviceProductsTotal = 0;
    Object.values(formData.service_products).forEach(products => {
      serviceProductsTotal += calculateProductTotal(products);
    });
    
    // Sum manual service prices (for services without products)
    const manualServicesTotal = Object.values(formData.service_prices_manual).reduce(
      (sum, price) => sum + (parseFloat(price) || 0),
      0
    );
    
    return labour + serviceProductsTotal + manualServicesTotal;
  }, [
    formData.labour_charge,
    formData.service_products,
    formData.service_prices_manual,
  ]);

  // Update total when relevant fields change
  useEffect(() => {
    const total = calculateTotal();
    if (total > 0) {
      setFormData(prev => ({ ...prev, amount_paid: total.toString() }));
    }
  }, [calculateTotal]);

  const handleServiceTypeToggle = (serviceType: string) => {
    setFormData(prev => {
      const isSelected = prev.service_types.includes(serviceType);
      const newTypes = isSelected
        ? prev.service_types.filter(t => t !== serviceType)
        : [...prev.service_types, serviceType];
      
      // Create new service prices and products objects
      const newServicePrices = { ...prev.service_prices };
      const newServiceProducts = { ...prev.service_products };
      const newServicePricesManual = { ...prev.service_prices_manual };
      
      if (isSelected) {
        // Removing service type - clear associated products and prices
        delete newServiceProducts[serviceType];
        delete newServicePricesManual[serviceType];
        delete newServicePrices[serviceType];
      } else {
        // Adding service type - initialize empty products array
        newServiceProducts[serviceType] = [];
      }
      
      return {
        ...prev,
        service_types: newTypes,
        service_prices: newServicePrices,
        service_products: newServiceProducts,
        service_prices_manual: newServicePricesManual,
      };
    });
  };

  const updateServicePrice = (serviceType: string, price: string) => {
    setFormData(prev => ({
      ...prev,
      service_prices: {
        ...prev.service_prices,
        [serviceType]: price,
      },
    }));
  };

  // Generic functions for products by service type
  const addProduct = (serviceType: string) => {
    setFormData(prev => {
      const newProduct = { name: '', price: '', quantity: '1' };
      const currentProducts = prev.service_products[serviceType] || [];
      
      return {
        ...prev,
        service_products: {
          ...prev.service_products,
          [serviceType]: [...currentProducts, newProduct],
        },
      };
    });
  };

  const updateProduct = (serviceType: string, index: number, field: 'name' | 'price' | 'quantity', value: string) => {
    setFormData(prev => {
      const currentProducts = prev.service_products[serviceType] || [];
      
      return {
        ...prev,
        service_products: {
          ...prev.service_products,
          [serviceType]: currentProducts.map((product, i) => 
            i === index ? { ...product, [field]: value } : product
          ),
        },
      };
    });
  };

  const removeProduct = (serviceType: string, index: number) => {
    setFormData(prev => {
      const currentProducts = prev.service_products[serviceType] || [];
      
      return {
        ...prev,
        service_products: {
          ...prev.service_products,
          [serviceType]: currentProducts.filter((_, i) => i !== index),
        },
      };
    });
  };

  const resetForm = () => {
    setFormData({
      user_id: '',
      service_date: new Date().toISOString().split('T')[0],
      service_types: [],
      service_prices: {},
      labour_charge: '',
      amount_paid: '',
      next_due_date: '',
      products_used: [],
      service_products: {},
      service_prices_manual: {},
    });
    setCustomerSearch('');
    setShowCustomerDropdown(false);
    setProductSearch({});
    setShowProductDropdown({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.user_id) {
      toast.error('Please select a customer');
      return;
    }
    
    if (formData.service_types.length === 0) {
      toast.error('Please select at least one service type');
      return;
    }
    
    try {
      // Calculate total parts charge - use same logic as calculateTotal but exclude labour
      const calculateProductTotal = (products: Array<{ price: string; quantity: string }>) => {
        return products.reduce((sum, product) => {
          const unitPrice = parseFloat(product.price) || 0;
          const quantity = parseFloat(product.quantity || '1');
          return sum + (unitPrice * quantity);
        }, 0);
      };

      // Calculate total from all service products dynamically
      let serviceProductsTotal = 0;
      Object.values(formData.service_products).forEach(products => {
        serviceProductsTotal += calculateProductTotal(products);
      });
      
      const manualServicesTotal = Object.values(formData.service_prices_manual).reduce(
        (sum, price) => sum + (parseFloat(price) || 0),
        0
      );

      const totalParts = serviceProductsTotal + manualServicesTotal;
      
      // Build service_details dynamically
      const serviceDetails: any = {
        service_types: formData.service_types,
        service_products: {},
        manual_services: formData.service_prices_manual,
      };
      
      // Add products for each service type
      Object.entries(formData.service_products).forEach(([serviceType, products]) => {
        const filteredProducts = products.filter(p => p.name && p.price);
        if (filteredProducts.length > 0) {
          serviceDetails.service_products[serviceType] = filteredProducts;
        }
      });
      
      const response = await fetch('/api/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: formData.user_id,
          service_date: formData.service_date,
          service_type: formData.service_types.join(', '), // Combine multiple types
          labour_charge: parseFloat(formData.labour_charge) || 0,
          parts_charge: totalParts,
          amount_paid: calculateTotal(),
          next_due_date: formData.next_due_date || undefined,
          products_used: formData.products_used,
          // Store service details as metadata (dynamic structure)
          service_details: serviceDetails,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('Service added successfully');
        setShowModal(false);
        // Reset form only after successful save
        resetForm();
        fetchServices();
      } else {
        toast.error(data.error || 'Failed to add service');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const addStockProduct = () => {
    setFormData({
      ...formData,
      products_used: [...formData.products_used, { stock_id: '', quantity_used: '' }],
    });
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
          <h1 className="text-3xl font-bold text-gray-900">Services</h1>
          <button
            onClick={() => {
              // Always reset form to fresh state when opening modal
              resetForm();
              setShowModal(true);
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
          >
            <Plus size={20} />
            Add Service
          </button>
        </div>

        {/* Services Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Service Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Next Due</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {services.map((service) => (
                  <tr key={service._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(service.service_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {service.user_id?.name || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                        {service.service_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {formatCurrency(service.amount_paid)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {service.next_due_date ? formatDate(service.next_due_date) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <Link
                        href={`/services/${service._id}`}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Service Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg p-6 max-w-5xl w-full max-h-[90vh] overflow-y-auto">
              <h2 className="text-xl font-bold mb-4">Add New Service</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="relative customer-search-container">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Customer *
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={customerSearch}
                        onChange={(e) => {
                          setCustomerSearch(e.target.value);
                          setShowCustomerDropdown(true);
                          // If input is cleared, clear selection
                          if (!e.target.value) {
                            setFormData({ ...formData, user_id: '' });
                          }
                        }}
                        onFocus={() => setShowCustomerDropdown(true)}
                        placeholder="Search customer by name, vehicle, or mobile..."
                        className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white placeholder-gray-400"
                      />
                      <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                      {showCustomerDropdown && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                          {(() => {
                            let filteredCustomers = customers;
                            
                            // Filter customers if there's a search term
                            if (customerSearch.trim()) {
                              const searchTerm = customerSearch.toLowerCase();
                              filteredCustomers = customers.filter(customer => {
                                const name = (customer.name || '').toLowerCase();
                                const vehicleNo = (customer.vehicle_no || '').toLowerCase();
                                const mobile = (customer.mobile || '').toLowerCase();
                                return name.includes(searchTerm) || 
                                       vehicleNo.includes(searchTerm) || 
                                       mobile.includes(searchTerm);
                              });
                            }
                            
                            if (filteredCustomers.length === 0) {
                              return (
                                <div className="px-4 py-3 text-sm text-gray-500">
                                  No customers found
                                </div>
                              );
                            }
                            
                            return filteredCustomers.map((customer) => (
                              <div
                                key={customer._id}
                                onClick={() => {
                                  setFormData({ ...formData, user_id: customer._id });
                                  setCustomerSearch(`${customer.name}${customer.vehicle_no ? ' - ' + customer.vehicle_no : ''}${customer.mobile ? ' (' + customer.mobile + ')' : ''}`);
                                  setShowCustomerDropdown(false);
                                }}
                                className="px-4 py-3 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                              >
                                <div className="font-medium text-gray-900">{customer.name}</div>
                                <div className="text-sm text-gray-500">
                                  {customer.vehicle_no && <span>{customer.vehicle_no}</span>}
                                  {customer.vehicle_no && customer.mobile && <span> • </span>}
                                  {customer.mobile && <span>{customer.mobile}</span>}
                                </div>
                              </div>
                            ));
                          })()}
                        </div>
                      )}
                    </div>
                    {formData.user_id && (
                      <div className="mt-2 text-xs text-gray-600">
                        Selected: {customers.find(c => c._id === formData.user_id)?.name || 'N/A'}
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Service Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.service_date}
                      onChange={(e) => setFormData({ ...formData, service_date: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
                    />
                  </div>
                </div>

                {/* Service Types - Multiple Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Service Types * (Select multiple)
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {serviceTypes.length === 0 ? (
                      <p className="text-sm text-gray-500 italic">
                        No service types available. Add them in Service Types page.
                      </p>
                    ) : (
                      serviceTypes.map((serviceType) => (
                        <label
                          key={serviceType._id}
                          className="flex items-center space-x-2 cursor-pointer p-2 border rounded-lg hover:bg-gray-50"
                        >
                          <input
                            type="checkbox"
                            checked={formData.service_types.includes(serviceType.name)}
                            onChange={() => handleServiceTypeToggle(serviceType.name)}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                          />
                          <span className="text-sm text-gray-700">{serviceType.label}</span>
                        </label>
                      ))
                    )}
                  </div>
                </div>

                {/* Service Price Fields - Show price input for each selected service */}
                {formData.service_types.length > 0 && (
                  <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                    <label className="block text-sm font-medium text-gray-700">
                      Service Prices *
                    </label>
                    {(() => {
                      // Create service labels map from database (once, outside map)
                      const serviceLabels: Record<string, string> = {};
                      serviceTypes.forEach(st => {
                        serviceLabels[st.name] = st.label;
                      });
                      
                      return formData.service_types.map((serviceType) => {
                        // Get service label from database service types
                        const serviceTypeData = serviceTypes.find(st => st.name === serviceType);
                        const serviceLabel = serviceTypeData?.label || serviceType;

                      // Dynamically determine if this service type should show product selection
                      const productTypeName = getProductTypeFromServiceType(serviceType);
                      
                      // Check if products exist for this service type
                      if (productTypeName) {
                        // Filter products by product type name (case-insensitive)
                        const products = productPrices.filter(p => {
                          if (!p.is_active) return false;
                          
                          // Get product type name - handle both populated object and string/ID
                          let pTypeName = '';
                          if (p.product_type) {
                            if (typeof p.product_type === 'object' && p.product_type.name) {
                              pTypeName = p.product_type.name;
                            } else if (typeof p.product_type === 'string') {
                              pTypeName = p.product_type;
                            }
                          }
                          
                          // Normalize for comparison (case-insensitive, trim whitespace)
                          const normalizedTypeName = pTypeName.toLowerCase().trim();
                          const normalizedProductType = productTypeName.toLowerCase().trim();
                          
                          return normalizedTypeName === normalizedProductType;
                        });
                        
                        // Get products for this service type
                        const productArray = formData.service_products[serviceType] || [];

                        const handleProductNameChange = (index: number, value: string) => {
                          updateProduct(serviceType, index, 'name', value);
                          
                          // Update search state
                          setProductSearch(prev => ({
                            ...prev,
                            [serviceType]: {
                              ...(prev[serviceType] || {}),
                              [index]: value,
                            },
                          }));
                          
                          // Show dropdown when typing
                          if (value.trim()) {
                            setShowProductDropdown(prev => ({
                              ...prev,
                              [serviceType]: {
                                ...(prev[serviceType] || {}),
                                [index]: true,
                              },
                            }));
                          }
                          
                          // Try to find and auto-fill price if product exists
                          const matchingProduct = products.find(p => 
                            p.product_name.toLowerCase().includes(value.toLowerCase())
                          );
                          if (matchingProduct && value === matchingProduct.product_name) {
                            updateProduct(serviceType, index, 'price', matchingProduct.price.toString());
                          }
                        };

                        const handleProductSelect = (index: number, productName: string, productPrice?: number) => {
                          updateProduct(serviceType, index, 'name', productName);
                          if (productPrice !== undefined) {
                            updateProduct(serviceType, index, 'price', productPrice.toString());
                          }
                          // Set default quantity to 1 if not set
                          if (!productArray[index]?.quantity || productArray[index].quantity === '0') {
                            updateProduct(serviceType, index, 'quantity', '1');
                          }
                          
                          // Hide dropdown and clear search
                          setShowProductDropdown(prev => ({
                            ...prev,
                            [serviceType]: {
                              ...(prev[serviceType] || {}),
                              [index]: false,
                            },
                          }));
                          setProductSearch(prev => ({
                            ...prev,
                            [serviceType]: {
                              ...(prev[serviceType] || {}),
                              [index]: '',
                            },
                          }));
                        };

                        const handleProductPriceChange = (index: number, price: string) => {
                          updateProduct(serviceType, index, 'price', price);
                        };

                        const handleProductQuantityChange = (index: number, quantity: string) => {
                          updateProduct(serviceType, index, 'quantity', quantity);
                        };
                        
                        // Filter products based on search term
                        const getFilteredProducts = (index: number) => {
                          const searchTerm = (productSearch[serviceType]?.[index] || '').toLowerCase();
                          if (!searchTerm) return products.slice(0, 10); // Show first 10 if no search
                          
                          return products.filter(p => {
                            const name = p.product_name.toLowerCase();
                            let brandName = '';
                            if (p.brand) {
                              if (typeof p.brand === 'object' && p.brand.name) {
                                brandName = p.brand.name.toLowerCase();
                              } else if (typeof p.brand === 'string') {
                                brandName = p.brand.toLowerCase();
                              }
                            }
                            return name.includes(searchTerm) || brandName.includes(searchTerm);
                          }).slice(0, 10); // Limit to 10 results
                        };

                        // Capitalize first letter of product type for label
                        const productLabel = productTypeName.charAt(0).toUpperCase() + productTypeName.slice(1).replace(/_/g, ' ');

                        return (
                          <div key={serviceType} className="space-y-2">
                            <div className="flex justify-between items-center">
                              <label className="block text-sm font-medium text-gray-700">
                                {serviceLabel} - Select Products
                              </label>
                              <button
                                type="button"
                                onClick={() => addProduct(serviceType)}
                                className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                              >
                                + Add {productLabel}
                              </button>
                            </div>
                            {productArray.map((product, index) => {
                              const selectedProduct = products.find(p => p.product_name === product.name);
                              // Use selected product price if available, otherwise use stored price
                              const unitPrice = selectedProduct ? selectedProduct.price : (parseFloat(product.price) || 0);
                              const quantity = parseFloat(product.quantity || '1');
                              const totalPrice = unitPrice * quantity;

                              const searchTerm = productSearch[serviceType]?.[index] || product.name || '';
                              const filteredProducts = getFilteredProducts(index);
                              const isDropdownOpen = showProductDropdown[serviceType]?.[index] || false;

                              return (
                                <div key={index} className="space-y-2 relative">
                                  <div className="grid grid-cols-6 gap-2">
                                    {/* Product Name - Searchable Input */}
                                    <div className="relative col-span-2 product-search-container">
                                      <div className="relative">
                                        <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                        <input
                                          type="text"
                                          required
                                          value={product.name}
                                          onChange={(e) => handleProductNameChange(index, e.target.value)}
                                          onFocus={() => setShowProductDropdown(prev => ({
                                            ...prev,
                                            [serviceType]: {
                                              ...(prev[serviceType] || {}),
                                              [index]: true,
                                            },
                                          }))}
                                          onBlur={() => {
                                            // Delay closing to allow click on dropdown
                                            setTimeout(() => {
                                              setShowProductDropdown(prev => ({
                                                ...prev,
                                                [serviceType]: {
                                                  ...(prev[serviceType] || {}),
                                                  [index]: false,
                                                },
                                              }));
                                            }, 200);
                                          }}
                                          placeholder={`Search or type ${productLabel.toLowerCase()} name...`}
                                          className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 text-gray-900 bg-white placeholder-gray-400"
                                        />
                                      </div>
                                      {/* Dropdown for product suggestions */}
                                      {isDropdownOpen && filteredProducts.length > 0 && (
                                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                                          {filteredProducts.map((productItem) => {
                                            // Get brand name - handle both populated object and string/ID
                                            let brandName = '';
                                            if (productItem.brand) {
                                              if (typeof productItem.brand === 'object' && productItem.brand.name) {
                                                brandName = productItem.brand.name;
                                              } else if (typeof productItem.brand === 'string') {
                                                brandName = productItem.brand;
                                              }
                                            }
                                            
                                            const displayName = brandName 
                                              ? `${productItem.product_name} (${brandName})`
                                              : productItem.product_name;
                                              
                                            return (
                                              <div
                                                key={productItem._id}
                                                onClick={() => handleProductSelect(index, productItem.product_name, productItem.price)}
                                                className="px-4 py-2 hover:bg-green-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                                              >
                                                <div className="font-medium text-gray-900">{displayName}</div>
                                                <div className="text-sm text-gray-500">{formatCurrency(productItem.price)}</div>
                                              </div>
                                            );
                                          })}
                                          {products.length > 10 && (
                                            <div className="px-4 py-2 text-xs text-gray-500 bg-gray-50 border-t border-gray-200">
                                              Showing top 10 results. Type to search more...
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                    
                                    {/* Price - Editable */}
                                    <div className="relative">
                                      <input
                                        type="number"
                                        required
                                        step="0.01"
                                        min="0"
                                        value={product.price || ''}
                                        onChange={(e) => handleProductPriceChange(index, e.target.value)}
                                        placeholder="Price"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white placeholder-gray-400"
                                      />
                                      {selectedProduct && product.price && parseFloat(product.price) !== selectedProduct.price && (
                                        <span className="absolute right-2 top-1/2 transform -translate-y-1/2" title={`Suggested: ${formatCurrency(selectedProduct.price)}`}>
                                          <Edit2 size={14} className="text-orange-500" />
                                        </span>
                                      )}
                                    </div>
                                    
                                    {/* Quantity */}
                                    <input
                                      type="number"
                                      required
                                      min="1"
                                      step="1"
                                      value={product.quantity || '1'}
                                      onChange={(e) => handleProductQuantityChange(index, e.target.value)}
                                      placeholder="Qty"
                                      className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 text-gray-900 bg-white placeholder-gray-400"
                                    />
                                    
                                    {/* Total and Remove */}
                                    <div className="flex items-start gap-2">
                                      <div className="flex-1 flex flex-col">
                                        <input
                                          type="number"
                                          step="0.01"
                                          readOnly
                                          value={totalPrice.toFixed(2)}
                                          placeholder="Total"
                                          className="px-2 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-900 font-semibold text-sm cursor-not-allowed"
                                          title={`Total: ${formatCurrency(unitPrice)} × ${quantity} = ${formatCurrency(totalPrice)}`}
                                        />
                                        {selectedProduct && (
                                          <span className="text-xs text-gray-500 mt-0.5">
                                            {formatCurrency(unitPrice)}/unit
                                          </span>
                                        )}
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => removeProduct(serviceType, index)}
                                        className="px-2.5 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center justify-center self-start mt-0.5"
                                        title="Remove this product"
                                      >
                                        <Trash2 size={16} />
                                      </button>
                                    </div>
                                  </div>
                                  {product.name && selectedProduct && product.price && parseFloat(product.price) === selectedProduct.price && (
                                    <p className="text-xs text-gray-500 ml-1">
                                      {formatCurrency(selectedProduct.price)} × {quantity} = {formatCurrency(totalPrice)}
                                    </p>
                                  )}
                                  {product.name && !selectedProduct && (
                                    <p className="text-xs text-blue-600 ml-1">
                                      💡 Manually entered - price can be edited
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                            {productArray.length === 0 && (
                              <p className="text-sm text-gray-500 italic">Click &quot;+ Add {productLabel}&quot; to add {productLabel.toLowerCase()} details</p>
                            )}
                          </div>
                        );
                      }

                      // Services without product dropdowns - manual price entry
                      // (washing, repair, ac_work, headlight, wheel_alignment, engine_service, other)
                      return (
                        <div key={serviceType}>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            {serviceLabels[serviceType]} Price *
                          </label>
                          <input
                            type="number"
                            required
                            step="1"
                            value={formData.service_prices_manual[serviceType] || ''}
                            onChange={(e) => {
                              setFormData(prev => ({
                                ...prev,
                                service_prices_manual: {
                                  ...prev.service_prices_manual,
                                  [serviceType]: e.target.value,
                                },
                              }));
                            }}
                            placeholder={`Enter ${serviceLabels[serviceType]} price`}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white placeholder-gray-400"
                          />
                        </div>
                      );

                      });
                    })()}
                  </div>
                )}

                {/* Labour Charge - Single Field */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Labour Charge
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={formData.labour_charge}
                    onChange={(e) => setFormData({ ...formData, labour_charge: e.target.value })}
                    placeholder="e.g., 500"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white placeholder-gray-400"
                  />
                </div>

                {/* Total Amount (Auto-calculated) */}
                <div className="bg-yellow-50 p-4 rounded-lg">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Total Amount  *
                  </label>
                  <input
                    type="number"
                    readOnly
                    value={calculateTotal()}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 font-semibold"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {/* Total = All Service Prices + Tyre Charges + Labour Charge */}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Next Due Date
                  </label>
                  <input
                    type="date"
                    value={formData.next_due_date}
                    onChange={(e) => setFormData({ ...formData, next_due_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
                  />
                </div>

                <div className="flex gap-3 justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      // Reset form on cancel - clear all data
                      resetForm();
                      setShowModal(false);
                    }}
                    className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Add Service
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

