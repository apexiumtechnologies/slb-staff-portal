import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import type { Section } from './sections';

export const AGREEMENTS_DIR = path.join(process.cwd(), 'private', 'agreements');

/** Only agreements whose blank PDF has been added to private/agreements are shown and required. */
export function availableAgreements(section: Section) {
  return (section.agreements ?? []).filter((a) => fs.existsSync(path.join(AGREEMENTS_DIR, a.file)));
}
