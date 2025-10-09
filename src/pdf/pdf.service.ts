import { Injectable, NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';
import { OpenAIEmbeddings } from '@langchain/openai';
import { SupabaseVectorStore } from '@langchain/community/vectorstores/supabase';
import { createClient } from '@supabase/supabase-js';
import { PrismaService } from '../prisma/prisma.service';
import { CustomPDFLoader } from './custom-pdf-loader';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

@Injectable()
export class PdfService {
  private supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);
  private seededPdfs = [
    { name: 'Units and Measurement', url: 'https://ncert.nic.in/textbook/pdf/keph101.pdf' },
    { name: 'Motion in a Straight Line', url: 'https://ncert.nic.in/textbook/pdf/keph102.pdf' },
    { name: 'Laws of Motion', url: 'https://ncert.nic.in/textbook/pdf/keph104.pdf' },
    { name: 'Work, Energy and Power', url: 'https://ncert.nic.in/textbook/pdf/keph105.pdf' },
    { name: 'Systems of Particles and Rotational Motion', url: 'https://ncert.nic.in/textbook/pdf/keph106.pdf' },
  ];

  // Fallback content for when PDF download fails
  private fallbackContent = {
    'Units and Measurement': `
      Chapter 1: Units and Measurement
      
      1.1 Introduction
      Physics is a quantitative science, based on measurement of physical quantities. Measurements are the foundation of experimental science.
      
      1.2 The International System of Units
      The International System of Units (SI) is a metric system of units. The seven base quantities are length, mass, time, electric current, thermodynamic temperature, amount of substance, and luminous intensity.
      
      Base Units:
      - Length: meter (m)
      - Mass: kilogram (kg) 
      - Time: second (s)
      - Electric current: ampere (A)
      - Temperature: kelvin (K)
      - Amount of substance: mole (mol)
      - Luminous intensity: candela (cd)
      
      1.3 Measurement of Length
      Length measurement ranges from very small (atomic scale) to very large (astronomical scale). Various instruments are used like rulers, calipers, screw gauge.
      
      1.4 Measurement of Mass
      Mass is measured using various balances. The kilogram is the base unit of mass.
      
      1.5 Measurement of Time
      Time is measured using atomic clocks for precision. The second is defined based on atomic transitions.
      
      1.6 Accuracy and Precision
      Accuracy refers to closeness to true value. Precision refers to reproducibility of measurements.
      
      1.7 Significant Figures
      Rules for significant figures in calculations and measurements.
      
      1.8 Dimensions of Physical Quantities
      Dimensional analysis helps check equations and derive relationships.
    `,
    'Motion in a Straight Line': `
      Chapter 2: Motion in a Straight Line
      
      2.1 Introduction
      Motion is change in position with time. Kinematics describes motion without considering forces.
      
      2.2 Position, Path Length and Displacement
      Position is location of object. Displacement is change in position. Path length is actual distance traveled.
      
      2.3 Average Velocity and Average Speed
      Average velocity = displacement / time
      Average speed = path length / time
      
      2.4 Instantaneous Velocity and Speed
      Instantaneous velocity is velocity at a specific instant.
      
      2.5 Acceleration
      Acceleration is rate of change of velocity.
      a = (v - u) / t
      
      2.6 Kinematic Equations for Uniformly Accelerated Motion
      v = u + at
      s = ut + (1/2)at²
      v² = u² + 2as
      
      2.7 Relative Velocity
      Velocity of one object as observed from another moving object.
    `,
    'Laws of Motion': `
      Chapter 4: Laws of Motion
      
      4.1 Introduction
      Newton's laws form the foundation of classical mechanics.
      
      4.2 Aristotle's Fallacy
      Aristotle incorrectly believed force was needed for motion.
      
      4.3 The Law of Inertia
      Newton's First Law: Object at rest stays at rest, object in motion stays in motion unless acted upon by external force.
      
      4.4 Newton's First Law of Motion
      Also called law of inertia. Defines inertial frames of reference.
      
      4.5 Newton's Second Law of Motion
      F = ma
      Force equals mass times acceleration.
      
      4.6 Newton's Third Law of Motion
      For every action, there is equal and opposite reaction.
      
      4.7 Conservation of Momentum
      Total momentum of isolated system remains constant.
      
      4.8 Equilibrium of a Particle
      When net force on particle is zero.
      
      4.9 Common Forces in Mechanics
      Weight, normal force, tension, friction, spring force.
      
      4.10 Circular Motion
      Motion in circular path requires centripetal force.
    `,
    'Work, Energy and Power': `
      Chapter 5: Work, Energy and Power
      
      5.1 Introduction
      Work, energy and power are fundamental concepts in physics.
      
      5.2 Notions of Work and Kinetic Energy
      Work is done when force causes displacement: W = F·s cos θ
      Kinetic energy is energy of motion: KE = (1/2)mv²
      
      5.3 Work
      Work is a scalar quantity measured in Joules.
      Positive work increases kinetic energy, negative work decreases it.
      
      5.4 Kinetic Energy
      KE depends on mass and velocity squared.
      Work-energy theorem: W_net = ΔKE
      
      5.5 Work done by a Variable Force
      For variable forces, work is calculated using integration.
      
      5.6 The Work-Energy Theorem for a Variable Force
      Net work equals change in kinetic energy.
      
      5.7 The Concept of Potential Energy
      Potential energy is stored energy due to position or configuration.
      Gravitational PE = mgh, Elastic PE = (1/2)kx²
      
      5.8 The Conservation of Mechanical Energy
      Total mechanical energy (KE + PE) remains constant for conservative forces.
      
      5.9 The Potential Energy of a Spring
      Elastic potential energy in springs follows Hooke's law.
      
      5.10 Various Forms of Energy
      Mechanical, thermal, chemical, nuclear, electromagnetic energy.
      
      5.11 Heat
      Heat is energy transfer due to temperature difference.
      
      5.12 Collisions
      Elastic and inelastic collisions conserve momentum.
      
      5.13 Power
      Power is rate of doing work: P = W/t = F·v
      Measured in Watts.
    `,
    'Systems of Particles and Rotational Motion': `
      Chapter 6: System of Particles and Rotational Motion
      
      6.1 Introduction
      Study of motion of systems of particles and rigid body rotation.
      
      6.2 Centre of Mass
      Average position of mass distribution in a system.
      For discrete particles: r_cm = Σ(m_i × r_i)/Σm_i
      
      6.3 Motion of Centre of Mass
      Centre of mass moves as if all mass concentrated there.
      External forces determine motion of centre of mass.
      
      6.4 Linear Momentum of a System of Particles
      Total momentum P = M × v_cm
      Conservation of momentum when no external forces.
      
      6.5 Vector Product of Two Vectors
      Cross product gives vector perpendicular to both vectors.
      
      6.6 Angular Velocity and its Relation with Linear Velocity
      ω = dθ/dt, v = ωr for circular motion
      
      6.7 Torque and Angular Momentum
      Torque τ = r × F, Angular momentum L = r × p
      
      6.8 Equilibrium of a Rigid Body
      For equilibrium: ΣF = 0 and Στ = 0
      
      6.9 Moment of Inertia
      Rotational inertia: I = Σm_i × r_i²
      Depends on mass distribution and axis of rotation.
      
      6.10 Theorems of Perpendicular and Parallel Axes
      Parallel axis theorem: I = I_cm + Md²
      Perpendicular axis theorem for planar objects.
      
      6.11 Kinematics of Rotational Motion about a Fixed Axis
      ω = ω₀ + αt, θ = ω₀t + (1/2)αt², ω² = ω₀² + 2αθ
      
      6.12 Dynamics of Rotational Motion about a Fixed Axis
      τ = Iα, analogous to F = ma
      
      6.13 Angular Momentum in Case of Rotation about a Fixed Axis
      L = Iω, conservation when net torque is zero.
      
      6.14 Rolling Motion
      Combination of translation and rotation.
      For rolling without slipping: v = ωr
    `
  };

  constructor(private prisma: PrismaService) {}

  private async loadPdfFromUrl(url: string, tempPrefix: string = 'pdf'): Promise<any[]> {
    if (url.startsWith('http')) {
      // Handle remote URLs by downloading first
      const maxRetries = 3;
      let lastError;
      
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          console.log(`📥 Downloading PDF from: ${url} (Attempt ${attempt}/${maxRetries})`);
          
          const response = await axios.get(url, { 
            responseType: 'arraybuffer',
            timeout: 120000, // 2 minute timeout for large PDFs
            maxContentLength: 50 * 1024 * 1024, // 50MB max
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'application/pdf,application/octet-stream,*/*',
              'Accept-Language': 'en-US,en;q=0.9',
              'Accept-Encoding': 'gzip, deflate, br',
              'Connection': 'keep-alive',
              'Upgrade-Insecure-Requests': '1'
            },
            validateStatus: (status) => status < 400
          });
          
          if (!response.data || response.data.byteLength === 0) {
            throw new InternalServerErrorException('Downloaded file is empty');
          }
          
          console.log(`✅ Successfully downloaded ${(response.data.byteLength / 1024 / 1024).toFixed(2)}MB`);
          
          // Create temporary file
          const tempDir = os.tmpdir();
          const tempFilePath = path.join(tempDir, `${tempPrefix}_${Date.now()}_${attempt}.pdf`);
          fs.writeFileSync(tempFilePath, response.data);
          
          // Verify file was written correctly
          const stats = fs.statSync(tempFilePath);
          if (stats.size === 0) {
            fs.unlinkSync(tempFilePath);
            throw new InternalServerErrorException('Failed to write PDF to temporary file');
          }
          
          // Load PDF from temporary file
          const loader = new CustomPDFLoader(tempFilePath);
          const docs = await loader.load();
          
          // Clean up temporary file
          fs.unlinkSync(tempFilePath);
          
          return docs;
          
        } catch (error) {
          lastError = error;
          const errorMessage = error instanceof Error ? error.message : String(error);
          console.error(`❌ Attempt ${attempt} failed: ${errorMessage}`);
          
          if (attempt < maxRetries) {
            const delay = attempt * 2000; // Progressive delay: 2s, 4s, 6s
            console.log(`⏳ Waiting ${delay/1000}s before retry...`);
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        }
      }
      
      throw new InternalServerErrorException(`Failed to load PDF from URL after ${maxRetries} attempts: ${url} - ${lastError?.message}`);
    } else {
      // Handle local files
      const loader = new CustomPDFLoader(url);
      return await loader.load();
    }
  }

  async seedPdfs() {
    for (const pdf of this.seededPdfs) {
      const exists = await this.prisma.pdf.findFirst({ where: { url: pdf.url } });
      if (!exists) {
        const newPdf = await this.prisma.pdf.create({ data: { ...pdf, isSeeded: true } });
        // Auto-ingest seeded PDFs for immediate use
        try {
          await this.ingest(newPdf.id);
          console.log(`✅ Seeded and ingested: ${pdf.name}`);
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          console.error(`❌ Failed to ingest ${pdf.name}:`, errorMessage);
        }
      }
    }
  }

