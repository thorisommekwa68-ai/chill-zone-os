import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const appDirectory = dirname(fileURLToPath(import.meta.url));
const outputDirectory = join(appDirectory, 'dist');

await mkdir(outputDirectory, { recursive: true });
await Promise.all([
  copyFile(join(appDirectory, 'landing-page.html'), join(outputDirectory, 'index.html')),
  copyFile(join(appDirectory, 'landing-page.css'), join(outputDirectory, 'landing-page.css')),
]);

console.log(`Landing page built to ${outputDirectory}`);
