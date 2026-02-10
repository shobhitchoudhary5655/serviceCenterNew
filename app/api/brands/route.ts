import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import '@/models';
import Brand from '@/models/Brand';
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
      return handleApiError(dbError, 'Brands GET - MongoDB Connection');
    }

    const brands = await Brand.find({})
      .sort({ name: 1 })
      .lean();

    return NextResponse.json({
      brands: brands || [],
    });
  } catch (error: any) {
    return handleApiError(error, 'Brands GET');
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
      return handleApiError(dbError, 'Brands POST - MongoDB Connection');
    }

    const { name } = await request.json();

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'Brand name is required' },
        { status: 400 }
      );
    }

    // Check if brand already exists
    const existing = await Brand.findOne({
      name: { $regex: new RegExp(`^${name.trim()}$`, 'i') }
    });

    if (existing) {
      return NextResponse.json(
        { success: true, brand: existing },
        { status: 200 }
      );
    }

    const brand = new Brand({
      name: name.trim(),
    });

    await brand.save();

    return NextResponse.json(
      { success: true, brand },
      { status: 201 }
    );
  } catch (error: any) {
    return handleApiError(error, 'Brands POST');
  }
}

