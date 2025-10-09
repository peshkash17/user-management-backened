import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PdfService } from '../pdf/pdf.service';
import { ChatOpenAI } from '@langchain/openai';
import { PromptTemplate } from '@langchain/core/prompts';
import { RunnableSequence } from '@langchain/core/runnables';
import { StringOutputParser } from '@langchain/core/output_parsers';

@Injectable()
export class QuizService {
  private llm = new ChatOpenAI({ 
    openAIApiKey: process.env.OPENAI_API_KEY, 
    temperature: 0.7,
    modelName: 'gpt-3.5-turbo'
  });

  constructor(private prisma: PrismaService, private pdfService: PdfService) {}

  // Rough token estimation (1 token ≈ 4 characters for English text)
  private estimateTokens(text: string): number {
    return Math.ceil(text.length / 4);
  }

  // Truncate text to fit within token limits, keeping complete sentences
  private truncateToTokenLimit(text: string, maxTokens: number = 12000): string {
    const estimatedTokens = this.estimateTokens(text);
    
    if (estimatedTokens <= maxTokens) {
      return text;
    }
    
    // Calculate approximate character limit (leaving buffer for prompt)
    const maxChars = maxTokens * 4;
    
    if (text.length <= maxChars) {
      return text;
    }
    
    // Truncate to character limit and find last complete sentence
    let truncated = text.substring(0, maxChars);
    const lastSentenceEnd = Math.max(
      truncated.lastIndexOf('.'),
      truncated.lastIndexOf('!'),
      truncated.lastIndexOf('?')
    );
    
    if (lastSentenceEnd > maxChars * 0.8) { // If we can keep at least 80% of content
      truncated = truncated.substring(0, lastSentenceEnd + 1);
    }
    
    console.log(`📝 Text truncated from ${text.length} to ${truncated.length} characters (estimated ${this.estimateTokens(truncated)} tokens)`);
    return truncated;
  }

  async generate(
    count: number,
    types: { MCQ: boolean; SAQ: boolean; LAQ: boolean }, 
    pdfIds: string[], 
    userId: string
  ) {
    // Check remaining quiz generations
    const user = await this.prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new Error('User not found');
    }

    if (user.remainingQuizzes <= 0) {
      throw new Error('You have reached the maximum number of quiz generations. Please try again later.');
    }

    // Decrement remaining quiz generations
    await this.prisma.user.update({
      where: { id: userId },
      data: { remainingQuizzes: user.remainingQuizzes - 1 }
    });

    // Get text from all PDFs
    let text = '';
    for (const id of pdfIds) {
      await this.pdfService.ingest(id);
      text += await this.pdfService.getPdfText(id) + '\n';
    }
    
    console.log(`📄 Total text length: ${text.length} characters (estimated ${this.estimateTokens(text)} tokens)`);
    
    // Truncate text to fit within token limits
    const truncatedText = this.truncateToTokenLimit(text);
    
    const allQuestions: any[] = [];
    
    // Generate MCQs if selected
    if (types.MCQ) {
      console.log('🔄 Generating MCQs...');
      const mcqs = await this.generateMCQ(count, truncatedText);
      allQuestions.push(...mcqs);
    }
    
    // Generate SAQs if selected
    if (types.SAQ) {
      console.log('🔄 Generating SAQs...');
      const saqs = await this.generateSAQ(count, truncatedText);
      allQuestions.push(...saqs);
    }
    
    // Generate LAQs if selected
    if (types.LAQ) {
      console.log('🔄 Generating LAQs...');
      const laqs = await this.generateLAQ(count, truncatedText);
      allQuestions.push(...laqs);
    }
    
    // Create quiz attempt with all questions
    const attempt = await this.prisma.quizAttempt.create({
      data: { 
        userId, 
        pdfIds, 
        questions: allQuestions as any,
        answers: {},
        score: 0
      },
    });
    
