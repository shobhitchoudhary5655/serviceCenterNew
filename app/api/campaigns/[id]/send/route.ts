import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import mongoose from 'mongoose';
import '@/models';
import Campaign from '@/models/Campaign';
import CampaignRecipient from '@/models/CampaignRecipient';
import User from '@/models/User';
import Service from '@/models/Service';
import { getAuthUser } from '@/lib/auth';
import { handleApiError } from '@/lib/api-error-handler';
import { sendWhatsAppMessage, formatMessageTemplate } from '@/lib/whatsapp';

export async function POST(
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
      return handleApiError(dbError, 'Send Campaign - MongoDB Connection');
    }

    const campaign = await Campaign.findById(params.id);
    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }

    if (campaign.status === 'sending' || campaign.status === 'completed') {
      return NextResponse.json(
        { error: 'Campaign has already been sent or is currently sending' },
        { status: 400 }
      );
    }

    // Update campaign status to sending
    campaign.status = 'sending';
    campaign.sent_at = new Date();
    await campaign.save();

    // Get target customers - use selected_customer_ids if available, otherwise use filter criteria
    let customers: any[] = [];

    if (campaign.selected_customer_ids && campaign.selected_customer_ids.length > 0) {
      // Use manually selected customers
      const selectedIds = campaign.selected_customer_ids.map((id: any) =>
        typeof id === 'string' ? new mongoose.Types.ObjectId(id) : id
      );
      customers = await User.find({
        _id: { $in: selectedIds },
        mobile: { $exists: true, $ne: '' }
      }).lean();
    } else {
      // Fall back to filter criteria (all users in User model are customers)
      customers = await User.find({
        mobile: { $exists: true, $ne: '' }
      }).lean();

      // Apply filters (same logic as preview)
      if (!campaign.filter_criteria.include_all) {
        if (campaign.filter_criteria.service_types && campaign.filter_criteria.service_types.length > 0) {
          const customerIdsWithServices = await Service.distinct('user_id', {
            service_type: { $in: campaign.filter_criteria.service_types }
          });
          customers = customers.filter((c: any) =>
            customerIdsWithServices.some((id: any) => id.toString() === c._id.toString())
          );
        }

        if (campaign.filter_criteria.last_service_days_min !== undefined ||
          campaign.filter_criteria.last_service_days_max !== undefined) {
          const now = new Date();
          const customerServices = await Service.find({})
            .sort({ service_date: -1 })
            .lean();

          const customerLastService: Record<string, Date> = {};
          customerServices.forEach((service: any) => {
            const userId = service.user_id?.toString() || service.user_id;
            if (!customerLastService[userId] ||
              new Date(service.service_date) > customerLastService[userId]) {
              customerLastService[userId] = new Date(service.service_date);
            }
          });

          customers = customers.filter((customer: any) => {
            const lastService = customerLastService[customer._id.toString()];
            if (!lastService) return false;
            const daysSince = Math.floor((now.getTime() - lastService.getTime()) / (1000 * 60 * 60 * 24));
            if (campaign.filter_criteria.last_service_days_min !== undefined &&
              daysSince < campaign.filter_criteria.last_service_days_min) {
              return false;
            }
            if (campaign.filter_criteria.last_service_days_max !== undefined &&
              daysSince > campaign.filter_criteria.last_service_days_max) {
              return false;
            }
            return true;
          });
        }

        if (campaign.filter_criteria.min_total_spent !== undefined ||
          campaign.filter_criteria.max_total_spent !== undefined) {
          const customerTotals: Record<string, number> = {};
          const services = await Service.find({}).lean();
          services.forEach((service: any) => {
            const userId = service.user_id?.toString() || service.user_id;
            customerTotals[userId] = (customerTotals[userId] || 0) + (service.amount_paid || 0);
          });

          customers = customers.filter((customer: any) => {
            const total = customerTotals[customer._id.toString()] || 0;
            if (campaign.filter_criteria.min_total_spent !== undefined &&
              total < campaign.filter_criteria.min_total_spent) {
              return false;
            }
            if (campaign.filter_criteria.max_total_spent !== undefined &&
              total > campaign.filter_criteria.max_total_spent) {
              return false;
            }
            return true;
          });
        }
      }

      // Get customer service data for personalization
      const customerServices = await Service.find({})
        .populate('user_id', 'name mobile vehicle_no')
        .sort({ service_date: -1 })
        .lean();

      const customerDataMap: Record<string, any> = {};
      customerServices.forEach((service: any) => {
        const userId = service.user_id?._id?.toString() || service.user_id?.toString();
        if (!userId) return;

        if (!customerDataMap[userId]) {
          customerDataMap[userId] = {
            last_service_date: service.service_date,
            next_due_date: service.next_due_date,
            total_spent: 0,
          };
        }
        customerDataMap[userId].total_spent += service.amount_paid || 0;
        if (new Date(service.service_date) > new Date(customerDataMap[userId].last_service_date)) {
          customerDataMap[userId].last_service_date = service.service_date;
          customerDataMap[userId].next_due_date = service.next_due_date;
        }
      });

      // Create recipients and send messages
      let sentCount = 0;
      let failedCount = 0;

      for (const customer of customers) {
        let recipient: any = null;
        try {
          const customerData = customerDataMap[customer._id.toString()] || {};
          const customerInfo = customer as any;

          console.log(`\n📧 Processing customer: ${customerInfo.name} (${customerInfo.mobile})`);

          // Personalize message
          const personalizedMessage = formatMessageTemplate(campaign.message_template, {
            customer_name: customerInfo.name || 'Customer',
            vehicle_no: customerInfo.vehicle_no || 'N/A',
            phone_number: customerInfo.mobile || '',
            last_service_date: customerData.last_service_date
              ? new Date(customerData.last_service_date).toLocaleDateString('en-IN')
              : 'N/A',
            next_due_date: customerData.next_due_date
              ? new Date(customerData.next_due_date).toLocaleDateString('en-IN')
              : 'N/A',
            total_spent: customerData.total_spent || 0,
          });

          // Create recipient record first
          recipient = new CampaignRecipient({
            campaign_id: campaign._id,
            customer_id: customer._id,
            phone_number: customerInfo.mobile, // Use mobile field from User model
            personalized_message: personalizedMessage,
            status: 'pending',
          });
          await recipient.save();
          console.log(`✅ Recipient record created for ${customerInfo.mobile}`);

          // Send WhatsApp message
          console.log(`📤 Attempting to send message to: ${customerInfo.mobile}`);
          // const result = await sendWhatsAppMessage({
          //   to: customerInfo.mobile, // Use mobile field from User model
          //   message: personalizedMessage,
          // });
          const result = await sendWhatsAppMessage({
            to: customer.mobile,
            type: 'template',
            message: 'fixandfurnish', // template name
            templateParams: [
              customerInfo.name || 'Customer',
              customerInfo.vehicle_no || 'N/A',
              customerInfo.mobile || '',
              customerData.last_service_date || 'N/A',
              customerData.next_due_date || 'N/A',
              customerData.total_spent || 0,
            ],
          });


          if (result.success) {
            recipient.status = 'sent';
            recipient.sent_at = new Date();
            sentCount++;
            console.log(`✅ Message sent successfully to ${customerInfo.mobile}. SID: ${result.sid}`);
          } else {
            recipient.status = 'failed';
            recipient.error_message = result.error || 'Failed to send message - check server logs for details';
            failedCount++;
            console.error(`❌ Failed to send message to ${customerInfo.mobile}. Error: ${result.error}`);
          }

          await recipient.save();

          // Rate limiting - wait 1 second between messages
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error: any) {
          console.error(`\n❌ Exception sending to customer ${customer._id}:`);
          console.error('Error type:', error.constructor.name);
          console.error('Error message:', error.message);
          console.error('Error code:', error.code);
          console.error('Full error:', JSON.stringify(error, Object.getOwnPropertyNames(error), 2));

          // Update recipient with error if it exists, otherwise create one
          try {
            if (!recipient) {
              recipient = await CampaignRecipient.findOne({
                campaign_id: campaign._id,
                customer_id: customer._id,
              });
            }

            if (recipient) {
              recipient.status = 'failed';
              recipient.error_message = error.message || error.toString() || 'Exception occurred while sending';
              await recipient.save();
            } else {
              // Create recipient record with error
              const customerInfo = customer as any;
              recipient = new CampaignRecipient({
                campaign_id: campaign._id,
                customer_id: customer._id,
                phone_number: customerInfo.mobile || 'N/A',
                personalized_message: 'Error occurred before message personalization',
                status: 'failed',
                error_message: error.message || error.toString() || 'Exception occurred while sending',
              });
              await recipient.save();
            }
          } catch (saveError: any) {
            console.error('❌ Failed to save error to recipient:', saveError.message);
          }

          failedCount++;
        }
      }

      // Update campaign statistics
      campaign.total_recipients = customers.length;
      campaign.sent_count = sentCount;
      campaign.failed_count = failedCount;
      campaign.status = 'completed';
      await campaign.save();

      return NextResponse.json({
        success: true,
        message: `Campaign sent to ${sentCount} customers. ${failedCount} failed.`,
        stats: {
          total: customers.length,
          sent: sentCount,
          failed: failedCount,
        },
      });
    }
  } catch (error: any) {
    return handleApiError(error, 'Send Campaign');
  }

}
