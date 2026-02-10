'use client';

import { usePathname } from 'next/navigation';

export default function Breadcrumb() {
  const pathname = usePathname();

  // Generate breadcrumb items from pathname
  const getBreadcrumbItems = () => {
    if (pathname === '/dashboard' || pathname === '/') {
      return [{ label: 'Dashboard', isActive: true }];
    }
    
    const paths = pathname.split('/').filter(Boolean);
    
    // Map common routes to readable names
    const routeNames: Record<string, string> = {
      'dashboard': 'Dashboard',
      'customers': 'Customers',
      'services': 'Services',
      'stock': 'Stock',
      'product-prices': 'Product Prices',
      'service-types': 'Service Types',
      'message-templates': 'Message Templates',
      'campaigns': 'Campaigns',
      'test-whatsapp': 'Test WhatsApp',
      'invoices': 'Invoices',
      'reports': 'Reports',
      'import': 'Import Excel',
      'profile': 'Profile',
    };
    
    const breadcrumbItems = paths.map((path, index) => {
      // Check if we have a custom name for this route
      let label = routeNames[path];
      
      if (!label) {
        // Otherwise, capitalize and format path
        label = path
          .split('-')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
      }
      
      return {
        label,
        isActive: index === paths.length - 1, // Last item is active
      };
    });
    
    // Always start with Dashboard if not already there
    if (breadcrumbItems[0]?.label !== 'Dashboard') {
      return [{ label: 'Dashboard', isActive: false }, ...breadcrumbItems];
    }
    
    return breadcrumbItems;
  };

  const items = getBreadcrumbItems();

  return (
    <div className="mb-4 flex justify-end">
      <nav className="text-sm font-medium flex items-center space-x-1">
        {items.map((item, index) => (
          <span key={index}>
            {index > 0 && <span className="text-gray-400 mx-1">/</span>}
            <span className={item.isActive ? 'text-blue-600' : 'text-gray-600'}>
              {item.label}
            </span>
          </span>
        ))}
      </nav>
    </div>
  );
}

