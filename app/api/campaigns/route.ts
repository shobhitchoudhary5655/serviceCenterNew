import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import mongoose from 'mongoose';
import '@/models';
import Campaign from '@/models/Campaign';
import { getAuthUser } from '@/lib/auth';
import { handleApiError } from '@/lib/api-error-handler';

export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    // Allow authenticated users (owner, admin, invoice_biller) to view campaigns
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Only owner and admin can create campaigns (checked in POST method)

    try {
      await connectDB();
    } catch (dbError: any) {
      return handleApiError(dbError, 'Campaigns GET - MongoDB Connection');
    }

    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status');
    
    const query: any = {};
    if (status) {
      query.status = status;
    }

    const campaigns = await Campaign.find(query)
      .populate('created_by', 'name email')
      .sort({ created_at: -1 })
      .lean();

    return NextResponse.json({
      campaigns: campaigns || [],
    });
  } catch (error: any) {
    return handleApiError(error, 'Campaigns GET');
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
      return handleApiError(dbError, 'Campaigns POST - MongoDB Connection');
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

    if (!name || !type || !message_template) {
      return NextResponse.json(
        { error: 'Name, type, and message template are required' },
        { status: 400 }
      );
    }

    // Convert selected_customer_ids strings to ObjectIds if provided
    const selectedIds = selected_customer_ids && Array.isArray(selected_customer_ids) && selected_customer_ids.length > 0
      ? selected_customer_ids.map((id: string) => new mongoose.Types.ObjectId(id))
      : undefined;

    const campaign = new Campaign({
      name: name.trim(),
      type,
      message_template: message_template.trim(),
      status: status || 'draft',
      scheduled_date: scheduled_date ? new Date(scheduled_date) : undefined,
      filter_criteria: filter_criteria || {},
      selected_customer_ids: selectedIds,
      created_by: new mongoose.Types.ObjectId(authUser.userId), // Convert userId string to ObjectId
      total_recipients: 0,
      sent_count: 0,
      delivered_count: 0,
      failed_count: 0,
    });

    await campaign.save();

    return NextResponse.json(
      { success: true, campaign },
      { status: 201 }
    );
  } catch (error: any) {
    return handleApiError(error, 'Campaigns POST');
  }
}

