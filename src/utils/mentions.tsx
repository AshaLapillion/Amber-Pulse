import type { ReactNode } from 'react';
import type { CharacterDoc } from '../types/domain';

export interface ActiveMentionQuery {
  startIndex: number;
  endIndex: number;
  query: string;
}

/**
 * Finds the active "@query" token immediately preceding the cursor.
 * Only activates when "@" is at the start of text or preceded by whitespace or "(".
 */
export function detectActiveMention(value: string, cursorPos: number): ActiveMentionQuery | null {
  const safeCursor = Math.max(0, Math.min(cursorPos, value.length));
  const before = value.slice(0, safeCursor);
  const atIdx = before.lastIndexOf('@');
  if (atIdx === -1) return null;

  // Ensure '@' starts a token (not inside an email address)
  if (atIdx > 0 && !/[\s(\[{*"]/.test(before[atIdx - 1])) {
    return null;
  }

  const fragment = before.slice(atIdx + 1);
  // Stop if user hit a newline or closed punctuation
  if (/[\n\r,!?;:)]/.test(fragment)) return null;
  // Allow up to 1 space inside character names (e.g. "@Asha Lap")
  const spaceMatches = fragment.match(/\s/g);
  if (spaceMatches && spaceMatches.length > 2) return null;
  if (fragment.length > 40) return null;

  return {
    startIndex: atIdx,
    endIndex: safeCursor,
    query: fragment,
  };
}

/**
 * Replaces the active "@query" span with "@SelectedName ".
 */
export function insertMentionAtCursor(
  value: string,
  active: ActiveMentionQuery,
  characterName: string,
): { nextValue: string; nextCursor: number } {
  const prefix = value.slice(0, active.startIndex);
  const suffix = value.slice(active.endIndex);
  const insertion = `@${characterName} `;
  const nextValue = `${prefix}${insertion}${suffix}`;
  return {
    nextValue,
    nextCursor: prefix.length + insertion.length,
  };
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Builds a list of unique characters sorted by longest name first so
 * "@Asha Lapillion" always matches before a shorter overlapping name.
 */
function sortCharactersByNameLength(characters: CharacterDoc[]): CharacterDoc[] {
  const seen = new Set<string>();
  return [...characters]
    .filter((c) => c.name && c.name.trim().length > 0)
    .sort((a, b) => b.name.trim().length - a.name.trim().length)
    .filter((c) => {
      const key = c.name.trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/**
 * Extracts all unique mentioned CharacterDocs matching valid @CharacterName tags in text.
 */
export function extractMentionedCharacters(
  text: string,
  allCharacters: CharacterDoc[],
  excludeCharId?: string,
): CharacterDoc[] {
  if (!text.includes('@') || allCharacters.length === 0) return [];
  const sorted = sortCharactersByNameLength(allCharacters);
  const found = new Map<string, CharacterDoc>();

  for (const ch of sorted) {
    if (excludeCharId && ch.id === excludeCharId) continue;
    const escaped = escapeRegExp(ch.name.trim());
    const re = new RegExp(`(^|[\\s(\\[{*"'])@${escaped}(?=$|[\\s.,!?;:)"'\\]}*])`, 'i');
    if (re.test(text)) {
      found.set(ch.id, ch);
    }
  }
  return Array.from(found.values());
}

/**
 * Highlights valid @CharacterName mentions inside plain text (no markdown).
 */
function renderMentionsInSegment(
  segment: string,
  sortedChars: CharacterDoc[],
  keyPrefix: string,
): ReactNode[] {
  if (!segment.includes('@') || sortedChars.length === 0) {
    return [segment];
  }

  const namesPattern = sortedChars.map((c) => escapeRegExp(c.name.trim())).join('|');
  const re = new RegExp(`(^|[\\s(\\[{*"'])(@(?:${namesPattern}))(?=$|[\\s.,!?;:)"'\\]}*])`, 'gi');

  const out: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  while ((match = re.exec(segment)) !== null) {
    const leading = match[1] || '';
    const mentionText = match[2];
    const matchStart = match.index;
    const mentionStart = matchStart + leading.length;

    if (mentionStart > lastIndex) {
      out.push(segment.slice(lastIndex, mentionStart));
    }
    out.push(
      <span
        key={`${keyPrefix}_m_${tokenIdx++}`}
        className="font-bold text-[#B45309] bg-[#FFFBEB] px-1 py-0.5 rounded-md border border-[#FDE68A]/70"
      >
        {mentionText}
      </span>,
    );
    lastIndex = mentionStart + mentionText.length;
  }

  if (lastIndex < segment.length) {
    out.push(segment.slice(lastIndex));
  }
  return out;
}

/**
 * Parses **bold** (dialogue) and *italics* (actions) along with @CharacterName mentions safely as JSX.
 */
function renderInlineFormatted(
  line: string,
  sortedChars: CharacterDoc[],
  keyPrefix: string,
): ReactNode[] {
  // Match **bold** first, then *italic*
  const tokenRegex = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(...renderMentionsInSegment(line.slice(lastIndex, match.index), sortedChars, `${keyPrefix}_t_${idx++}`));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      const inner = raw.slice(2, -2);
      parts.push(
        <strong key={`${keyPrefix}_b_${idx++}`} className="font-bold text-[#13201B]">
          {renderMentionsInSegment(inner, sortedChars, `${keyPrefix}_bi_${idx}`)}
        </strong>,
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      const inner = raw.slice(1, -1);
      parts.push(
        <em key={`${keyPrefix}_i_${idx++}`} className="italic text-[#34423C]">
          {renderMentionsInSegment(inner, sortedChars, `${keyPrefix}_ii_${idx}`)}
        </em>,
      );
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < line.length) {
    parts.push(...renderMentionsInSegment(line.slice(lastIndex), sortedChars, `${keyPrefix}_tail_${idx}`));
  }

  return parts;
}

/**
 * Safely renders multi-paragraph roleplay text supporting:
 * - line breaks / paragraphs
 * - *italics* (actions)
 * - **bold** (dialogue)
 * - @CharacterName highlighted mentions
 */
export function renderRichRoleplayText(
  text: string,
  allCharacters: CharacterDoc[],
  options?: { singleLine?: boolean },
): ReactNode {
  const sortedChars = sortCharactersByNameLength(allCharacters);
  if (options?.singleLine) {
    return renderInlineFormatted(text, sortedChars, 'sl');
  }

  const lines = text.split('\n');
  return (
    <div className="space-y-2.5 leading-relaxed">
      {lines.map((line, idx) => {
        if (!line.trim()) {
          return <div key={`p_${idx}`} className="h-1" />;
        }
        return (
          <p key={`p_${idx}`} className="whitespace-pre-wrap break-words">
            {renderInlineFormatted(line, sortedChars, `p_${idx}`)}
          </p>
        );
      })}
    </div>
  );
}
