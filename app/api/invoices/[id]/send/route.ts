import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
// Import models index to register all models
import '@/models';
import Invoice from '@/models/Invoice';
import { getAuthUser } from '@/lib/auth';
import { sendWhatsAppMessage, formatMessageTemplate } from '@/lib/whatsapp';
import mongoose from 'mongoose';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authUser = await getAuthUser(request);

    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin' && authUser.role !== 'invoice_biller')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    await connectDB();

    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'Invalid invoice ID' }, { status: 400 });
    }

    const invoice = await Invoice.findById(params.id)
      .populate({
        path: 'service_id',
        populate: {
          path: 'user_id',
          select: 'name mobile vehicle_no email'
        },
      });

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const service = invoice.service_id as any;
    if (!service) {
      return NextResponse.json({ error: 'Service not found' }, { status: 404 });
    }

    const customer = service.user_id;
    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    if (!customer.mobile) {
      return NextResponse.json(
        { error: 'Customer WhatsApp number not available' },
        { status: 400 }
      );
    }

    // Format invoice message
    const messageTemplate = `Hi {customer_name}!

Your invoice for service is ready.

📋 Invoice Details:
Invoice No: {invoice_no}
Service Type: {service_type}
Service Date: {service_date}

💰 Amount Breakdown:
Subtotal: ₹{total_amount}
Discount: ₹{discount_amount}
GST: ₹{gst_amount}
Total Amount: ₹{final_amount}

Payment Status: {payment_status}

Thank you for your business!`;

    const message = formatMessageTemplate(messageTemplate, {
      customer_name: customer.name || 'Customer',
      invoice_no: invoice.invoice_no,
      service_type: service.service_type || 'Service',
      service_date: new Date(service.service_date).toLocaleDateString('en-IN'),
      total_amount: invoice.total_amount.toFixed(2),
      discount_amount: invoice.discount_amount.toFixed(2),
      gst_amount: invoice.gst_amount.toFixed(2),
      final_amount: invoice.final_amount.toFixed(2),
      payment_status: invoice.payment_received ? 'Paid' : 'Pending',
    });

    // Send WhatsApp message
    // const result = await sendWhatsAppMessage({
    //   to: customer.mobile,
    //   message: message,
    // });
    const result = await sendWhatsAppMessage({
      to: customer.mobile,
      type: 'template',
      message: 'work_assigned', // template name
      templateParams: [
        customer.name || 'Customer',
        invoice.invoice_no,
        service.service_type || 'Service',
        invoice.total_amount.toFixed(2),
        invoice.discount_amount.toFixed(2),
        invoice.final_amount.toFixed(2),
      ],
    });


    if (result.success) {
      // Update invoice
      invoice.sent_on_whatsapp = true;
      invoice.sent_at = new Date();
      await invoice.save();

      return NextResponse.json({
        success: true,
        message: 'Invoice sent successfully via WhatsApp',
        sid: result.sid,
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          message: result.error || 'Failed to send invoice via WhatsApp',
        },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('Error sending invoice via WhatsApp:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send invoice' },
      { status: 500 }
    );
  }
}
