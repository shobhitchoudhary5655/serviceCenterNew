import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import '@/models';
import ProductType from '@/models/ProductType';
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
      return handleApiError(dbError, 'Product Types GET - MongoDB Connection');
    }

    const productTypes = await ProductType.find({})
      .sort({ name: 1 })
      .lean();

    return NextResponse.json({
      productTypes: productTypes || [],
    });
  } catch (error: any) {
    return handleApiError(error, 'Product Types GET');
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
      return handleApiError(dbError, 'Product Types POST - MongoDB Connection');
    }

    const { name } = await request.json();

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'Product type name is required' },
        { status: 400 }
      );
    }

    // Check if product type already exists
    const existing = await ProductType.findOne({
      name: { $regex: new RegExp(`^${name.trim()}$`, 'i') }
    });

    if (existing) {
      return NextResponse.json(
        { success: true, productType: existing },
        { status: 200 }
      );
    }

    const productType = new ProductType({
      name: name.trim(),
    });

    await productType.save();

    return NextResponse.json(
      { success: true, productType },
      { status: 201 }
    );
  } catch (error: any) {
    return handleApiError(error, 'Product Types POST');
  }
}

