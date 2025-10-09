import { Injectable } from '@nestjs/common';
import { PdfService } from '../pdf/pdf.service';
import { PrismaService } from '../prisma/prisma.service';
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
    modelName: 'gpt-3.5-turbo',
    temperature: 0.7
  });

  constructor(
    private pdfService: PdfService,
    private prisma: PrismaService
  ) {}

  /**
   * Recommend YouTube videos based on PDFs and optional chat context.
   * @param pdfIds Array of uploaded PDF IDs
   * @param lastChatContext Optional string with last chat message or summary
   */
  async recommend(pdfIds: string[], lastChatContext?: string, userId?: string) {
    // Check remaining video attempts if userId is provided
    if (userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        throw new Error('User not found');
      }

      if (user.remainingVideos <= 0) {
        throw new Error('You have reached the maximum number of video recommendations. Please try again later.');
      }

      // Decrement remaining video attempts
      await this.prisma.user.update({
        where: { id: userId },
        data: { remainingVideos: user.remainingVideos - 1 }
      });
    }

    let topicsText = '';

    // Extract topics from all PDFs
    for (const id of pdfIds) {
      const text = await this.pdfService.getPdfText(id);

      const prompt = PromptTemplate.fromTemplate(`
You are an educational content assistant.
${lastChatContext ? 'Student recently discussed: {context}' : ''}
Given the following physics text from NCERT Class 11:
{text}

1. Extract 3-5 key concepts or topics that a student may need help understanding.
2. For each topic, suggest a search-friendly phrase suitable for YouTube educational videos.
3. Include alternative names for concepts if relevant.
Return the results as a bullet list of search phrases.
      `);

      const chain = RunnableSequence.from([
        prompt,
        this.llm,
        new StringOutputParser()
      ]);

      const topics = await chain.invoke({ text, context: lastChatContext });
      topicsText += topics + '\n';
    }

    const searchQuery = `NCERT Class 11 Physics ${topicsText}`;

    // Scrape YouTube for top videos
    const { data } = await axios.get(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`,
      { headers: { 'User-Agent': 'Mozilla/5.0' } }
    );

    const $ = cheerio.load(data);
    const videos: { title: string; url: string }[] = [];

    // Locate script tag containing ytInitialData
    const scriptContent = $('script')
      .toArray()
      .find(el => $(el).html()?.includes('ytInitialData'));
    const scriptHtml = scriptContent ? $(scriptContent).html() : '';

    if (scriptHtml) {
      const match = scriptHtml.match(/var ytInitialData = (.*?);<\/script>/s) 
                    || scriptHtml.match(/window\["ytInitialData"\] = (.*?);/s);

      if (match && match[1]) {
        const ytData = JSON.parse(match[1]);
        const contents =
          ytData.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents || [];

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
