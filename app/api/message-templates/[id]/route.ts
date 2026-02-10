import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
// Import models index to register all models
import '@/models';
import MessageTemplate from '@/models/MessageTemplate';
import { getAuthUser } from '@/lib/auth';
import mongoose from 'mongoose';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    const authUser = await getAuthUser(request);
    
    // Allow owner, admin, and invoice_biller to view message templates
    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin' && authUser.role !== 'invoice_biller')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'Invalid template ID' }, { status: 400 });
    }

    const template = await MessageTemplate.findById(params.id)
      .populate('created_by', 'name email');

    if (!template) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }

    return NextResponse.json({ template });
  } catch (error: any) {
    console.error('Error fetching message template:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch message template' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    const authUser = await getAuthUser(request);
    
    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'Invalid template ID' }, { status: 400 });
    }

    const body = await request.json();
    const { name, category, content, description, is_active } = body;

    const template = await MessageTemplate.findById(params.id);

    if (!template) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }

    if (name) template.name = name;
    if (category) template.category = category;
    if (content) template.content = content;
    if (description !== undefined) template.description = description;
    if (is_active !== undefined) template.is_active = is_active;

    await template.save();

    return NextResponse.json({
      message: 'Message template updated successfully',
      template,
    });
  } catch (error: any) {
    console.error('Error updating message template:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update message template' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    const authUser = await getAuthUser(request);
    
    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'Invalid template ID' }, { status: 400 });
    }

    const template = await MessageTemplate.findByIdAndDelete(params.id);

    if (!template) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Message template deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting message template:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete message template' },
      { status: 500 }
    );
  }
}

