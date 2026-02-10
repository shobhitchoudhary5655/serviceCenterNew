import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import '@/models';
import CampaignRecipient from '@/models/CampaignRecipient';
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
      return handleApiError(dbError, 'Campaign Recipients GET - MongoDB Connection');
    }

    const recipients = await CampaignRecipient.find({ campaign_id: params.id })
      .populate('customer_id', 'name phone vehicle_no')
      .sort({ created_at: -1 })
      .lean();

    return NextResponse.json({
      recipients: recipients || [],
    });
  } catch (error: any) {
    return handleApiError(error, 'Campaign Recipients GET');
  }
}

