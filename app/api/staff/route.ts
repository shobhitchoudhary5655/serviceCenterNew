import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import '@/models';
import Staff from '@/models/Staff';
import { getAuthUser } from '@/lib/auth';
import { handleApiError } from '@/lib/api-error-handler';

export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    // Only owner and admin can view staff list
    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin')) {
      return NextResponse.json(
        { error: 'Unauthorized. Only owner and admin can view staff members.' },
        { status: 403 }
      );
    }

    await connectDB();

    const staffMembers = await Staff.find({})
      .select('-password') // Exclude password from response
      .sort({ created_at: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      staff: staffMembers,
    });
  } catch (error: any) {
    return handleApiError(error, 'Staff GET');
  }
}

