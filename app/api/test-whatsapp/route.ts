import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { sendWhatsAppMessage } from '@/lib/whatsapp';

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);

    if (!authUser || (authUser.role !== 'owner' && authUser.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { phone, message } = await request.json();

    if (!phone || !message) {
      return NextResponse.json(
        { error: 'Phone and message are required' },
        { status: 400 }
      );
    }

    console.log('\n🧪 TEST: Starting WhatsApp message test...');
    console.log('📱 Test phone:', phone);
    console.log('📝 Test message:', message);

    // const result = await sendWhatsAppMessage({
    //   to: phone,
    //   message: message,
    // });
    const result = await sendWhatsAppMessage({
      to: phone,
      type: 'template',
      message: 'work_assigned', // template name
      languageCode: 'en',
      templateParams: [
        message,
        message,
        message,
        message,
        message,
        message,
      ],
    });


    if (result.success) {
      return NextResponse.json({
        success: true,
        message: 'WhatsApp message sent successfully',
        sid: result.sid,
        details: {
          phone: phone,
          message: message.substring(0, 50) + '...',
        },
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          error: result.error || 'Failed to send WhatsApp message',
          details: {
            phone: phone,
            message: message.substring(0, 50) + '...',
          },
        },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('❌ Test error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Test failed',
      },
      { status: 500 }
    );
  }
}

