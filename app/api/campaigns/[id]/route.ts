import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import mongoose from 'mongoose';
import '@/models';
import Campaign from '@/models/Campaign';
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
      return handleApiError(dbError, 'Campaign GET - MongoDB Connection');
    }
    
    const campaign = await Campaign.findById(params.id)
      .populate('created_by', 'name email')
      .lean();
    
    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }

    return NextResponse.json({ campaign });
  } catch (error: any) {
    return handleApiError(error, 'Campaign GET');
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
      return handleApiError(dbError, 'Campaign PUT - MongoDB Connection');
    }
    
    const {
      name,
      type,
      message_template,
      status,
      scheduled_date,
      filter_criteria,
      selected_customer_ids,
    } = await request.json();

    const updateData: any = {
      updated_at: new Date(),
    };

    if (name !== undefined) updateData.name = name.trim();
    if (type !== undefined) updateData.type = type;
    if (message_template !== undefined) updateData.message_template = message_template.trim();
    if (status !== undefined) updateData.status = status;
    if (scheduled_date !== undefined) {
      updateData.scheduled_date = scheduled_date ? new Date(scheduled_date) : null;
    }
    if (filter_criteria !== undefined) updateData.filter_criteria = filter_criteria;
    
    // Handle selected_customer_ids
    if (selected_customer_ids !== undefined) {
      if (Array.isArray(selected_customer_ids) && selected_customer_ids.length > 0) {
        updateData.selected_customer_ids = selected_customer_ids.map((id: string) => new mongoose.Types.ObjectId(id));
      } else {
        updateData.selected_customer_ids = [];
      }
    }

    const campaign = await Campaign.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, campaign });
  } catch (error: any) {
    return handleApiError(error, 'Campaign PUT');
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
      return handleApiError(dbError, 'Campaign DELETE - MongoDB Connection');
    }
    
    const campaign = await Campaign.findByIdAndDelete(params.id);

    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Campaign deleted' });
  } catch (error: any) {
    return handleApiError(error, 'Campaign DELETE');
  }
}

