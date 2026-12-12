// Gibt APP_PASSWORD_HASH für .env aus; Passwort verdeckt abfragen oder per --stdin lesen.
import { stdin, stdout } from 'node:process';
import { text } from 'node:stream/consumers';
import { hashPassword } from '../lib/auth/password.ts';

function promptHidden(question: string): Promise<string> {
  stdout.write(question);
  stdin.setRawMode(true);
  stdin.setEncoding('utf8');
  let password = '';
  return new Promise((resolve) => {
    stdin.on('data', (chunk: string) => {
      for (const char of chunk) {
        if (char === '\u0003') process.exit(130);
        if (char === '\r' || char === '\n') {
          stdin.setRawMode(false);
          stdin.pause();
          stdout.write('\n');
          resolve(password);
          return;
        }
        password = char === '\u007f' ? password.slice(0, -1) : password + char;
      }
    });
  });
}

const password = process.argv.includes('--stdin')
  ? (await text(stdin)).replace(/\r?\n$/, '')
  : await promptHidden('Passwort: ');
if (!password) {
  console.error('Leeres Passwort.');
  process.exit(1);
}
console.log(`APP_PASSWORD_HASH=${hashPassword(password).replaceAll('$', '$$$$')}`);
console.error('Hinweis: $ ist als $$ maskiert, weil Compose .env-Werte interpoliert.');
