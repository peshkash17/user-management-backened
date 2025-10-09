import { Injectable } from '@nestjs/common';
import { createClient } from '@supabase/supabase-js';
import { PrismaService } from '../prisma/prisma.service';
import { PdfService } from '../pdf/pdf.service';
import { OpenAIEmbeddings } from '@langchain/openai';
import { SupabaseVectorStore } from '@langchain/community/vectorstores/supabase';
import { ChatOpenAI } from '@langchain/openai';
import { createStuffDocumentsChain } from 'langchain/chains/combine_documents';
import { PromptTemplate } from '@langchain/core/prompts';

@Injectable()
export class ChatService {
  private supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);
  private llm = new ChatOpenAI({ 
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: 'gpt-3.5-turbo'
  });

  constructor(
    private prisma: PrismaService,
    private pdfService: PdfService
  ) {}

  async query(message: string, pdfIds: string[], chatId: string | null, userId: string) {
    try {
      // Check remaining chat attempts
      const user = await this.prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        throw new Error('User not found');
      }

      if (user.remainingChats <= 0) {
        throw new Error('You have reached the maximum number of chat attempts. Please try again later.');
      }

      // Decrement remaining chat attempts
      await this.prisma.user.update({
        where: { id: userId },
        data: { remainingChats: user.remainingChats - 1 }
      });
      // Ensure all PDFs are ingested before querying
      for (const pdfId of pdfIds) {
        await this.pdfService.ingest(pdfId);
      }
      
      const embeddings = new OpenAIEmbeddings({ openAIApiKey: process.env.OPENAI_API_KEY });
      
      let filteredDocs: Array<{pageContent: string, metadata: any}> = [];
      
      try {
        // Try to use the match_documents function for semantic search
        const queryEmbedding = await embeddings.embedQuery(message);
        
        const { data: documents, error } = await this.supabase.rpc('match_documents', {
          query_embedding: queryEmbedding,
          match_threshold: 0.7,
          match_count: 20
        });
        
        if (error) {
          throw new Error(`Vector function error: ${error.message}`);
        }
        
        // Filter documents by pdfId
        filteredDocs = documents
          .filter(doc => doc.metadata && pdfIds.some(pdfId => doc.metadata.pdfId === pdfId))
          .slice(0, 10)
          .map(doc => ({
            pageContent: `[Page ${doc.metadata.page || doc.metadata.loc?.pageNumber || 'Unknown'}] ${doc.content}`,
            metadata: {
              ...doc.metadata,
              page: doc.metadata.page || doc.metadata.loc?.pageNumber || 'Unknown',
              source: doc.metadata.source || 'Educational Material'
            }
          }));
          
        console.log(`📚 Vector search: ${documents.length} total chunks, ${filteredDocs.length} relevant for PDFs: ${pdfIds.join(', ')}`);
        
      } catch (vectorError) {
        const errorMessage = vectorError instanceof Error ? vectorError.message : String(vectorError);
        console.log(`⚠️ Vector search failed: ${errorMessage}, falling back to direct table query`);
        
        // Fallback: Query documents table directly and filter
        try {
          const { data: allDocs, error: tableError } = await this.supabase
            .from('documents')
            .select('id, content, metadata')
            .limit(50);
            
          if (tableError) {
            throw new Error(`Direct table query failed: ${tableError.message}`);
          }
          
          // Filter by pdfId and take a reasonable sample
          filteredDocs = allDocs
            .filter(doc => doc.metadata && pdfIds.some(pdfId => doc.metadata.pdfId === pdfId))
            .slice(0, 10)
            .map(doc => ({
              pageContent: `[Page ${doc.metadata.page || doc.metadata.loc?.pageNumber || 'Unknown'}] ${doc.content}`,
              metadata: {
                ...doc.metadata,
                page: doc.metadata.page || doc.metadata.loc?.pageNumber || 'Unknown',
                source: doc.metadata.source || 'Educational Material'
              }
            }));
            
          console.log(`📚 Direct query: Found ${filteredDocs.length} relevant documents for PDFs: ${pdfIds.join(', ')}`);
          
        } catch (tableError) {
          console.error('❌ Both vector search and direct table query failed:', tableError);
          const errorMessage = tableError instanceof Error ? tableError.message : String(tableError);
          throw new Error(`Database access failed: ${errorMessage}`);
        }
      }
      
      // Create prompt for response generation
      const prompt = PromptTemplate.fromTemplate(
        `You are an educational tutor. Answer the question based on the provided context from educational materials.
        
        Instructions:
        - Provide clear, accurate explanations based on the context
        - ALWAYS cite the page number when referencing information: "According to page X: [information]"
        - If you quote directly, use quotation marks and cite the page
        - If context is insufficient, say so clearly
        - Keep answers focused and educational
        - Adapt your teaching style to the subject matter in the content
        - The context includes page numbers in the metadata - use them to cite sources
        
        Context with page information:
        {context}
        
        Question: {question}
        
        Answer (remember to cite page numbers):`
      );
      
      const ragChain = await createStuffDocumentsChain({ llm: this.llm, prompt });
      
      if (filteredDocs.length === 0) {
        const fallbackResponse = `I couldn't find specific information about "${message}" in the provided educational materials. Please try rephrasing your question or check if the relevant content has been uploaded.`;
        
        // Still save the conversation
        let chat;
        if (chatId) {
          chat = await this.prisma.chat.findUnique({ where: { id: chatId, userId } });
        } else {
          chat = await this.prisma.chat.create({ data: { userId, title: message.slice(0, 50), messages: [] } });
        }
        
        const updatedMessages = [...chat.messages as any[], { role: 'user', content: message }, { role: 'assistant', content: fallbackResponse }];
        await this.prisma.chat.update({ where: { id: chat.id }, data: { messages: updatedMessages } });
        
        return { chatId: chat.id, response: fallbackResponse };
      }
      
      // Generate response using RAG
      const response = await ragChain.invoke({ context: filteredDocs, question: message });
      
      // Save or update chat
      let chat;
      if (chatId) {
        chat = await this.prisma.chat.findUnique({ where: { id: chatId, userId } });
        if (!chat) {
          throw new Error('Chat not found or access denied');
        }
      } else {
        chat = await this.prisma.chat.create({ 
          data: { 
            userId, 
            title: message.slice(0, 50), 
            messages: [] 
          } 
        });
      }
      
      const updatedMessages = [
        ...chat.messages as any[], 
        { role: 'user', content: message, timestamp: new Date().toISOString() }, 
        { role: 'assistant', content: response, timestamp: new Date().toISOString() }
      ];
      
      await this.prisma.chat.update({ 
        where: { id: chat.id }, 
        data: { messages: updatedMessages } 
      });
      
      return { chatId: chat.id, response, sourceCount: filteredDocs.length };
      
    } catch (error) {
      console.error('❌ Chat query error:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Chat query failed: ${errorMessage}`);
    }
  }

  async history(userId: string) {
    try {
      return await this.prisma.chat.findMany({ 
        where: { userId }, 
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          createdAt: true,
          messages: true
        }
      });
    } catch (error) {
      console.error('❌ Chat history error:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to retrieve chat history: ${errorMessage}`);
    }
  }

  async getChat(chatId: string, userId: string) {
    try {
      const chat = await this.prisma.chat.findUnique({
        where: { id: chatId, userId }
      });
      
      if (!chat) {
        throw new Error('Chat not found or access denied');
      }
      
      return chat;
    } catch (error) {
      console.error('❌ Get chat error:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to retrieve chat: ${errorMessage}`);
    }
  }

  async deleteChat(chatId: string, userId: string) {
    try {
      const chat = await this.prisma.chat.findUnique({
        where: { id: chatId, userId }
      });
      
      if (!chat) {
        throw new Error('Chat not found or access denied');
      }
      
      await this.prisma.chat.delete({
        where: { id: chatId }
      });
      
      return { message: 'Chat deleted successfully' };
    } catch (error) {
      console.error('❌ Delete chat error:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to delete chat: ${errorMessage}`);
    }
  }
}