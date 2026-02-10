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

export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
      await connectDB();
    } catch (dbError: any) {
      return handleApiError(dbError, 'Product Prices GET - MongoDB Connection');
    }
    
    const searchParams = request.nextUrl.searchParams;
    const productType = searchParams.get('product_type');
    const search = searchParams.get('search') || '';
    const isActiveParam = searchParams.get('is_active');
    const isActive = isActiveParam === null ? undefined : isActiveParam === 'true';

    // Build aggregation pipeline
    const pipeline: any[] = [
      {
        $lookup: {
          from: 'producttypes',
          localField: 'product_type',
          foreignField: '_id',
          as: 'product_type'
        }
      },
      {
        $unwind: {
          path: '$product_type',
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
          from: 'brands',
          localField: 'brand',
          foreignField: '_id',
          as: 'brand'
        }
      },
      {
        $unwind: {
          path: '$brand',
          preserveNullAndEmptyArrays: true
        }
      }
    ];

    // Add match stage for filters
    const matchStage: any = {};
    
    if (productType) {
      matchStage.product_type = mongoose.Types.ObjectId.isValid(productType) 
        ? new mongoose.Types.ObjectId(productType) 
        : productType;
    }
    
    if (search) {
      matchStage.$or = [
        { product_name: { $regex: search, $options: 'i' } },
        { 'brand.name': { $regex: search, $options: 'i' } },
        { 'product_type.name': { $regex: search, $options: 'i' } }
      ];
    }
    
    if (isActive !== undefined) {
      matchStage.is_active = isActive;
    }

    if (Object.keys(matchStage).length > 0) {
      pipeline.push({ $match: matchStage });
    }

    // Add sort
    pipeline.push({ $sort: { product_name: 1 } });

    const productPrices = await ProductPrice.aggregate(pipeline);

    return NextResponse.json({
      productPrices: productPrices || [],
    });
  } catch (error: any) {
    return handleApiError(error, 'Product Prices GET');
  }
}

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    
    // Allow owner, admin, and production_manager to manage product prices
    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin' && authUser.role !== 'production_manager')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    try {
      await connectDB();
    } catch (dbError: any) {
      return handleApiError(dbError, 'Product Prices POST - MongoDB Connection');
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

    if (!product_name || (!product_type && !product_type_new) || price === undefined) {
      return NextResponse.json(
        { error: 'Product name, type, and price are required' },
        { status: 400 }
      );
    }

    // Handle product type - create new if "other" is selected
    let productTypeId: mongoose.Types.ObjectId;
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
            if (productType) {
              console.log('Product type found after duplicate error:', productType._id);
            } else {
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
    } else {
      return NextResponse.json(
        { error: 'Product type is required' },
        { status: 400 }
      );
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
            if (brandDoc) {
              console.log('Brand found after duplicate error:', brandDoc._id);
            } else {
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
    } else if (brand) {
      // Convert string ID to ObjectId
      if (!mongoose.Types.ObjectId.isValid(brand)) {
        return NextResponse.json(
          { error: 'Invalid brand ID' },
          { status: 400 }
        );
      }
      brandId = new mongoose.Types.ObjectId(brand);
    }

    // Check for duplicate
    const existing = await ProductPrice.findOne({
      product_name: product_name.trim(),
      product_type: productTypeId,
      ...(brandId ? { brand: brandId } : { brand: { $exists: false } }),
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Product price with this name and type already exists' },
        { status: 400 }
      );
    }

    const productPrice = new ProductPrice({
      product_name: product_name.trim(),
      product_type: productTypeId,
      brand: brandId,
      price: parseFloat(price),
      unit: unit || 'per piece',
      is_active: is_active !== false,
    });

    await productPrice.save();

    // Populate before returning
    await productPrice.populate('product_type', 'name');
    await productPrice.populate('brand', 'name');

    return NextResponse.json(
      { success: true, productPrice },
      { status: 201 }
    );
  } catch (error: any) {
    return handleApiError(error, 'Product Prices POST');
  }
}

