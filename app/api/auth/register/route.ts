import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
// Import models index to register all models
import '@/models';
import Staff from '@/models/Staff';
import { getAuthUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    // Only owner and admin can create new staff
    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin')) {
      return NextResponse.json(
        { error: 'Unauthorized. Only owner and admin can create staff members.' },
        { status: 403 }
      );
    }

    await connectDB();
    
    const { name, email, password, role, mobile } = await request.json();

    if (!name || !email || !mobile) {
      return NextResponse.json(
        { error: 'Name, email, and mobile are required' },
        { status: 400 }
      );
    }

    // Only allow creating admin, invoice_biller, production_manager, and service_manager roles (not owner)
    const allowedRoles = ['admin', 'invoice_biller', 'production_manager', 'service_manager'];
    if (role && !allowedRoles.includes(role)) {
      return NextResponse.json(
        { error: `Invalid role. Only ${allowedRoles.join(', ')} roles can be created` },
        { status: 400 }
      );
    }

    // Password is required only for new staff (not when updating)
    const existingStaff = await Staff.findOne({ email });
    
    if (existingStaff) {
      return NextResponse.json(
        { error: 'Staff with this email already exists' },
        { status: 400 }
      );
    }

    // Password required for new staff
    if (!password) {
      return NextResponse.json(
        { error: 'Password is required for new staff' },
        { status: 400 }
      );
    }

    const staff = new Staff({
      name,
      email,
      password,
      role,
      mobile,
    });

    await staff.save();

    return NextResponse.json({
      success: true,
      staff: {
        id: staff._id.toString(),
        name: staff.name,
        email: staff.email,
        role: staff.role,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Registration failed' },
      { status: 500 }
    );
  }
}

