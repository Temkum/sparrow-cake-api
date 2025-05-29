import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from '../orders/entities/order.entity';
import * as csvWriter from 'csv-writer';
import * as XLSX from 'xlsx';
import * as puppeteer from 'puppeteer';
import * as fs from 'fs';
import * as path from 'path';

export interface ExportFilters {
  startDate?: Date;
  endDate?: Date;
  status?: string;
  customerName?: string;
}

@Injectable()
export class ExportService {
  constructor(
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
  ) {}

  async getFilteredOrders(filters: ExportFilters): Promise<Order[]> {
    const query = this.orderRepository.createQueryBuilder('order');

    if (filters.startDate) {
      query.andWhere('order.createdAt >= :startDate', {
        startDate: filters.startDate,
      });
    }

    if (filters.endDate) {
      query.andWhere('order.createdAt <= :endDate', {
        endDate: filters.endDate,
      });
    }

    if (filters.status) {
      query.andWhere('order.status = :status', { status: filters.status });
    }

    if (filters.customerName) {
      query.andWhere('order.customerName ILIKE :customerName', {
        customerName: `%${filters.customerName}%`,
      });
    }

    return query.orderBy('order.createdAt', 'DESC').getMany();
  }

  async exportToCSV(filters: ExportFilters): Promise<string> {
    const orders = await this.getFilteredOrders(filters);
    const fileName = `orders_${Date.now()}.csv`;
    const filePath = path.join(process.cwd(), 'exports', fileName);

    // Ensure exports directory exists
    const exportDir = path.dirname(filePath);
    if (!fs.existsSync(exportDir)) {
      fs.mkdirSync(exportDir, { recursive: true });
    }

    const writer = csvWriter.createObjectCsvWriter({
      path: filePath,
      header: [
        { id: 'id', title: 'Order ID' },
        { id: 'orderNumber', title: 'Order Number' },
        { id: 'customerName', title: 'Customer Name' },
        { id: 'customerEmail', title: 'Customer Email' },
        { id: 'totalAmount', title: 'Total Amount' },
        { id: 'status', title: 'Status' },
        { id: 'createdAt', title: 'Created Date' },
        { id: 'shippingAddress', title: 'Shipping Address' },
        { id: 'notes', title: 'Notes' },
      ],
    });

    const records = orders.map((order) => ({
      ...order,
      createdAt: order.created_at.toISOString().split('T')[0],
      totalAmount: Number(
        order.items.reduce((sum, item) => sum + item.total, 0),
      ).toFixed(2),
    }));

    await writer.writeRecords(records);
    return fileName;
  }

  async exportToXLSX(filters: ExportFilters): Promise<string> {
    const orders = await this.getFilteredOrders(filters);
    const fileName = `orders_${Date.now()}.xlsx`;
    const filePath = path.join(process.cwd(), 'exports', fileName);

    // Ensure exports directory exists
    const exportDir = path.dirname(filePath);
    if (!fs.existsSync(exportDir)) {
      fs.mkdirSync(exportDir, { recursive: true });
    }

    const workbook = XLSX.utils.book_new();

    const data = orders.map((order) => ({
      'Order ID': order.id,
      'Order Number': order.order_number,
      'Customer Name': order.customer.name,
      'Total Amount': Number(
        order.items.reduce((sum, item) => sum + item.total, 0),
      ).toFixed(2),
      Status: order.status,
      'Created Date': order.created_at.toISOString().split('T')[0],
      'Shipping Address': order.address || '',
      Notes: order.notes || '',
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);

    // Auto-size columns
    const colWidths = Object.keys(data[0] || {}).map((key) => ({
      wch: Math.max(key.length, 15),
    }));
    worksheet['!cols'] = colWidths;

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Orders');
    XLSX.writeFile(workbook, filePath);

    return fileName;
  }

  async exportToPDF(filters: ExportFilters): Promise<string> {
    const orders = await this.getFilteredOrders(filters);
    const fileName = `orders_${Date.now()}.pdf`;
    const filePath = path.join(process.cwd(), 'exports', fileName);

    // Ensure exports directory exists
    const exportDir = path.dirname(filePath);
    if (!fs.existsSync(exportDir)) {
      fs.mkdirSync(exportDir, { recursive: true });
    }

    const html = this.generatePDFTemplate(orders);

    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });

    await page.pdf({
      path: filePath,
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20px',
        bottom: '20px',
        left: '20px',
        right: '20px',
      },
    });

    await browser.close();
    return fileName;
  }

  private generatePDFTemplate(orders: Order[]): string {
    const tableRows = orders
      .map(
        (order) => `
      <tr>
        <td>${order.id}</td>
        <td>${order.order_number}</td>
        <td>${order.customer.name}</td>
        <td>${order.customer.email}</td>
        <td>$${Number(order.items.reduce((sum, item) => sum + item.total, 0)).toFixed(2)}</td>
        <td>${order.status}</td>
        <td>${order.created_at.toISOString().split('T')[0]}</td>
      </tr>
    `,
      )
      .join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { color: #333; text-align: center; margin-bottom: 30px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; font-weight: bold; }
          tr:nth-child(even) { background-color: #f9f9f9; }
          .summary { margin-bottom: 20px; }
        </style>
      </head>
      <body>
        <h1>Orders Export Report</h1>
        <div class="summary">
          <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
          <p><strong>Total Orders:</strong> ${orders.length}</p>
          <p><strong>Total Value:</strong> $${orders.reduce((sum, order) => sum + Number(order.items.reduce((sum, item) => sum + item.total, 0)), 0).toFixed(2)}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Order Number</th>
              <th>Customer</th>
              <th>Email</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      </body>
      </html>
    `;
  }
}
