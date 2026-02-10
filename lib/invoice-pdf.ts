import PDFDocument from 'pdfkit';
import { IInvoice } from '@/models/Invoice';
import { IService } from '@/models/Service';
import path from 'path';
import fs from 'fs';

interface InvoiceData {
  invoice: IInvoice;
  service: IService & { user_id?: { name?: string; mobile?: string; vehicle_no?: string; email?: string } };
}

export function generateInvoicePDF(data: InvoiceData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      // Patch PDFKit's font path before creating document
      // PDFKit looks for fonts in a 'data' directory
      const fontDataPath = path.join(process.cwd(), 'node_modules', 'pdfkit', 'js', 'data');
      const expectedPath = path.join(process.cwd(), '.next', 'server', 'vendor-chunks', 'data');
      
      // Create the expected directory if it doesn't exist
      if (!fs.existsSync(expectedPath)) {
        fs.mkdirSync(expectedPath, { recursive: true });
      }
      
      // Copy font files to expected location if they don't exist
      if (fs.existsSync(fontDataPath) && fs.existsSync(expectedPath)) {
        const fontFiles = fs.readdirSync(fontDataPath).filter(f => f.endsWith('.afm'));
        fontFiles.forEach(fontFile => {
          const sourcePath = path.join(fontDataPath, fontFile);
          const destPath = path.join(expectedPath, fontFile);
          if (!fs.existsSync(destPath)) {
            try {
              fs.copyFileSync(sourcePath, destPath);
            } catch (err) {
              // Ignore copy errors
            }
          }
        });
      }
      
      // Create PDF document
      const doc = new PDFDocument({ 
        margin: 50, 
        size: 'A4'
      });
      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        const pdfBuffer = Buffer.concat(buffers);
        resolve(pdfBuffer);
      });
      doc.on('error', reject);

      const { invoice, service } = data;
      const customer = service.user_id;

      // Header - PDFKit uses default font (Helvetica) which is built-in
      doc.fontSize(20).text('INVOICE', 50, 50, { align: 'center' });
      
      // Company Info (you can customize this)
      doc.fontSize(10);
      doc.text('Service Center', 50, 90);
      doc.text('Address: Your Service Center Address', 50, 105);
      doc.text('Phone: +91-XXXXXXXXXX', 50, 120);
      doc.text('Email: info@servicecenter.com', 50, 135);

      // Invoice Details
      doc.fontSize(12);
      doc.text('Invoice Details', 400, 90);
      doc.fontSize(10);
      doc.text(`Invoice No: ${invoice.invoice_no}`, 400, 110);
      doc.text(`Date: ${new Date(invoice.created_at).toLocaleDateString('en-IN')}`, 400, 125);
      doc.text(`Service Date: ${new Date(service.service_date).toLocaleDateString('en-IN')}`, 400, 140);

      // Customer Details
      let yPos = 180;
      doc.fontSize(12);
      doc.text('Bill To:', 50, yPos);
      doc.fontSize(10);
      yPos += 20;
      doc.text(`Name: ${customer?.name || 'N/A'}`, 50, yPos);
      yPos += 15;
      if (customer?.vehicle_no) {
        doc.text(`Vehicle No: ${customer.vehicle_no}`, 50, yPos);
        yPos += 15;
      }
      if (customer?.mobile) {
        doc.text(`Mobile: ${customer.mobile}`, 50, yPos);
        yPos += 15;
      }
      if (customer?.email) {
        doc.text(`Email: ${customer.email}`, 50, yPos);
        yPos += 15;
      }

      // Service Details
      yPos += 20;
      doc.fontSize(12);
      doc.text('Service Details', 50, yPos);
      yPos += 20;
      doc.fontSize(10);
      
      // Table Header
      doc.text('Description', 50, yPos);
      doc.text('Amount', 450, yPos);
      yPos += 20;
      
      doc.moveTo(50, yPos).lineTo(550, yPos).stroke();
      yPos += 10;

      // Service Type
      doc.text(`Service Type: ${service.service_type}`, 50, yPos);
      yPos += 15;

      // Labour Charge
      if (service.labour_charge > 0) {
        doc.text('Labour Charge', 50, yPos);
        doc.text(`₹${service.labour_charge.toFixed(2)}`, 450, yPos);
        yPos += 15;
      }

      // Parts Charge
      if (service.parts_charge > 0) {
        doc.text('Parts Charge', 50, yPos);
        doc.text(`₹${service.parts_charge.toFixed(2)}`, 450, yPos);
        yPos += 15;
      }

      // Subtotal
      yPos += 10;
      doc.moveTo(50, yPos).lineTo(550, yPos).stroke();
      yPos += 15;
      doc.text('Subtotal', 50, yPos);
      doc.text(`₹${invoice.total_amount.toFixed(2)}`, 450, yPos);
      yPos += 15;

      // Discount
      if (invoice.discount_amount > 0) {
        doc.text('Discount', 50, yPos);
        doc.text(`-₹${invoice.discount_amount.toFixed(2)}`, 450, yPos);
        yPos += 15;
      }

      // GST Details
      if (invoice.cgst && invoice.cgst > 0) {
        doc.text('CGST (9%)', 50, yPos);
        doc.text(`₹${invoice.cgst.toFixed(2)}`, 450, yPos);
        yPos += 15;
      }
      if (invoice.sgst && invoice.sgst > 0) {
        doc.text('SGST (9%)', 50, yPos);
        doc.text(`₹${invoice.sgst.toFixed(2)}`, 450, yPos);
        yPos += 15;
      }
      if (invoice.igst && invoice.igst > 0) {
        doc.text('IGST (18%)', 50, yPos);
        doc.text(`₹${invoice.igst.toFixed(2)}`, 450, yPos);
        yPos += 15;
      }

      // Total
      yPos += 10;
      doc.moveTo(50, yPos).lineTo(550, yPos).stroke();
      yPos += 15;
      doc.fontSize(14);
      doc.text('Total Amount', 50, yPos);
      doc.text(`₹${invoice.final_amount.toFixed(2)}`, 450, yPos);

      // Payment Status
      yPos += 40;
      doc.fontSize(10);
      doc.text(`Payment Status: ${invoice.payment_received ? 'Paid' : 'Pending'}`, 50, yPos);
      if (invoice.payment_received && invoice.payment_date) {
        yPos += 15;
        doc.text(`Payment Date: ${new Date(invoice.payment_date).toLocaleDateString('en-IN')}`, 50, yPos);
      }

      // Footer
      const pageHeight = doc.page.height;
      doc.fontSize(8);
      doc.text('Thank you for your business!', 50, pageHeight - 50, { align: 'center', width: 500 });
      doc.text('This is a computer-generated invoice.', 50, pageHeight - 35, { align: 'center', width: 500 });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
