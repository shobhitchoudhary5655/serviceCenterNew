import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IProductType extends Document {
  name: string;
  created_at: Date;
  updated_at: Date;
}

const ProductTypeSchema: Schema = new Schema({
  name: { 
    type: String, 
    required: true,
    unique: true,
    trim: true
  },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

// Update updated_at before saving
ProductTypeSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

// Delete the model if it exists to avoid schema conflicts
if (mongoose.models.ProductType) {
  delete mongoose.models.ProductType;
}

export default mongoose.model<IProductType>('ProductType', ProductTypeSchema);

