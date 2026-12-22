import { useRef, useState, type KeyboardEvent } from 'react';
import { DIVISION_MAP } from '../data/constants';
import type { CharacterDoc } from '../types/domain';
import {
  detectActiveMention,
  insertMentionAtCursor,
  type ActiveMentionQuery,
} from '../utils/mentions';
import { ImageWithFallback } from './ImageWithFallback';

interface SharedMentionProps {
  value: string;
  onChange: (nextValue: string) => void;
  allCharacters: CharacterDoc[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  maxLength?: number;
  /** Position autocomplete menu above or below the field */
  menuPosition?: 'top' | 'bottom';
  /** Optional callback fired when user hits Enter in single-line mode without selecting a mention */
  onSubmitKey?: () => void;
}

interface MentionInputProps extends SharedMentionProps {
  multiline?: false;
}

interface MentionTextareaProps extends SharedMentionProps {
  multiline: true;
  rows?: number;
}

export function MentionField(props: MentionInputProps | MentionTextareaProps) {
  const {
    value,
    onChange,
    allCharacters,
    placeholder,
    className = '',
    disabled = false,
    required = false,
    maxLength,
    menuPosition = 'bottom',
    onSubmitKey,
  } = props;

  const inputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [activeMention, setActiveMention] = useState<ActiveMentionQuery | null>(null);
  const [highlightIdx, setHighlightIdx] = useState(0);

  const suggestions = activeMention
    ? allCharacters
        .filter((c) => c.name.toLowerCase().includes(activeMention.query.trim().toLowerCase()))
        .slice(0, 7)
    : [];

  const updateMentionState = (nextVal: string, cursor: number | null) => {
    const pos = cursor ?? nextVal.length;
    const found = detectActiveMention(nextVal, pos);
    setActiveMention(found);
    setHighlightIdx(0);
  };

  const applySelection = (char: CharacterDoc) => {
    if (!activeMention) return;
    const { nextValue, nextCursor } = insertMentionAtCursor(value, activeMention, char.name);
    onChange(nextValue);
    setActiveMention(null);
    setHighlightIdx(0);

    requestAnimationFrame(() => {
      const el = props.multiline ? textareaRef.current : inputRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (activeMention && suggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightIdx((i) => (i + 1) % suggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        applySelection(suggestions[highlightIdx] || suggestions[0]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setActiveMention(null);
        return;
      }
    } else if (!props.multiline && e.key === 'Enter' && onSubmitKey) {
      // Allow native form submit unless overridden
      return;
    }
  };

  return (
    <div className="relative flex-1 min-w-0">
      {props.multiline ? (
        <textarea
          ref={textareaRef}
          rows={props.rows ?? 4}
          value={value}
          disabled={disabled}
          required={required}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(e) => {
            onChange(e.target.value);
            updateMentionState(e.target.value, e.target.selectionStart);
          }}
          onClick={(e) => updateMentionState(value, e.currentTarget.selectionStart)}
          onKeyUp={(e) => {
            if (!['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(e.key)) {
              updateMentionState(value, e.currentTarget.selectionStart);
            }
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            window.setTimeout(() => setActiveMention(null), 160);
          }}
          className={className}
        />
      ) : (
        <input
          ref={inputRef}
          type="text"
          value={value}
          disabled={disabled}
          required={required}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(e) => {
            onChange(e.target.value);
            updateMentionState(e.target.value, e.target.selectionStart);
          }}
          onClick={(e) => updateMentionState(value, e.currentTarget.selectionStart)}
          onKeyUp={(e) => {
            if (!['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(e.key)) {
              updateMentionState(value, e.currentTarget.selectionStart);
            }
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            window.setTimeout(() => setActiveMention(null), 160);
          }}
          className={className}
        />
      )}

      {activeMention && suggestions.length > 0 ? (
        <div
          className={`absolute left-0 right-0 z-50 bg-white border border-[#DFE3D9] rounded-2xl shadow-xl overflow-hidden max-h-60 overflow-y-auto ${
            menuPosition === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
          role="listbox"
          aria-label="Mention a character"
        >
          <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#52615A] bg-[#F5F6F2] border-b border-[#ECEEE7]">
            Tag a character (@CharacterName)
          </div>
          {suggestions.map((char, idx) => {
            const divMeta = DIVISION_MAP[char.divisionId];
            const isHighlighted = idx === highlightIdx;
            return (
              <button
                key={char.id}
                type="button"
                role="option"
                aria-selected={isHighlighted}
                onMouseDown={(e) => {
                  // Prevent textarea/input blur before click fires on desktop & iPad
                  e.preventDefault();
                  applySelection(char);
                }}
                className={`w-full px-3 py-2 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                  isHighlighted ? 'bg-[#FFFBEB]' : 'hover:bg-[#F5F6F2]'
                }`}
              >
                <ImageWithFallback
                  src={char.avatarUrl}
                  alt={char.name}
                  className="w-7 h-7 rounded-lg object-cover shrink-0"
                  fallbackTitle={char.name.slice(0, 1)}
                  fallbackColor={char.primaryRoleColor || '#173F33'}
                />
                <div className="min-w-0 flex-1">
                  <div
                    className="text-xs font-bold truncate"
                    style={{ color: char.primaryRoleColor || '#13201B' }}
                  >
                    @{char.name}
                  </div>
                  <div className="text-[10px] text-[#52615A] truncate">
                    Year {char.academicYear} · {divMeta ? divMeta.shortName : 'Isla Veridian'}
                    {char.equippedDinoMount ? ` · Riding ${char.equippedDinoMount}` : ''}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
