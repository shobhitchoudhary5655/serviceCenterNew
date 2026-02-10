import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import '@/models';
import Staff from '@/models/Staff';
import { getAuthUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    
    const staff = await Staff.findById(authUser.userId).select('-password');
    
    if (!staff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    return NextResponse.json({
      staff: {
        id: staff._id.toString(),
        name: staff.name,
        email: staff.email,
        role: staff.role,
        mobile: staff.mobile,
        is_active: staff.is_active,
        created_at: staff.created_at,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch staff' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    
    const { name, mobile } = await request.json();
    
    // Only allow updating name and mobile, not email or role
    const updateData: any = {};
    if (name) updateData.name = name;
    if (mobile) updateData.mobile = mobile;
    
    const staff = await Staff.findByIdAndUpdate(
      authUser.userId,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');
    
    if (!staff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      staff: {
        id: staff._id.toString(),
        name: staff.name,
        email: staff.email,
        role: staff.role,
        mobile: staff.mobile,
        is_active: staff.is_active,
        created_at: staff.created_at,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to update staff' },
      { status: 500 }
    );
  }
}