async upload(file: Express.Multer.File, userId: string) {
  console.log(`📤 Starting upload for file: ${file?.originalname || 'unknown'}`);

  // Check remaining PDF uploads
  const user = await this.prisma.user.findUnique({
    where: { id: userId }
  });

  if (!user) {
    throw new Error('User not found');
  }

  if (user.remainingPdfs <= 0) {
    throw new Error('You have reached the maximum number of PDF uploads. Please try again later.');
  }

  // Validate file exists and has required properties
  if (!file) {
    throw new BadRequestException('No file provided');
  }
  
  if (!file.buffer) {
    throw new BadRequestException('File buffer is missing - ensure file was uploaded correctly');
  }

  // Decrement remaining PDF uploads
  await this.prisma.user.update({
    where: { id: userId },
    data: { remainingPdfs: user.remainingPdfs - 1 }
  });
  
  if (!file.originalname) {
    throw new BadRequestException('File name is missing');
  }
  
  console.log(`📦 File size: ${file.buffer.length} bytes`);
  console.log(`📋 MIME type: ${file.mimetype}`);
  
  // Sanitize filename - replace spaces and special characters
  const sanitizedFilename = file.originalname
    .replace(/\s+/g, '_')  // Replace spaces with underscores
    .replace(/[^a-zA-Z0-9._-]/g, ''); // Remove special characters
  
  const timestamp = Date.now();
  const filePath = `${userId}/${timestamp}_${sanitizedFilename}`;
  
  console.log(`📂 Upload path: ${filePath}`);
  
  try {
    // Verify buffer is not empty
    if (!file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('File buffer is empty');
    }
    
    // Upload to Supabase Storage with proper options
    const { data, error } = await this.supabase.storage
      .from('pdfs')
      .upload(filePath, file.buffer, {
        contentType: 'application/pdf',
        cacheControl: '3600',
        upsert: false,
      });
    
    if (error) {
      console.error(`❌ Supabase upload error:`, error);
      throw new BadRequestException(`Failed to upload file: ${error.message}`);
    }
    
    console.log(`✅ File uploaded successfully to: ${data.path}`);
    
    // Generate public URL using getPublicUrl
    const { data: { publicUrl } } = this.supabase.storage
      .from('pdfs')
      .getPublicUrl(data.path);
    
    console.log(`🔗 Generated public URL: ${publicUrl}`);
    
    // Verify the file was uploaded correctly by checking size
    const { data: fileInfo, error: listError } = await this.supabase.storage
      .from('pdfs')
      .list(userId, {
        search: sanitizedFilename,
      });
    
    if (listError) {
      console.warn(`⚠️ Could not verify upload:`, listError);
    } else {
      console.log(`✓ File verified in storage, size: ${fileInfo[0]?.metadata?.size || 'unknown'}`);
    }
    
    // Save to database
    const pdf = await this.prisma.pdf.create({
      data: {
        name: file.originalname,
        url: publicUrl,
        userId,
      },
    });
    console.log(`📝 Created PDF record in database with ID: ${pdf.id}`);
    
    // Add a small delay to ensure file is fully available
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Start ingestion
    console.log(`🔄 Starting ingestion process...`);
    await this.ingest(pdf.id);
    
    console.log(`✨ Upload and ingestion completed for: ${file.originalname}`);
    return pdf;
    
  } catch (error) {
    console.error(`❌ Upload failed:`, error);
    
    // Cleanup: try to delete from storage if something failed
    try {
      await this.supabase.storage.from('pdfs').remove([filePath]);
      console.log(`🧹 Cleaned up failed upload`);
    } catch (cleanupError) {
      console.error(`Failed to cleanup:`, cleanupError);
    }
    
    throw error;
  }
}

  async list(userId: string, specificId?: string) {
    await this.seedPdfs();
    if (specificId) {
      const pdf = await this.prisma.pdf.findUnique({ where: { id: specificId } });
      if (!pdf) throw new NotFoundException(`PDF with id ${specificId} not found`);
      return pdf;
    }
    return this.prisma.pdf.findMany({ where: { OR: [{ userId }, { isSeeded: true }] } });
  }

  async getPdfText(pdfId: string): Promise<string> {
    const pdf = await this.prisma.pdf.findUnique({ where: { id: pdfId } });
    if (!pdf) throw new NotFoundException(`PDF with id ${pdfId} not found`);
    
    const docs = await this.loadPdfFromUrl(pdf.url, `text_${pdfId}`);
    return docs.map(doc => doc.pageContent).join('\n');
  }

  async ingest(pdfId: string) {
    const pdf = await this.prisma.pdf.findUnique({ where: { id: pdfId } });
    if (!pdf) throw new NotFoundException(`PDF with id ${pdfId} not found`);
    if (pdf.ingested) {
      console.log(`📄 PDF "${pdf.name}" already ingested`);
      return;
    }
    
    console.log(`🔄 Starting ingestion for: ${pdf.name}`);
    
    let docs;
    try {
      docs = await this.loadPdfFromUrl(pdf.url, `ingest_${pdfId}`);
      console.log(`✅ Loaded ${docs.length} pages from ${pdf.name}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.warn(`⚠️ PDF download failed for ${pdf.name}: ${errorMessage}`);
      
      // Try fallback content
      const fallbackText = this.fallbackContent[pdf.name];
      if (fallbackText) {
        console.log(`📝 Using fallback content for: ${pdf.name}`);
        docs = [{
          pageContent: fallbackText,
          metadata: {
            loc: { pageNumber: 1 },
            source: pdf.name,
            fallback: true
          }
        }];
      } else {
        throw new InternalServerErrorException(`No fallback content available for ${pdf.name}`);
      }
    }
    
    const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 500, chunkOverlap: 50 });
    const chunks = await splitter.splitDocuments(docs);
    console.log(`📄 Split into ${chunks.length} chunks`);
    
    chunks.forEach((chunk, i) => {
      chunk.metadata = { ...chunk.metadata, pdfId, source: pdf.name, page: chunk.metadata.loc?.pageNumber || (i + 1) };
    });
    
    const embeddings = new OpenAIEmbeddings({ openAIApiKey: process.env.OPENAI_API_KEY });
    console.log(`🔮 Creating embeddings and storing in vector database...`);
    
    // Check if vector storage should be bypassed
    if (process.env.DISABLE_VECTOR_STORAGE === 'true') {
      console.log(`⚠️ Vector storage disabled - skipping embedding storage`);
    } else {
      try {
        await SupabaseVectorStore.fromDocuments(chunks, embeddings, {
          client: this.supabase,
          tableName: 'documents',
          queryName: 'match_documents',
        });
        console.log(`✅ Successfully stored embeddings in vector database`);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`❌ Vector storage failed: ${errorMessage}`);
        console.log(`⚠️ Continuing without vector storage - chat may use fallback content`);
      }
    }
    
    await this.prisma.pdf.update({ where: { id: pdfId }, data: { ingested: true } });
    console.log(`✅ Successfully ingested: ${pdf.name}`);
  }
}