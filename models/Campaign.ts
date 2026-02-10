import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICampaign extends Document {
  name: string;
  type: 'promotion' | 'reminder' | 'announcement' | 'birthday' | 'custom';
  message_template: string;
  status: 'draft' | 'scheduled' | 'sending' | 'completed' | 'paused' | 'cancelled';
  scheduled_date?: Date;
  sent_at?: Date;
  created_by: mongoose.Types.ObjectId;
  // Filter criteria
  filter_criteria: {
    service_types?: string[];
    last_service_days_min?: number; // Minimum days since last service
    last_service_days_max?: number; // Maximum days since last service
    min_total_spent?: number;
    max_total_spent?: number;
    vehicle_types?: string[];
    include_all?: boolean; // Send to all customers
  };
  // Selected customers (if manually selected from preview)
  selected_customer_ids?: mongoose.Types.ObjectId[];
  // Statistics
  total_recipients: number;
  sent_count: number;
  delivered_count: number;
  failed_count: number;
  created_at: Date;
  updated_at: Date;
}

const CampaignSchema: Schema = new Schema({
  name: { 
    type: String, 
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['promotion', 'reminder', 'announcement', 'birthday', 'custom'],
    required: true
  },
  message_template: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'sending', 'completed', 'paused', 'cancelled'],
    default: 'draft'
  },
  scheduled_date: { type: Date },
  sent_at: { type: Date },
  created_by: {
    type: Schema.Types.ObjectId,
    ref: 'Staff',
    required: true
  },
  filter_criteria: {
    service_types: [{ type: String }],
    last_service_days_min: { type: Number },
    last_service_days_max: { type: Number },
    min_total_spent: { type: Number },
    max_total_spent: { type: Number },
    vehicle_types: [{ type: String }],
    include_all: { type: Boolean, default: false }
  },
  selected_customer_ids: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  total_recipients: { type: Number, default: 0 },
  sent_count: { type: Number, default: 0 },
  delivered_count: { type: Number, default: 0 },
  failed_count: { type: Number, default: 0 },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

// Update updated_at before saving
CampaignSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

// Delete the model if it exists to avoid schema conflicts
if (mongoose.models.Campaign) {
  delete mongoose.models.Campaign;
}

export default mongoose.model<ICampaign>('Campaign', CampaignSchema);

