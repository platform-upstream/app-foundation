// Copy to the clipboard with a toast that says what was copied.
import { toast } from '@ds/toast';

export async function copyText(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(`${what} copied`);
  } catch {
    toast(`Could not copy ${what.toLowerCase()}`, { tone: 'error' });
  }
}
