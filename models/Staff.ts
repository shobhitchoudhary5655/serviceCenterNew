import mongoose, { Schema, Document, Model } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IStaff extends Document {
  name: string;
  email: string;
  password: string;
  role: 'owner' | 'admin' | 'invoice_biller' | 'production_manager' | 'service_manager';
  mobile: string;
  is_active: boolean;
  created_at: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const StaffSchema: Schema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['owner', 'admin', 'invoice_biller', 'production_manager', 'service_manager'], required: true },
  mobile: { type: String, required: true },
  is_active: { type: Boolean, default: true },
  created_at: { type: Date, default: Date.now },
});

StaffSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const staff = this as unknown as IStaff;
  staff.password = await bcrypt.hash(staff.password as string, 12);
  next();
});

StaffSchema.methods.comparePassword = async function(candidatePassword: string): Promise<boolean> {
  const staff = this as unknown as IStaff;
  return bcrypt.compare(candidatePassword, staff.password as string);
};

// In serverless environments, Mongoose may cache models with old schemas
// Delete and recreate to ensure we use the latest schema with new enum values
if (mongoose.models.Staff) {
  delete (mongoose.models as any).Staff;
}
if ((mongoose as any).modelSchemas && (mongoose as any).modelSchemas.Staff) {
  delete (mongoose as any).modelSchemas.Staff;
}

export default mongoose.model<IStaff>('Staff', StaffSchema);

