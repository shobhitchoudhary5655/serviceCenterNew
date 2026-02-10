import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import '@/models';
import User from '@/models/User';
import Service from '@/models/Service';
import { getAuthUser } from '@/lib/auth';
import { handleApiError } from '@/lib/api-error-handler';

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    try {
      await connectDB();
    } catch (dbError: any) {
      return handleApiError(dbError, 'Preview Customers - MongoDB Connection');
    }

    const { filter_criteria } = await request.json();

    if (!filter_criteria) {
      return NextResponse.json(
        { error: 'Filter criteria is required' },
        { status: 400 }
      );
    }

    // Get all customers with mobile numbers (all users in User model are customers)
    let customers = await User.find({
      mobile: { $exists: true, $ne: '' }
    }).lean();

    // Apply filters
    if (!filter_criteria.include_all) {
      // Filter by service types
      if (filter_criteria.service_types && filter_criteria.service_types.length > 0) {
        const customerIdsWithServices = await Service.distinct('user_id', {
          service_type: { $in: filter_criteria.service_types }
        });
        customers = customers.filter((c: any) => 
          customerIdsWithServices.some((id: any) => id.toString() === c._id.toString())
        );
      }

      // Filter by last service date
      if (filter_criteria.last_service_days_min !== undefined || 
          filter_criteria.last_service_days_max !== undefined) {
        const now = new Date();
        const customerServices = await Service.find({})
          .sort({ service_date: -1 })
          .lean();

        const customerLastService: Record<string, Date> = {};
        customerServices.forEach((service: any) => {
          const userId = service.user_id?.toString() || service.user_id;
          if (!customerLastService[userId] || 
              new Date(service.service_date) > customerLastService[userId]) {
            customerLastService[userId] = new Date(service.service_date);
          }
        });

        customers = customers.filter((customer: any) => {
          const lastService = customerLastService[customer._id.toString()];
          if (!lastService) return false;

          const daysSince = Math.floor((now.getTime() - lastService.getTime()) / (1000 * 60 * 60 * 24));
          
          if (filter_criteria.last_service_days_min !== undefined && 
              daysSince < filter_criteria.last_service_days_min) {
            return false;
          }
          if (filter_criteria.last_service_days_max !== undefined && 
              daysSince > filter_criteria.last_service_days_max) {
            return false;
          }
          return true;
        });
      }

      // Filter by total spent
      if (filter_criteria.min_total_spent !== undefined || 
          filter_criteria.max_total_spent !== undefined) {
        const customerTotals: Record<string, number> = {};
        const services = await Service.find({}).lean();
        
        services.forEach((service: any) => {
          const userId = service.user_id?.toString() || service.user_id;
          customerTotals[userId] = (customerTotals[userId] || 0) + (service.amount_paid || 0);
        });

        customers = customers.filter((customer: any) => {
          const total = customerTotals[customer._id.toString()] || 0;
          
          if (filter_criteria.min_total_spent !== undefined && 
              total < filter_criteria.min_total_spent) {
            return false;
          }
          if (filter_criteria.max_total_spent !== undefined && 
              total > filter_criteria.max_total_spent) {
            return false;
          }
          return true;
        });
      }
    }

    // Return all matching customers (not just preview)
    const customerList = customers.map((customer: any) => ({
      _id: customer._id.toString(),
      name: customer.name,
      phone: customer.mobile, // Use mobile field from User model
      vehicle_no: customer.vehicle_no || 'N/A',
    }));

    return NextResponse.json({
      total_customers: customers.length,
      customers: customerList,
      preview: customerList.slice(0, 5), // Keep preview for backward compatibility
    });
  } catch (error: any) {
    return handleApiError(error, 'Preview Customers');
  }
}

