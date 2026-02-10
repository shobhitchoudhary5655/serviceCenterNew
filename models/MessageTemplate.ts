import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IMessageTemplate extends Document {
  name: string;
  category: 'promotion' | 'reminder' | 'announcement' | 'birthday' | 'custom';
  content: string;
  description?: string;
  is_active: boolean;
  created_by: mongoose.Types.ObjectId;
  created_at: Date;
  updated_at: Date;
}

const MessageTemplateSchema: Schema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    enum: ['promotion', 'reminder', 'announcement', 'birthday', 'custom'],
    required: true
  },
  content: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  is_active: {
    type: Boolean,
    default: true
  },
  created_by: {
    type: Schema.Types.ObjectId,
    ref: 'Staff',
    required: true
  },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

MessageTemplateSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

// Clear the cached model if it exists to avoid schema conflicts
if (mongoose.models.MessageTemplate) {
  delete mongoose.models.MessageTemplate;
}

export default mongoose.model<IMessageTemplate>('MessageTemplate', MessageTemplateSchema);

