import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.js';
import { InternalServerErrorException } from '@nestjs/common';

interface DocumentItem {
  pageContent: string;
  metadata: {
    loc: { pageNumber: number };
    source: string;
  };
}

export class CustomPDFLoader {
  private filePath: string;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  async load(): Promise<DocumentItem[]> {
    try {
      // Load PDF from file path
      const loadingTask = pdfjs.getDocument(this.filePath);
      const pdf = await loadingTask.promise;
      
      const documents: DocumentItem[] = [];
      
      // Process each page
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        
        // Extract text from page
        const pageText = textContent.items
          .map((item: any) => item.str)
          .join(' ');
        
        documents.push({
          pageContent: pageText,
          metadata: {
            loc: { pageNumber: pageNum },
            source: this.filePath,
          },
        });
      }
      
      return documents;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new InternalServerErrorException(`Failed to load PDF: ${errorMessage}`);
    }
  }
}