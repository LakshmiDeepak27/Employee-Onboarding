import { PrismaClient } from '@prisma/client';
import fs from 'node:fs';
import path from 'node:path';

const prisma = new PrismaClient();

async function main() {
  const docs = await prisma.document.findMany();
  console.log('Total documents in DB:', docs.length);
  for (const d of docs) {
    console.log('-------------------------------------------');
    console.log(`Doc ID: ${d.id}`);
    console.log(`File Name: ${d.fileName}`);
    console.log(`Storage Path: ${d.storagePath}`);
    console.log(`Mime: ${d.mimeType}`);
    
    // Check possible locations on disk
    const loc1 = path.resolve('.data/documents', d.storagePath);
    const loc2 = path.resolve('apps/api/.data/documents', d.storagePath);
    console.log(`Exists in .data/documents? ${fs.existsSync(loc1)} (${loc1})`);
    console.log(`Exists in apps/api/.data/documents? ${fs.existsSync(loc2)} (${loc2})`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
