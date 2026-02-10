'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import { User, Mail, Shield, Phone, Calendar, ArrowLeft, Edit2, Save, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState<any>(null);
  const [staffData, setStaffData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        try {
          const userData = JSON.parse(storedUser);
          setUser(userData);
          
          // Fetch full staff data including mobile
          try {
            const response = await fetch('/api/staff/me');
            if (response.ok) {
              const data = await response.json();
              setStaffData(data.staff);
              setFormData({
                name: data.staff.name || '',
                mobile: data.staff.mobile || '',
              });
            }
          } catch (error) {
            console.error('Error fetching staff data:', error);
          }
        } catch (error) {
          console.error('Error parsing user data:', error);
        }
      }
      setLoading(false);
    };

    fetchUserData();
  }, []);

  // Separate effect to handle edit mode from query parameter
  useEffect(() => {
    const editParam = searchParams.get('edit');
    if (editParam === 'true') {
      setIsEditing(true);
    } else {
      setIsEditing(false);
    }
  }, [searchParams]);

  // Update form data when staffData is loaded and we're in edit mode
  useEffect(() => {
    if (isEditing && staffData) {
      setFormData({
        name: staffData.name || user?.name || '',
        mobile: staffData.mobile || '',
      });
    }
  }, [isEditing, staffData, user]);

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-gray-500">User data not found</p>
        </div>
      </Layout>
    );
  }

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    const names = name.split(' ');
    if (names.length >= 2) {
      return `${names[0][0]}${names[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const getRoleLabel = (role?: string) => {
    const roleLabels: Record<string, string> = {
      owner: 'Owner',
      admin: 'Administrator',
      invoice_biller: 'Invoice Biller',
    };
    return roleLabels[role || ''] || role || 'User';
  };

  const getRoleColor = (role?: string) => {
    const roleColors: Record<string, string> = {
      owner: 'bg-purple-100 text-purple-800 border-purple-200',
      admin: 'bg-blue-100 text-blue-800 border-blue-200',
      invoice_biller: 'bg-green-100 text-green-800 border-green-200',
    };
    return roleColors[role || ''] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  // Use staffData if available, otherwise fall back to user data
  const displayData = staffData || user;
  const phoneNumber = displayData?.mobile || displayData?.phone || 'Not provided';

  const handleEdit = () => {
    setIsEditing(true);
    setFormData({
      name: displayData?.name || user?.name || '',
      mobile: displayData?.mobile || displayData?.phone || '',
    });
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFormData({
      name: displayData?.name || user?.name || '',
      mobile: displayData?.mobile || displayData?.phone || '',
    });
    // Remove edit query parameter from URL
    router.push('/profile');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch('/api/staff/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('Profile updated successfully');
        setStaffData(data.staff);
        setIsEditing(false);
        // Update localStorage user data
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const userData = JSON.parse(storedUser);
          userData.name = data.staff.name;
          localStorage.setItem('user', JSON.stringify(userData));
          setUser(userData);
        }
        // Remove edit query parameter from URL
        router.push('/profile');
      } else {
        toast.error(data.error || 'Failed to update profile');
      }
    } catch (error) {
      toast.error('An error occurred while updating profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Back Button */}
        <Link
          href="/dashboard"
          className="inline-flex items-center text-gray-600 hover:text-gray-900 transition-colors mb-2"
        >
          <ArrowLeft size={18} className="mr-2" />
          <span className="text-sm font-medium">Back to Dashboard</span>
        </Link>

        {/* Profile Header Card - Redesigned */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
          {/* Header Section with Gradient */}
          <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 px-8 py-10">
            <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-6 sm:space-y-0 sm:space-x-8">
              {/* Avatar - Larger and more prominent */}
              <div className="relative">
                <div className="w-32 h-32 rounded-full bg-white flex items-center justify-center text-blue-600 font-bold text-4xl shadow-2xl ring-4 ring-white/20">
                  {getInitials(user.name)}
                </div>
                <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-lg border-2 border-blue-600">
                  <Edit2 size={18} className="text-blue-600" />
                </div>
              </div>
              
              {/* User Info */}
              <div className="flex-1 text-center sm:text-left">
                <h1 className="text-4xl font-bold text-white mb-3">{user.name || 'User'}</h1>
                <p className="text-blue-100 text-lg mb-4">{user.email || 'No email'}</p>
                <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                  <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold border-2 ${getRoleColor(user.role)}`}>
                    <Shield size={16} className="mr-2" />
                    {getRoleLabel(user.role)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Profile Details Section - Redesigned */}
          <div className="p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Profile Information</h2>
              <p className="text-gray-500 text-sm">View and manage your account details</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Name Card */}
              <div className="bg-white rounded-lg p-6 border-2 border-gray-200 hover:border-blue-300 hover:shadow-md transition-all">
                <div className="flex items-center mb-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center mr-3">
                    <User size={20} className="text-white" />
                  </div>
                  <label className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                    Full Name
                  </label>
                </div>
                {isEditing ? (
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full text-xl text-gray-900 font-semibold px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                ) : (
                  <div className="text-xl text-gray-900 font-semibold">
                    {user.name || 'Not provided'}
                  </div>
                )}
              </div>

              {/* Email Card */}
              <div className="bg-white rounded-lg p-6 border-2 border-gray-200 hover:border-blue-300 hover:shadow-md transition-all">
                <div className="flex items-center mb-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center mr-3">
                    <Mail size={20} className="text-white" />
                  </div>
                  <label className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                    Email Address
                  </label>
                </div>
                <div className="text-xl text-gray-900 font-semibold break-all">
                  {user.email || 'Not provided'}
                </div>
              </div>

              {/* Phone Number Card */}
              <div className="bg-white rounded-lg p-6 border-2 border-gray-200 hover:border-blue-300 hover:shadow-md transition-all">
                <div className="flex items-center mb-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center mr-3">
                    <Phone size={20} className="text-white" />
                  </div>
                  <label className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                    Phone Number
                  </label>
                </div>
                {isEditing ? (
                  <input
                    type="tel"
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    className="w-full text-xl text-gray-900 font-semibold px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                ) : (
                  <div className="text-xl text-gray-900 font-semibold">
                    {phoneNumber}
                  </div>
                )}
              </div>

              {/* Role Card */}
              <div className="bg-white rounded-lg p-6 border-2 border-gray-200 hover:border-blue-300 hover:shadow-md transition-all">
                <div className="flex items-center mb-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center mr-3">
                    <Shield size={20} className="text-white" />
                  </div>
                  <label className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                    Role
                  </label>
                </div>
                <div className="text-xl text-gray-900 font-semibold">
                  {getRoleLabel(user.role)}
                </div>
              </div>

              {/* User ID Card */}
              {/* <div className="bg-gray-50 rounded-lg p-6 border-2 border-gray-300 hover:border-gray-400 hover:shadow-md transition-all md:col-span-2">
                <div className="flex items-center mb-3">
                  <div className="w-10 h-10 rounded-lg bg-gray-600 flex items-center justify-center mr-3">
                    <Calendar size={20} className="text-white" />
                  </div>
                  <label className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                    User ID
                  </label>
                </div>
                <div className="text-lg text-gray-900 font-mono font-semibold">
                  {user.id || 'N/A'}
                </div>
              </div> */}
            </div>
            
            {/* Save and Cancel Buttons - At the bottom of the profile details div */}
            {isEditing && (
              <div className="mt-6 flex justify-end">
                <div className="flex space-x-2">
                  <button
                    onClick={handleCancel}
                    className="flex items-center px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    <X size={18} className="mr-2" />
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Save size={18} className="mr-2" />
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Account Settings Card - Redesigned */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 rounded-lg bg-yellow-100 flex items-center justify-center">
                <Shield size={24} className="text-yellow-600" />
              </div>
            </div>
            <div className="ml-4 flex-1">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Account Settings</h2>
              <p className="text-gray-600 leading-relaxed">
                For security reasons, account settings can only be changed by an administrator.
                Please contact your system administrator if you need to update your profile information,
                change your password, or modify any account settings.
              </p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
