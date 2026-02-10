import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import '@/models';
import Staff from '@/models/Staff';
import { getAuthUser } from '@/lib/auth';
import { handleApiError } from '@/lib/api-error-handler';
import mongoose from 'mongoose';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authUser = await getAuthUser(request);
    
    // Only owner and admin can view staff details
    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin')) {
      return NextResponse.json(
        { error: 'Unauthorized. Only owner and admin can view staff details.' },
        { status: 403 }
      );
    }

    await connectDB();

    const staffMember = await Staff.findById(params.id)
      .select('-password') // Exclude password
      .lean();

    if (!staffMember) {
      return NextResponse.json(
        { error: 'Staff member not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      staff: staffMember,
    });
  } catch (error: any) {
    return handleApiError(error, 'Staff GET by ID');
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authUser = await getAuthUser(request);
    
    // Only owner and admin can update staff
    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin')) {
      return NextResponse.json(
        { error: 'Unauthorized. Only owner and admin can update staff members.' },
        { status: 403 }
      );
    }

    await connectDB();

    const { name, email, password, role, mobile, is_active } = await request.json();

    // Check if staff member exists
    const existingStaff = await Staff.findById(params.id);
    if (!existingStaff) {
      return NextResponse.json(
        { error: 'Staff member not found' },
        { status: 404 }
      );
    }

    // Prevent editing owner accounts
    if (existingStaff.role === 'owner') {
      return NextResponse.json(
        { error: 'Owner accounts cannot be edited' },
        { status: 403 }
      );
    }

    // Validate required fields
    if (!name || !email || !mobile || !role) {
      return NextResponse.json(
        { error: 'Name, email, mobile, and role are required' },
        { status: 400 }
      );
    }

    // Validate role (don't allow changing to owner)
    const allowedRoles = ['admin', 'invoice_biller', 'production_manager', 'service_manager'];
    if (role && !allowedRoles.includes(role)) {
      return NextResponse.json(
        { error: `Invalid role. Only ${allowedRoles.join(', ')} roles can be assigned` },
        { status: 400 }
      );
    }

    // Check if email is already taken by another staff member
    if (email && email !== existingStaff.email) {
      const emailExists = await Staff.findOne({ 
        email, 
        _id: { $ne: new mongoose.Types.ObjectId(params.id) } 
      });
      
      if (emailExists) {
        return NextResponse.json(
          { error: 'Email is already taken by another staff member' },
          { status: 400 }
        );
      }
    }

    // Prepare update data
    const updateData: any = {
      name,
      email,
      mobile,
      role,
    };

    // Only update password if provided
    if (password && password.trim()) {
      updateData.password = password;
    }

    // Update is_active if provided
    if (is_active !== undefined) {
      updateData.is_active = is_active;
    }

    // Update staff member
    const updatedStaff = await Staff.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedStaff) {
      return NextResponse.json(
        { error: 'Failed to update staff member' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      staff: updatedStaff,
    });
  } catch (error: any) {
    return handleApiError(error, 'Staff PUT');
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authUser = await getAuthUser(request);
    
    // Only owner and admin can delete staff
    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin')) {
      return NextResponse.json(
        { error: 'Unauthorized. Only owner and admin can delete staff members.' },
        { status: 403 }
      );
    }

    await connectDB();

    const staffMember = await Staff.findById(params.id);
    if (!staffMember) {
      return NextResponse.json(
        { error: 'Staff member not found' },
        { status: 404 }
      );
    }

    // Prevent deleting owner accounts
    if (staffMember.role === 'owner') {
      return NextResponse.json(
        { error: 'Owner accounts cannot be deleted' },
        { status: 403 }
      );
    }

    await Staff.findByIdAndDelete(params.id);

    return NextResponse.json({
      success: true,
      message: 'Staff member deleted successfully',
    });
  } catch (error: any) {
    return handleApiError(error, 'Staff DELETE');
  }
}

