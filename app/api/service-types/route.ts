import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import '@/models';
import ServiceType from '@/models/ServiceType';
import { getAuthUser } from '@/lib/auth';
import { handleApiError } from '@/lib/api-error-handler';

export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
      await connectDB();
    } catch (dbError: any) {
      return handleApiError(dbError, 'Service Types GET - MongoDB Connection');
    }

    const searchParams = request.nextUrl.searchParams;
    const isActive = searchParams.get('is_active');
    
    const query: any = {};
    if (isActive !== null) {
      query.is_active = isActive === 'true';
    }

    const serviceTypes = await ServiceType.find(query)
      .sort({ label: 1 })
      .lean();

    return NextResponse.json({
      serviceTypes: serviceTypes || [],
    });
  } catch (error: any) {
    return handleApiError(error, 'Service Types GET');
  }
}

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    try {
      await connectDB();
    } catch (dbError: any) {
      return handleApiError(dbError, 'Service Types POST - MongoDB Connection');
    }

    const { name, label, is_active } = await request.json();

    if (!name || !name.trim() || !label || !label.trim()) {
      return NextResponse.json(
        { error: 'Service type name and label are required' },
        { status: 400 }
      );
    }

    // Check if service type already exists
    const existing = await ServiceType.findOne({
      name: name.trim().toLowerCase()
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Service type with this name already exists' },
        { status: 400 }
      );
    }

    const serviceType = new ServiceType({
      name: name.trim().toLowerCase(),
      label: label.trim(),
      is_active: is_active !== false,
    });

    await serviceType.save();

    return NextResponse.json(
      { success: true, serviceType },
      { status: 201 }
    );
  } catch (error: any) {
    return handleApiError(error, 'Service Types POST');
  }
}

