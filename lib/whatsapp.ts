// // WhatsApp API integration helper using Twilio

// import twilio from 'twilio';

// // Ensure we're using the default export correctly
// const TwilioClient = twilio;

// // Twilio Credentials - Load from environment variables
// const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
// const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
// // Using Twilio Sandbox number for testing - replace with your approved WhatsApp number for production
// // To use your own number, set it up in Twilio Console > Messaging > WhatsApp Senders
// const TWILIO_WHATSAPP_FROM = process.env.TWILIO_WHATSAPP_FROM;

// export interface WhatsAppMessage {
//   to: string;
//   message: string;
//   type?: 'text' | 'template' | 'document';
//   document_url?: string;
// }

// export interface WhatsAppSendResult {
//   success: boolean;
//   error?: string;
//   sid?: string;
// }

// export async function sendWhatsAppMessage(msg: WhatsAppMessage): Promise<WhatsAppSendResult> {
//   try {
//     console.log('🚀 Starting WhatsApp send process...');
//     console.log('📋 Input:', { to: msg.to, messageLength: msg.message?.length });

//     // Validate credentials
//     if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_WHATSAPP_FROM) {
//       const errorMsg = 'Twilio is not configured';
//       console.error('❌', errorMsg);
//       return {
//         success: false,
//         error: errorMsg,
//       };
//     }

//     // Validate required fields
//     if (!msg.to || !msg.message) {
//       const errorMsg = 'Phone and message are required';
//       console.error('❌', errorMsg);
//       return {
//         success: false,
//         error: errorMsg,
//       };
//     }

//     // Clean phone number - remove all non-digit characters (same as working example)
//     const cleanPhone = msg.to.replace(/\D/g, '');

//     if (!cleanPhone || cleanPhone.length < 10) {
//       const errorMsg = `Invalid phone number: ${msg.to} (cleaned: ${cleanPhone})`;
//       console.error('❌', errorMsg);
//       return {
//         success: false,
//         error: errorMsg,
//       };
//     }

//     // Format phone number for Twilio WhatsApp (add + prefix and whatsapp: prefix)
//     const toNumber = `whatsapp:+${cleanPhone}`;

//     console.log('📱 Original phone:', msg.to);
//     console.log('📱 Cleaned phone:', cleanPhone);
//     console.log('📱 Formatted for Twilio:', toNumber);
//     console.log('📱 From number:', TWILIO_WHATSAPP_FROM);
//     console.log('📝 Message preview:', msg.message.substring(0, 50) + '...');

//     // Initialize Twilio client
//     console.log('🔧 Initializing Twilio client...');
//     console.log('Account SID:', TWILIO_ACCOUNT_SID.substring(0, 10) + '...');
//     const client = TwilioClient(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
//     console.log('✅ Twilio client initialized successfully');

//     // Send message via Twilio
//     console.log('📤 Sending message via Twilio API...');
//     const response = await client.messages.create({
//       from: TWILIO_WHATSAPP_FROM,
//       to: toNumber,
//       body: msg.message,
//     });

//     console.log('📥 Twilio response received:', {
//       sid: response.sid,
//       status: response.status,
//       errorCode: response.errorCode,
//       errorMessage: response.errorMessage,
//     });

//     if (response.sid) {
//       console.log('✅ WhatsApp message sent successfully. SID:', response.sid);
//       console.log('📊 Status:', response.status);
//       return {
//         success: true,
//         sid: response.sid,
//       };
//     } else {
//       const errorMsg = response.errorMessage || 'Message sent but no SID returned';
//       console.error('❌', errorMsg);
//       return {
//         success: false,
//         error: errorMsg,
//       };
//     }
//   } catch (error: any) {
//     console.error('❌ WhatsApp API exception caught:');
//     console.error('Error type:', error.constructor.name);
//     console.error('Error message:', error.message);
//     console.error('Full error:', JSON.stringify(error, Object.getOwnPropertyNames(error), 2));

//     if (error.code) {
//       console.error('Twilio error code:', error.code);
//     }
//     if (error.status) {
//       console.error('Twilio status:', error.status);
//     }
//     if (error.moreInfo) {
//       console.error('More info:', error.moreInfo);
//     }
//     if (error.stack) {
//       console.error('Stack trace:', error.stack);
//     }

//     const errorMsg = error.message || error.toString() || 'Unknown error occurred';
//     return {
//       success: false,
//       error: errorMsg,
//     };
//   }
// }

// export function formatMessageTemplate(template: string, data: Record<string, any>): string {
//   let message = template;

