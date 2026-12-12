import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(p, 'utf8');
const compose = (env: Record<string, string>) =>
  execFileSync('docker', ['compose', 'config', '--services'], {
    encoding: 'utf8',
    env: { ...process.env, COMPOSE_PROFILES: '', ...env },
  })
    .split('\n')
    .filter(Boolean);

describe('CI-Workflow', () => {
  const ci = read('.github/workflows/ci.yml');

  it('installiert ffmpeg und prüft Lint, Typecheck und Tests', () => {
    expect(ci).toContain('apt-get install -y ffmpeg');
    expect(ci).toContain('npm run lint');
    expect(ci).toContain('npm run typecheck');
    expect(ci).toContain('npm test');
  });

  it('löst den Deploy-Dispatch nur für Push auf main aus', () => {
    expect(ci).toMatch(/needs: test/);
    expect(ci).toContain("github.ref == 'refs/heads/main'");
    expect(ci).toContain('secrets.DEPLOY_DISPATCH_TOKEN');
    expect(ci).toContain('swdhomelab/deploy/dispatches');
  });
});

// Das Deploy-Repo liegt nur auf dem Entwicklungsrechner, nicht in CI.
const path = join(homedir(), 'dev/swdhomelab-deploy/deploy.sh');

describe.skipIf(!existsSync(path))('Deploy-Skript', () => {
  const sh = read(path);

  it('ist syntaktisch gültig', () => {
    execFileSync('bash', ['-n', path]);
  });

  it('hat Allowlist-Eintrag und Funktion für videoportal', () => {
    expect(sh).toContain('StefanW86/videoportal) deploy_videoportal ;;');
    const fn = sh.match(/deploy_videoportal\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
    expect(fn).toContain('cd /home/stefan/videoportal');
    expect(fn).toContain('docker compose build --pull app');
    expect(fn).toContain('docker compose up -d --remove-orphans');
  });
});

describe('Compose-Profil tunnel', () => {
  it('ignoriert die Tunnel-Token-Datei cloudflare', () => {
    expect(execFileSync('git', ['check-ignore', 'cloudflare'], { encoding: 'utf8' }).trim()).toBe('cloudflare');
  });

  it('startet cloudflared nicht ohne Profil', () => {
    expect(compose({})).not.toContain('cloudflared');
  });

  it('startet cloudflared mit COMPOSE_PROFILES=tunnel', () => {
    expect(compose({ COMPOSE_PROFILES: 'tunnel', TUNNEL_TOKEN: 'dummy' })).toContain('cloudflared');
  });

  it('.env.example nennt die Tunnel-Variablen', () => {
    const env = read('.env.example');
    expect(env).toContain('COMPOSE_PROFILES=');
    expect(env).toContain('TUNNEL_TOKEN=');
  });
});

describe('README', () => {
  const readme = read('README.md');

  it.each([
    '~/videoportal/kurse',
    '01 Kurs/01 Kapitel/01 Titel.mp4',
    'H.264',
    'HEVC',
    'AAC',
    'http://192.168.178.222:8098',
    'https://video.wendrich.online',
    'npm run password-hash',
    'Neu einlesen',
  ])('nennt %s', (text) => {
    expect(readme).toContain(text);
  });
});