    return { 
      attemptId: attempt.id, 
      questions: allQuestions,
      summary: {
        total: allQuestions.length,
        mcq: types.MCQ ? count : 0,
        saq: types.SAQ ? count : 0,
        laq: types.LAQ ? count : 0
      }
    };
  }

  private async generateMCQ(count: number, text: string) {
    const prompt = PromptTemplate.fromTemplate(
      `Generate {count} Multiple Choice Questions from the provided educational content.
       Analyze the content to identify the subject matter and create appropriate questions.
       
       Instructions:
       - Questions should test understanding of key concepts, facts, and relationships
       - Options should be plausible but only one correct
       - Cover different difficulty levels and topics from the content
       - Ensure questions are clear and unambiguous
       
       Return ONLY a valid JSON object with this exact structure:
       {{
         "questions": [
           {{
             "id": "unique_id",
             "type": "MCQ",
             "question": "question text here",
             "options": ["A. option1", "B. option2", "C. option3", "D. option4"],
             "correctAnswer": "A. correct option",
             "explanation": "explanation here",
             "topic": "topic name from the content"
           }}
         ]
       }}
       
       Educational Content: {text}`
    );
    
    const chain = RunnableSequence.from([
      prompt,
      this.llm,
      new StringOutputParser()
    ]);

    try {
      console.log(`🤖 Generating ${count} MCQs with ${this.estimateTokens(text)} estimated tokens`);
      const response = await chain.invoke({ count, text });
      const parsed = JSON.parse(response);
      
      // Add unique IDs and type to each question
      return parsed.questions.map((q: any, index: number) => ({
        ...q,
        id: `mcq_${Date.now()}_${index}`,
        type: 'MCQ'
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('❌ Error generating MCQs:', errorMessage);
      if (errorMessage.includes('context length exceeded')) {
        throw new Error('Content is too long for processing. Please try with fewer PDFs or shorter documents.');
      }
      throw error;
    }
  }

  private async generateSAQ(count: number, text: string) {
    const prompt = PromptTemplate.fromTemplate(
      `Generate {count} Short Answer Questions from the provided educational content.
       Analyze the content to identify the subject matter and create appropriate questions.
       
       Instructions:
       - Questions should require 2-3 sentence answers demonstrating understanding
       - Focus on explanations, definitions, processes, and key concepts
       - Cover important topics and learning objectives from the content
       - Answers should be concise but complete
       
       Return ONLY a valid JSON object with this exact structure:
       {{
         "questions": [
           {{
             "id": "unique_id",
             "type": "SAQ",
             "question": "question text here",
             "correctAnswer": "brief 2-3 sentence answer",
             "explanation": "detailed explanation with additional context",
             "topic": "topic name from the content"
           }}
         ]
       }}
       
       Educational Content: {text}`
    );
    
    const chain = RunnableSequence.from([
      prompt,
      this.llm,
      new StringOutputParser()
    ]);

    try {
      console.log(`🤖 Generating ${count} SAQs with ${this.estimateTokens(text)} estimated tokens`);
      const response = await chain.invoke({ count, text });
      const parsed = JSON.parse(response);
      
      return parsed.questions.map((q: any, index: number) => ({
        ...q,
        id: `saq_${Date.now()}_${index}`,
        type: 'SAQ'
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('❌ Error generating SAQs:', errorMessage);
      if (errorMessage.includes('context length exceeded')) {
        throw new Error('Content is too long for processing. Please try with fewer PDFs or shorter documents.');
      }
      throw error;
    }
  }

  private async generateLAQ(count: number, text: string) {
    const prompt = PromptTemplate.fromTemplate(
      `Generate {count} Long Answer Questions from the provided educational content.
       Analyze the content to identify the subject matter and create appropriate questions.
       
       Instructions:
       - Questions should require detailed, comprehensive answers (paragraph-length)
       - Focus on analysis, synthesis, evaluation, and deeper understanding
       - May include derivations, proofs, case studies, or complex explanations
       - Questions should test higher-order thinking skills
       - Cover major concepts and their applications
       
       Return ONLY a valid JSON object with this exact structure:
       {{
         "questions": [
           {{
             "id": "unique_id",
             "type": "LAQ",
             "question": "detailed analytical question requiring comprehensive explanation/analysis",
             "correctAnswer": "comprehensive detailed answer with explanations, examples, or step-by-step analysis",
             "explanation": "additional context, alternative approaches, and key learning points",
             "topic": "topic name from the content"
           }}
         ]
       }}
       
       Educational Content: {text}`
    );
    
    const chain = RunnableSequence.from([
      prompt,
      this.llm,
      new StringOutputParser()
    ]);

    try {
      console.log(`🤖 Generating ${count} LAQs with ${this.estimateTokens(text)} estimated tokens`);
      const response = await chain.invoke({ count, text });
      const parsed = JSON.parse(response);
      
      return parsed.questions.map((q: any, index: number) => ({
        ...q,
        id: `laq_${Date.now()}_${index}`,
        type: 'LAQ'
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('❌ Error generating LAQs:', errorMessage);
      if (errorMessage.includes('context length exceeded')) {
        throw new Error('Content is too long for processing. Please try with fewer PDFs or shorter documents.');
      }
      throw error;
    }
  }

  async submit(attemptId: string, answers: Record<string, string>, userId: string) {
    const attempt = await this.prisma.quizAttempt.findUnique({ 
      where: { id: attemptId, userId } 
    });
    
    if (!attempt) {
      throw new Error('Invalid attempt');
    }
    
    const questions = attempt.questions as any[];
    let correctCount = 0;
    const results: any[] = [];
    
    // Check each answer
    for (const question of questions) {
      const userAnswer = answers[question.id];
      let isCorrect = false;
      let explanation = '';
      
      if (question.type === 'MCQ') {
        // For MCQ, exact match required
        isCorrect = userAnswer === question.correctAnswer;
        explanation = isCorrect 
          ? `Correct! ${question.explanation}`
          : `Incorrect. The correct answer is ${question.correctAnswer}. ${question.explanation}`;
      } else {
        // For SAQ and LAQ, use LLM to evaluate the answer
        const evaluation = await this.evaluateAnswer(question, userAnswer);
        isCorrect = evaluation.isCorrect;
        explanation = evaluation.explanation;
      }
      
      if (isCorrect) correctCount++;
      
      // Update progress
      await this.updateProgress(userId, question.topic, isCorrect ? 10 : -5);
      
      results.push({
        questionId: question.id,
        type: question.type,
        question: question.question,
        userAnswer: userAnswer || 'Not answered',
        correctAnswer: question.correctAnswer,
        isCorrect,
        explanation,
        topic: question.topic
      });
    }
    
    // Calculate final score
    const finalScore = questions.length > 0 
      ? (correctCount / questions.length) * 100 
      : 0;
    
    // Update attempt in database
    await this.prisma.quizAttempt.update({ 
      where: { id: attemptId }, 
      data: { 
        answers: answers as any, 
        results: results as any,
        score: finalScore,
      } 
    });
    
    return { 
      score: finalScore,
      correctCount,
      totalQuestions: questions.length,
      results
    };
  }

  private async evaluateAnswer(question: any, userAnswer: string) {
    if (!userAnswer || userAnswer.trim() === '') {
      return {
        isCorrect: false,
        explanation: `No answer provided. The correct answer is: ${question.correctAnswer}. ${question.explanation}`
      };
    }
    
    const prompt = PromptTemplate.fromTemplate(
      `You are evaluating a student's answer to a  question.
       
       Question: {question}
       Correct Answer: {correctAnswer}
       Student's Answer: {userAnswer}
       
       Evaluate if the student's answer is correct. Consider:
       - For short answers: Check if key concepts and facts are present
       - For long answers: Check if the explanation covers main points, even if wording differs
       
       Return ONLY a valid JSON object:
       {{
         "isCorrect": true or false,
         "explanation": "detailed feedback explaining why the answer is correct/incorrect and what the student missed or got right"
       }}`
    );
    
    const chain = RunnableSequence.from([
      prompt,
      this.llm,
      new StringOutputParser()
    ]);
    
    const response = await chain.invoke({ 
      question: question.question,
      correctAnswer: question.correctAnswer,
      userAnswer 
    });
    
    try {
      const evaluation = JSON.parse(response);
      return evaluation;
    } catch (error) {
      // Fallback if JSON parsing fails
      return {
        isCorrect: false,
        explanation: `Unable to evaluate answer. Expected: ${question.correctAnswer}`
      };
    }
  }

  private async updateProgress(userId: string, topic: string, delta: number) {
    const existingProgress = await this.prisma.progress.findFirst({
      where: { userId, topic }
    });
    
    if (existingProgress) {
      await this.prisma.progress.update({
        where: { id: existingProgress.id },
        data: { 
          strength: Math.max(0, Math.min(100, existingProgress.strength + delta)),
          attempts: { increment: 1 }
        }
      });
    } else {
      await this.prisma.progress.create({
        data: {
          userId,
          topic,
          strength: Math.max(0, Math.min(100, Math.max(0, delta))),
          attempts: 1
        }
      });
    }
  }
}