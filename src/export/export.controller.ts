import { Controller, Post, Body, Res, Get, Param } from '@nestjs/common';
import { Response } from 'express';
import { ExportService, ExportFilters } from './export.service';
import * as path from 'path';
import * as fs from 'fs';

export class ExportDto {
  format: 'csv' | 'xlsx' | 'pdf';
  filters?: ExportFilters;
}

@Controller('export')
export class ExportController {
  constructor(private readonly exportService: ExportService) {}

  @Post('orders')
  async exportOrders(@Body() exportDto: ExportDto) {
    const { format, filters = {} } = exportDto;

    let fileName: string;

    switch (format) {
      case 'csv':
        fileName = await this.exportService.exportToCSV(filters);
        break;
      case 'xlsx':
        fileName = await this.exportService.exportToXLSX(filters);
        break;
      case 'pdf':
        fileName = await this.exportService.exportToPDF(filters);
        break;
      default:
        throw new Error('Unsupported export format');
    }

    return {
      success: true,
      fileName,
      downloadUrl: `/export/download/${fileName}`,
    };
  }

  @Get('download/:fileName')
  async downloadFile(
    @Param('fileName') fileName: string,
    @Res() res: Response,
  ) {
    const filePath = path.join(process.cwd(), 'exports', fileName);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    const fileExtension = path.extname(fileName).toLowerCase();
    let contentType = 'application/octet-stream';

    switch (fileExtension) {
      case '.csv':
        contentType = 'text/csv';
        break;
      case '.xlsx':
        contentType =
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        break;
      case '.pdf':
        contentType = 'application/pdf';
        break;
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

    // Clean up file after download (optional)
    fileStream.on('end', () => {
      setTimeout(() => {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }, 5000); // Delete after 5 seconds
    });
  }
}