//   // Support both {key} and {{key}} formats
//   Object.keys(data).forEach((key) => {
//     // Replace {key} format
//     const regex1 = new RegExp(`\\{${key}\\}`, 'g');
//     message = message.replace(regex1, String(data[key] || ''));
//     // Replace {{key}} format
//     const regex2 = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
//     message = message.replace(regex2, String(data[key] || ''));
//   });

//   return message;
// }



import https from 'https';

/* =======================
   Interfaces (UNCHANGED)
======================= */

export interface WhatsAppMessage {
  to: string;
  message: string; // text body OR template name
  type?: 'text' | 'template' | 'document';
  document_url?: string;

  // template-only
  templateParams?: Array<string | number>;
  languageCode?: string;
}

export interface WhatsAppSendResult {
  success: boolean;
  error?: string;
  sid?: string; // compatibility with Twilio
}

/* =======================
   Phone Formatter
======================= */

const formatPhoneForWhatsApp = (phone: string): string | null => {
  if (!phone) return null;

  let cleaned = phone.replace(/[\s\-\(\)]/g, '');

  if (cleaned.startsWith('+')) cleaned = cleaned.slice(1);
  if (cleaned.startsWith('0')) cleaned = cleaned.slice(1);

  // India default
  if (cleaned.length === 10) cleaned = `91${cleaned}`;

  if (!/^\d{10,15}$/.test(cleaned)) return null;

  return cleaned;
};

/* =======================
   Meta API Request
======================= */

const sendMetaRequest = async (payload: any): Promise<WhatsAppSendResult> => {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!accessToken || !phoneNumberId) {
    return { success: false, error: 'WhatsApp Meta not configured' };
  }

  const body = JSON.stringify(payload);

  const options: https.RequestOptions = {
    hostname: 'graph.facebook.com',
    path: `/v21.0/${phoneNumberId}/messages`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      'Content-Length': Buffer.byteLength(body),
    },
  };

  return new Promise((resolve) => {
    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          resolve({ success: true, sid: 'meta-message-id' });
        } else {
          try {
            const parsed = JSON.parse(data);
            resolve({
              success: false,
              error: parsed.error?.message || 'WhatsApp Meta error',
            });
          } catch {
            resolve({ success: false, error: data });
          }
        }
      });
    });

    req.on('error', (err) => {
      resolve({ success: false, error: err.message });
    });

    req.write(body);
    req.end();
  });
};

/* =======================
   MAIN SEND FUNCTION
======================= */

export async function sendWhatsAppMessage(
  msg: WhatsAppMessage
): Promise<WhatsAppSendResult> {
  try {
    if (!msg.to || !msg.message) {
      return { success: false, error: 'Phone and message are required' };
    }

    const formattedPhone = formatPhoneForWhatsApp(msg.to);
    if (!formattedPhone) {
      return { success: false, error: 'Invalid phone number' };
    }

    /* ---------- TEXT ---------- */
    if (!msg.type || msg.type === 'text') {
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: formattedPhone,
        type: 'text',
        text: {
          body: msg.message.substring(0, 4096),
        },
      };

      return await sendMetaRequest(payload);
    }

    /* ---------- TEMPLATE ---------- */
    if (msg.type === 'template') {
      const components =
        msg.templateParams && msg.templateParams.length > 0
          ? [
            {
              type: 'body',
              parameters: msg.templateParams.map((param) => ({
                type: 'text',
                text: String(param || 'N/A').substring(0, 1024),
              })),
            },
          ]
          : undefined;

      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: formattedPhone,
        type: 'template',
        template: {
          name: msg.message,
          language: {
            code: msg.languageCode || 'en',
          },
          ...(components ? { components } : {}),
        },
      };

      return await sendMetaRequest(payload);
    }

    /* ---------- DOCUMENT ---------- */
    if (msg.type === 'document' && msg.document_url) {
      const payload = {
        messaging_product: 'whatsapp',
        to: formattedPhone,
        type: 'document',
        document: {
          link: msg.document_url,
          caption: msg.message || '',
        },
      };

      return await sendMetaRequest(payload);
    }

    return { success: false, error: 'Unsupported message type' };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/* =======================
   Template Formatter (UNCHANGED)
======================= */

export function formatMessageTemplate(
  template: string,
  data: Record<string, any>
): string {
  let message = template;

  Object.keys(data).forEach((key) => {
    message = message.replace(
      new RegExp(`\\{\\{?${key}\\}?\\}`, 'g'),
      String(data[key] ?? '')
    );
  });

  return message;
}
