import { Injectable } from '@nestjs/common';
import { PdfService } from '../pdf/pdf.service';
import { ChatOpenAI } from '@langchain/openai';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { PromptTemplate } from '@langchain/core/prompts';
import { RunnableSequence } from '@langchain/core/runnables';
import { StringOutputParser } from '@langchain/core/output_parsers';

@Injectable()
export class YoutubeService {
  private llm = new ChatOpenAI({ 
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: 'gpt-3.5-turbo'
  });

  constructor(private pdfService: PdfService) {}

  async recommend(pdfIds: string[]) {
    let topics = '';
    for (const id of pdfIds) {
      const text = await this.pdfService.getPdfText(id);
      const prompt = PromptTemplate.fromTemplate('Extract 3-5 key topics from this physics text for educational videos: {text}');
      const chain = RunnableSequence.from([
        prompt,
        this.llm,
        new StringOutputParser()
      ]);
      topics += (await chain.invoke({ text })) + '\n';
    }
    const searchQuery = `NCERT Class 11 Physics ${topics} explanation video tutorial`;
    // Scrape YouTube search results
    const { data } = await axios.get(`https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    const $ = cheerio.load(data);
    const videos: { title: string; url: string }[] = [];
    const scriptContent = $('script').toArray().find(el => {
      const htmlContent = $(el).html();
      return htmlContent?.includes('ytInitialData');
    });
    const scriptHtml = scriptContent ? $(scriptContent).html() : '';
    
    if (scriptHtml) {
      const match = scriptHtml.match(/var ytInitialData = (.*?);/s);
      if (match && match[1]) {
        const ytData = JSON.parse(match[1]);
        const contents = ytData.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents || [];
        for (const item of contents) {
          if (item.videoRenderer && videos.length < 5) {
            videos.push({
              title: item.videoRenderer.title.runs[0].text,
              url: `https://www.youtube.com/watch?v=${item.videoRenderer.videoId}`,
            });
          }
        }
      }
    }
    return videos;
  }
}