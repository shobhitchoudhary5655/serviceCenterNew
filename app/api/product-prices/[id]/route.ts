import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import mongoose from 'mongoose';
// Import models index to register all models
import '@/models';
import ProductPrice from '@/models/ProductPrice';
import Brand from '@/models/Brand';
import ProductType from '@/models/ProductType';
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
      return handleApiError(dbError, 'Product Price GET - MongoDB Connection');
    }
    
    const productPrice = await ProductPrice.findById(params.id)
      .populate('product_type', 'name')
      .populate('brand', 'name');
    
    if (!productPrice) {
      return NextResponse.json({ error: 'Product price not found' }, { status: 404 });
    }

    return NextResponse.json({ productPrice });
  } catch (error: any) {
    return handleApiError(error, 'Product Price GET');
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
      return handleApiError(dbError, 'Product Price PUT - MongoDB Connection');
    }
    
    const {
      product_name,
      product_type,
      product_type_new, // New product type name if "other" is selected
      brand,
      brand_new, // New brand name if "other" is selected
      price,
      unit,
      is_active,
    } = await request.json();

    // Handle product type - create new if "other" is selected
    let productTypeId: mongoose.Types.ObjectId | undefined;
    if (product_type === 'other' && product_type_new) {
      // Check if product type already exists
      let productType = await ProductType.findOne({
        name: { $regex: new RegExp(`^${product_type_new.trim()}$`, 'i') }
      });

      if (!productType) {
        try {
          productType = new ProductType({
            name: product_type_new.trim(),
          });
          const savedProductType = await productType.save();
          console.log('New product type created successfully:', savedProductType._id, savedProductType.name);
          productType = savedProductType;
        } catch (error: any) {
          console.error('Error creating product type:', error);
          // Check if it's a duplicate key error (unique constraint)
          if (error.code === 11000 || error.message?.includes('duplicate')) {
            // Try to find it again in case it was created between our check and save
            productType = await ProductType.findOne({
              name: { $regex: new RegExp(`^${product_type_new.trim()}$`, 'i') }
            });
            if (!productType) {
              return NextResponse.json(
                { error: `Product type already exists or failed to create: ${error.message}` },
                { status: 400 }
              );
            }
          } else {
            return NextResponse.json(
              { error: `Failed to create product type: ${error.message}` },
              { status: 500 }
            );
          }
        }
      }
      productTypeId = productType._id;
    } else if (product_type) {
      // Convert string ID to ObjectId
      if (!mongoose.Types.ObjectId.isValid(product_type)) {
        return NextResponse.json(
          { error: 'Invalid product type ID' },
          { status: 400 }
        );
      }
      productTypeId = new mongoose.Types.ObjectId(product_type);
    }

    // Handle brand - create new if "other" is selected
    let brandId: mongoose.Types.ObjectId | undefined;
    if (brand === 'other' && brand_new) {
      // Check if brand already exists
      let brandDoc = await Brand.findOne({
        name: { $regex: new RegExp(`^${brand_new.trim()}$`, 'i') }
      });

      if (!brandDoc) {
        try {
          brandDoc = new Brand({
            name: brand_new.trim(),
          });
          const savedBrand = await brandDoc.save();
          console.log('New brand created successfully:', savedBrand._id, savedBrand.name);
          brandDoc = savedBrand;
        } catch (error: any) {
          console.error('Error creating brand:', error);
          // Check if it's a duplicate key error (unique constraint)
          if (error.code === 11000 || error.message?.includes('duplicate')) {
            // Try to find it again in case it was created between our check and save
            brandDoc = await Brand.findOne({
              name: { $regex: new RegExp(`^${brand_new.trim()}$`, 'i') }
            });
            if (!brandDoc) {
              return NextResponse.json(
                { error: `Brand already exists or failed to create: ${error.message}` },
                { status: 400 }
              );
            }
          } else {
            return NextResponse.json(
              { error: `Failed to create brand: ${error.message}` },
              { status: 500 }
            );
          }
        }
      }
      brandId = brandDoc._id;
    } else if (brand && brand !== 'other') {
      // Convert string ID to ObjectId
      if (!mongoose.Types.ObjectId.isValid(brand)) {
        return NextResponse.json(
          { error: 'Invalid brand ID' },
          { status: 400 }
        );
      }
      brandId = new mongoose.Types.ObjectId(brand);
    } else if (brand === null || brand === '') {
      brandId = undefined;
    }

    const updateData: any = {
      updated_at: new Date(),
    };

    if (product_name !== undefined) updateData.product_name = product_name.trim();
    if (productTypeId !== undefined) updateData.product_type = productTypeId;
    if (brandId !== undefined || brand === null || brand === '') updateData.brand = brandId;
    if (price !== undefined) updateData.price = parseFloat(price);
    if (unit !== undefined) updateData.unit = unit;
    if (is_active !== undefined) updateData.is_active = is_active;

    const productPrice = await ProductPrice.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!productPrice) {
      return NextResponse.json({ error: 'Product price not found' }, { status: 404 });
    }

    // Populate before returning
    await productPrice.populate('product_type', 'name');
    await productPrice.populate('brand', 'name');

    return NextResponse.json({ success: true, productPrice });
  } catch (error: any) {
    return handleApiError(error, 'Product Price PUT');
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
      return handleApiError(dbError, 'Product Price DELETE - MongoDB Connection');
    }
    
    const productPrice = await ProductPrice.findByIdAndDelete(params.id);

    if (!productPrice) {
      return NextResponse.json({ error: 'Product price not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Product price deleted' });
  } catch (error: any) {
    return handleApiError(error, 'Product Price DELETE');
  }
}

