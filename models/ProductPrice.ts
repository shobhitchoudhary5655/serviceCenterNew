import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IProductPrice extends Document {
  product_name: string;
  product_type: mongoose.Types.ObjectId;
  brand?: mongoose.Types.ObjectId;
  price: number;
  unit?: string; // e.g., 'per tyre', 'per liter', 'per piece'
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

const ProductPriceSchema: Schema = new Schema({
  product_name: { type: String, required: true },
  product_type: { 
    type: Schema.Types.ObjectId,
    ref: 'ProductType',
    required: true 
  },
  brand: { 
    type: Schema.Types.ObjectId,
    ref: 'Brand'
  },
  price: { type: Number, required: true },
  unit: { type: String, default: 'per piece' },
  is_active: { type: Boolean, default: true },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

// Update updated_at before saving
ProductPriceSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

// Delete the model if it exists to avoid schema conflicts
if (mongoose.models.ProductPrice) {
  delete mongoose.models.ProductPrice;
}

export default mongoose.model<IProductPrice>('ProductPrice', ProductPriceSchema);

