import { prisma } from '../db/client.js';
import { readUpload } from '../lib/documentStorage.js';

async function main() {
  const users = await prisma.user.findMany({ select: { email: true } });
  console.log('USERS:', users);
  const docs = await prisma.document.findMany();
  console.log('Total documents in DB:', docs.length);
  for (const d of docs) {
    console.log('-------------------------------------------');
    console.log(`Doc ID: ${d.id}`);
    console.log(`File Name: ${d.fileName}`);
    console.log(`Storage Path: ${d.storagePath}`);
    console.log(`Mime: ${d.mimeType}`);
    
    try {
      const bytes = await readUpload(d.storagePath, d.fileName);
      console.log(`readUpload SUCCESS! Returned ${bytes.length} bytes (starts with: ${bytes.subarray(0, 10).toString()})`);
    } catch (err: any) {
      console.error(`readUpload FAILED:`, err.message);
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());

