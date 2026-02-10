import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import mongoose from 'mongoose';
import '@/models';
import ServiceType from '@/models/ServiceType';
import { getAuthUser } from '@/lib/auth';
import { handleApiError } from '@/lib/api-error-handler';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
      await connectDB();
    } catch (dbError: any) {
      return handleApiError(dbError, 'Service Type GET - MongoDB Connection');
    }
    
    const serviceType = await ServiceType.findById(params.id);
    
    if (!serviceType) {
      return NextResponse.json({ error: 'Service type not found' }, { status: 404 });
    }

    return NextResponse.json({ serviceType });
  } catch (error: any) {
    return handleApiError(error, 'Service Type GET');
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    try {
      await connectDB();
    } catch (dbError: any) {
      return handleApiError(dbError, 'Service Type PUT - MongoDB Connection');
    }
    
    const { name, label, is_active } = await request.json();

    const updateData: any = {
      updated_at: new Date(),
    };

    if (name !== undefined) updateData.name = name.trim().toLowerCase();
    if (label !== undefined) updateData.label = label.trim();
    if (is_active !== undefined) updateData.is_active = is_active;

    // Check for duplicate name if name is being updated
    if (name !== undefined) {
      const existing = await ServiceType.findOne({
        name: name.trim().toLowerCase(),
        _id: { $ne: params.id }
      });

      if (existing) {
        return NextResponse.json(
          { error: 'Service type with this name already exists' },
          { status: 400 }
        );
      }
    }

    const serviceType = await ServiceType.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!serviceType) {
      return NextResponse.json({ error: 'Service type not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, serviceType });
  } catch (error: any) {
    return handleApiError(error, 'Service Type PUT');
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    try {
      await connectDB();
    } catch (dbError: any) {
      return handleApiError(dbError, 'Service Type DELETE - MongoDB Connection');
    }
    
    const serviceType = await ServiceType.findByIdAndDelete(params.id);

    if (!serviceType) {
      return NextResponse.json({ error: 'Service type not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Service type deleted' });
  } catch (error: any) {
    return handleApiError(error, 'Service Type DELETE');
  }
}

