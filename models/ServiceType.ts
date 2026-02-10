import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IServiceType extends Document {
  name: string;
  label: string; // Display label (e.g., "Oil Change", "Tyre Change")
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

const ServiceTypeSchema: Schema = new Schema({
  name: { 
    type: String, 
    required: true,
    unique: true,
    trim: true,
    lowercase: true // Store as lowercase for consistency
  },
  label: { 
    type: String, 
    required: true,
    trim: true
  },
  is_active: { 
    type: Boolean, 
    default: true 
  },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

// Update updated_at before saving
ServiceTypeSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

// Delete the model if it exists to avoid schema conflicts
if (mongoose.models.ServiceType) {
  delete mongoose.models.ServiceType;
}

export default mongoose.model<IServiceType>('ServiceType', ServiceTypeSchema);

