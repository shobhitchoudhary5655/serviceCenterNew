import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICampaignRecipient extends Document {
  campaign_id: mongoose.Types.ObjectId;
  customer_id: mongoose.Types.ObjectId;
  phone_number: string;
  personalized_message: string;
  status: 'pending' | 'sent' | 'delivered' | 'failed' | 'read';
  error_message?: string;
  sent_at?: Date;
  delivered_at?: Date;
  read_at?: Date;
  created_at: Date;
  updated_at: Date;
}

const CampaignRecipientSchema: Schema = new Schema({
  campaign_id: {
    type: Schema.Types.ObjectId,
    ref: 'Campaign',
    required: true
  },
  customer_id: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  phone_number: {
    type: String,
    required: true
  },
  personalized_message: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'sent', 'delivered', 'failed', 'read'],
    default: 'pending'
  },
  error_message: { type: String },
  sent_at: { type: Date },
  delivered_at: { type: Date },
  read_at: { type: Date },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

// Update updated_at before saving
CampaignRecipientSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

// Indexes for faster queries
CampaignRecipientSchema.index({ campaign_id: 1 });
CampaignRecipientSchema.index({ customer_id: 1 });
CampaignRecipientSchema.index({ status: 1 });

// Delete the model if it exists to avoid schema conflicts
if (mongoose.models.CampaignRecipient) {
  delete mongoose.models.CampaignRecipient;
}

export default mongoose.model<ICampaignRecipient>('CampaignRecipient', CampaignRecipientSchema);

