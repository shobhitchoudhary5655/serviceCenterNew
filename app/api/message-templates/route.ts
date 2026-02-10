import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
// Import models index to register all models
import '@/models';
import MessageTemplate from '@/models/MessageTemplate';
import { getAuthUser } from '@/lib/auth';
import mongoose from 'mongoose';

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const authUser = await getAuthUser(request);
    
    // Allow owner, admin, and invoice_biller to view message templates
    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin' && authUser.role !== 'invoice_biller')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const is_active = searchParams.get('is_active');

    const filter: any = {};
    if (category) {
      filter.category = category;
    }
    if (is_active !== null && is_active !== undefined) {
      filter.is_active = is_active === 'true';
    }

    const templates = await MessageTemplate.find(filter)
      .populate('created_by', 'name email')
      .sort({ created_at: -1 });

    return NextResponse.json({ templates });
  } catch (error: any) {
    console.error('Error fetching message templates:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch message templates' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const authUser = await getAuthUser(request);
    
    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const body = await request.json();
    const { name, category, content, description, is_active } = body;

    if (!name || !category || !content) {
      return NextResponse.json(
        { error: 'Name, category, and content are required' },
        { status: 400 }
      );
    }

    const template = new MessageTemplate({
      name,
      category,
      content,
      description: description || '',
      is_active: is_active !== undefined ? is_active : true,
      created_by: new mongoose.Types.ObjectId(authUser.userId),
    });

    await template.save();

    return NextResponse.json(
      { message: 'Message template created successfully', template },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error creating message template:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create message template' },
      { status: 500 }
    );
  }
}

