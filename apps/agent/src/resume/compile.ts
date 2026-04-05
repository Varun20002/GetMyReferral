import { execSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { AGENT_PROFILE_DIR, TECTONIC_CACHE_DIR } from '@gmr/shared';

function getTectonicCacheDir(): string {
  return path.join(os.homedir(), AGENT_PROFILE_DIR, TECTONIC_CACHE_DIR);
}

function isTectonicAvailable(): boolean {
  try {
    execSync('tectonic --version', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function isPdflatexAvailable(): boolean {
  try {
    execSync('pdflatex --version', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function usesModerncv(latex: string): boolean {
  return /\\documentclass.*\{moderncv\}/.test(latex) || /\\usepackage.*\{fontawesome5?\}/.test(latex);
}

export async function compileLatex(latexSource: string): Promise<Buffer> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gmr-latex-'));
  const texFile = path.join(tmpDir, 'resume.tex');
  const pdfFile = path.join(tmpDir, 'resume.pdf');

  try {
    fs.writeFileSync(texFile, latexSource, 'utf-8');

    const useModerncv = usesModerncv(latexSource);

    if (!useModerncv && isTectonicAvailable()) {
      const cacheDir = getTectonicCacheDir();
      fs.mkdirSync(cacheDir, { recursive: true });

      try {
        execFileSync('tectonic', [
          '-X', 'compile',
          '--outdir', tmpDir,
          '--bundle', `file://${cacheDir}`,
          texFile,
        ], {
          timeout: 120_000,
          stdio: 'pipe',
        });
      } catch {
        // Retry without cache bundle (first-run downloads from CTAN)
        execFileSync('tectonic', [
          '-X', 'compile',
          '--outdir', tmpDir,
          texFile,
        ], {
          timeout: 180_000,
          stdio: 'pipe',
        });
      }
    } else if (isPdflatexAvailable()) {
      execFileSync('pdflatex', [
        '-interaction=nonstopmode',
        '-output-directory', tmpDir,
        texFile,
      ], {
        timeout: 60_000,
        stdio: 'pipe',
        cwd: tmpDir,
      });
      // Run twice for references
      execFileSync('pdflatex', [
        '-interaction=nonstopmode',
        '-output-directory', tmpDir,
        texFile,
      ], {
        timeout: 60_000,
        stdio: 'pipe',
        cwd: tmpDir,
      });
    } else {
      throw new Error(
        'No LaTeX compiler available. Install Tectonic (https://tectonic-typesetting.github.io) or pdflatex.'
      );
    }

    if (!fs.existsSync(pdfFile)) {
      throw new Error('PDF compilation failed - no output file produced');
    }

    return fs.readFileSync(pdfFile);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export async function prewarmTectonic(): Promise<void> {
  if (!isTectonicAvailable()) return;

  console.log('Pre-warming Tectonic LaTeX engine (first time only)...');
  const dummyLatex = `\\documentclass{article}
\\begin{document}
Hello World
\\end{document}`;

  try {
    await compileLatex(dummyLatex);
    console.log('Tectonic pre-warm complete.');
  } catch (error) {
    console.warn('Tectonic pre-warm failed:', error);
  }
}
