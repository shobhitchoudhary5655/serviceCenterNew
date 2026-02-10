// Import all models to ensure they're registered in correct order
// This is critical for Next.js serverless functions

// Import base models first (no dependencies)
import './User';
import './Staff';
import './Brand';
import './ProductType';
import './ServiceType';
import './Campaign';
import './CampaignRecipient';
import './MessageTemplate';

// Import models that depend on User/Staff
import './Service';
import './Stock';
import './ServiceProduct';
import './Invoice';
import './Event';
import './ProductPrice';

// Re-export models for convenience
export { default as User } from './User';
export { default as Staff } from './Staff';
export { default as Brand } from './Brand';
export { default as ProductType } from './ProductType';
export { default as ServiceType } from './ServiceType';
export { default as Campaign } from './Campaign';
export { default as CampaignRecipient } from './CampaignRecipient';
export { default as MessageTemplate } from './MessageTemplate';
export { default as Service } from './Service';
export { default as Stock } from './Stock';
export { default as ServiceProduct } from './ServiceProduct';
export { default as Invoice } from './Invoice';
export { default as Event } from './Event';
export { default as ProductPrice } from './ProductPrice';

