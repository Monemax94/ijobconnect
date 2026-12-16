import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, Search, X } from 'lucide-react';
import { SKILLS_TAXONOMY, getSkillLabel, type SkillDefinition } from '../data/nigeria';
import type { Language } from '../types/ijobconnect';
import { Button } from './ui/Primitives';

interface SkillSelectorFieldProps {
  idPrefix: string;
  label: string;
  lang: Language;
  selectedSkills: string[];
  onChange: (nextSkills: string[]) => void;
  maxSkills?: number;
  helperText?: string;
  required?: boolean;
}

export const SkillSelectorField: React.FC<SkillSelectorFieldProps> = ({
  idPrefix,
  label,
  lang,
  selectedSkills,
  onChange,
  maxSkills = 15,
  helperText,
  required = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const customInputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showOtherInput, setShowOtherInput] = useState(false);
  const [customSkillText, setCustomSkillText] = useState('');
  const [inlineError, setInlineError] = useState('');

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Focus search box when dropdown opens
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 20);
      return () => clearTimeout(timer);
    }
  }, [open]);

  // Focus custom input when Other mode is opened
  useEffect(() => {
    if (showOtherInput) {
      const timer = setTimeout(() => customInputRef.current?.focus(), 20);
      return () => clearTimeout(timer);
    }
  }, [showOtherInput]);

  const groupedSkills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const groups = new Map<string, SkillDefinition[]>();

    for (const skill of SKILLS_TAXONOMY) {
      if (q) {
        const haystack = [
          skill.id,
          skill.trade,
          skill.nameEn,
          skill.namePcm,
          ...skill.synonyms,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) continue;
      }
      const list = groups.get(skill.trade) || [];
      list.push(skill);
      groups.set(skill.trade, list);
    }

    return Array.from(groups.entries());
  }, [searchQuery]);

  const isSelected = (skillId: string): boolean => {
    const target = skillId.trim().toLowerCase();
    return selectedSkills.some((s) => s.trim().toLowerCase() === target);
  };

  const toggleTaxonomySkill = (skillId: string) => {
    setInlineError('');
    if (isSelected(skillId)) {
      const target = skillId.toLowerCase();
      onChange(selectedSkills.filter((s) => s.trim().toLowerCase() !== target));
      return;
    }
    if (selectedSkills.length >= maxSkills) {
      setInlineError(`You can select up to ${maxSkills} skills.`);
      return;
    }
    onChange([...selectedSkills, skillId]);
  };

  const removeSkill = (skillValue: string) => {
    setInlineError('');
    const target = skillValue.trim().toLowerCase();
    onChange(selectedSkills.filter((s) => s.trim().toLowerCase() !== target));
  };

  const addCustomSkillValue = (rawInput: string) => {
    const cleaned = rawInput.trim().replace(/\s+/g, ' ');
    setInlineError('');
    if (cleaned.length < 2) {
      setInlineError('Enter at least 2 characters for a custom skill.');
      return;
    }
    if (cleaned.length > 50) {
      setInlineError('Custom skill name should be 50 characters or fewer.');
      return;
    }

    // If it matches a built-in skill by ID, English name, or Pidgin name, use canonical ID
    const lower = cleaned.toLowerCase();
    const matchedBuiltIn = SKILLS_TAXONOMY.find(
      (s) =>
        s.id === lower ||
        s.nameEn.toLowerCase() === lower ||
        s.namePcm.toLowerCase() === lower,
    );
    const valueToAdd = matchedBuiltIn ? matchedBuiltIn.id : cleaned;

    if (isSelected(valueToAdd)) {
      setInlineError(`"${getSkillLabel(valueToAdd, lang)}" is already selected.`);
      return;
    }

    if (selectedSkills.length >= maxSkills) {
      setInlineError(`You can select up to ${maxSkills} skills.`);
      return;
    }

    onChange([...selectedSkills, valueToAdd]);
    setCustomSkillText('');
    setSearchQuery('');
  };

  const trimmedQuery = searchQuery.trim().replace(/\s+/g, ' ');
  const queryMatchesExisting =
    trimmedQuery.length >= 2 &&
    (SKILLS_TAXONOMY.some(
      (s) =>
        s.id === trimmedQuery.toLowerCase() ||
        s.nameEn.toLowerCase() === trimmedQuery.toLowerCase() ||
        s.namePcm.toLowerCase() === trimmedQuery.toLowerCase(),
    ) ||
      isSelected(trimmedQuery));

  const triggerSummary = useMemo(() => {
    if (selectedSkills.length === 0) {
      return lang === 'pcm'
        ? 'Pick skills from list or add your own...'
        : 'Select skills from list or choose Other...';
    }
    const labels = selectedSkills.slice(0, 2).map((s) => getSkillLabel(s, lang));
    if (selectedSkills.length <= 2) {
      return labels.join(', ');
    }
    return `${labels.join(', ')} +${selectedSkills.length - 2} more`;
  }, [selectedSkills, lang]);

  return (
    <div ref={containerRef} className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`${idPrefix}-trigger`} className="text-sm font-bold text-slate-800">
          {label}
          {required && (
            <span className="text-red-600 ml-1" aria-hidden="true">
              *
            </span>
          )}
        </label>
        <span className="text-xs font-medium text-slate-500 tabular-nums">
          {selectedSkills.length}/{maxSkills} selected
        </span>
      </div>

      <div className="relative">
        <button
          id={`${idPrefix}-trigger`}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="listbox"
          className={`w-full min-h-[44px] px-3.5 py-2.5 bg-white border rounded-xl text-sm sm:text-base flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
            open
              ? 'border-[#047857] ring-2 ring-[#047857]/20'
              : 'border-slate-300 hover:border-slate-400'
          }`}
        >
          <span
            className={`truncate ${
              selectedSkills.length === 0 ? 'text-slate-400' : 'text-slate-900 font-medium'
            }`}
          >
            {triggerSummary}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
              open ? 'rotate-180 text-[#047857]' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {open && (
          <div
            role="listbox"
            aria-multiselectable="true"
            aria-label={label}
            className="absolute left-0 right-0 z-30 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
          >
            <div className="p-2.5 border-b border-slate-200 bg-slate-50/80">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  id={`${idPrefix}-search`}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (trimmedQuery.length >= 2 && groupedSkills.length === 0) {
                        addCustomSkillValue(trimmedQuery);
                      }
                    }
                  }}
                  placeholder={
                    lang === 'pcm'
                      ? 'Search 60+ trade skills or type your own...'
                      : 'Search 60+ informal skills (e.g. tiling, nanny, solar)...'
                  }
                  className="w-full min-h-[40px] pl-9 pr-8 py-1.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#047857] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear skill search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              {groupedSkills.length === 0 ? (
                <div className="p-4 text-center space-y-2">
                  <p className="text-sm text-slate-600">
                    No listed skill matched &ldquo;{trimmedQuery}&rdquo;.
                  </p>
                  {trimmedQuery.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        addCustomSkillValue(trimmedQuery);
                        setOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-bold hover:bg-[#065F46] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add &ldquo;{trimmedQuery}&rdquo; as Other skill</span>
                    </button>
                  )}
                </div>
              ) : (
                groupedSkills.map(([trade, items]) => (
                  <div key={trade} className="py-1">
                    <div className="px-3 py-1.5 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 sticky top-0 z-10 border-b border-slate-100">
                      {trade}
                    </div>
                    <div className="py-0.5">
                      {items.map((skill) => {
                        const checked = isSelected(skill.id);
                        const skillLabel = lang === 'pcm' ? skill.namePcm : skill.nameEn;
                        return (
                          <button
                            key={skill.id}
                            type="button"
                            role="option"
                            aria-selected={checked}
                            onClick={() => toggleTaxonomySkill(skill.id)}
                            className={`w-full min-h-[42px] px-3 py-2 flex items-center justify-between gap-3 text-left text-sm cursor-pointer transition-colors ${
                              checked
                                ? 'bg-emerald-50/80 text-emerald-950 font-semibold'
                                : 'text-slate-800 hover:bg-slate-50'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                  checked
                                    ? 'bg-[#047857] border-[#047857] text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                                aria-hidden="true"
                              >
                                {checked && <Check className="w-3 h-3" />}
                              </span>
                              <span className="truncate">{skillLabel}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}

              {trimmedQuery.length >= 2 && groupedSkills.length > 0 && !queryMatchesExisting && (
                <div className="p-2 bg-slate-50/70">
                  <button
                    type="button"
                    onClick={() => addCustomSkillValue(trimmedQuery)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-dashed border-[#047857]/50 bg-white text-[#047857] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-50 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add &ldquo;{trimmedQuery}&rdquo; (not in list)</span>
                  </button>
                </div>
              )}
            </div>

            <div className="p-2 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setShowOtherInput(true);
                  if (trimmedQuery.length >= 2 && !queryMatchesExisting) {
                    setCustomSkillText(trimmedQuery);
                  }
                }}
                className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-50 hover:border-[#047857] hover:text-[#047857] cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'pcm'
                    ? 'Other (type skill wey no dey list)'
                    : 'Other (specify skill not listed)'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#047857] text-white text-xs sm:text-sm font-bold hover:bg-[#065F46] cursor-pointer whitespace-nowrap"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>

      {showOtherInput && (
        <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={`${idPrefix}-other`} className="text-xs font-bold text-emerald-950">
              {lang === 'pcm' ? 'Type other skill wey you sabi / need' : 'Enter another skill not in the list'}
            </label>
            <button
              type="button"
              onClick={() => {
                setShowOtherInput(false);
                setCustomSkillText('');
                setInlineError('');
              }}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              ref={customInputRef}
              id={`${idPrefix}-other`}
              type="text"
              value={customSkillText}
              onChange={(e) => setCustomSkillText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomSkillValue(customSkillText);
                }
              }}
              placeholder="e.g. Borehole drilling, Sofa shampooing, Fish smoking"
              maxLength={50}
              className="w-full min-h-[44px] px-3.5 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl text-sm sm:text-base placeholder:text-slate-400 focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/20 focus:outline-none transition-colors"
            />
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => addCustomSkillValue(customSkillText)}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add skill</span>
            </Button>
          </div>
        </div>
      )}

      {inlineError && (
        <p role="alert" className="text-xs font-bold text-red-700">
          {inlineError}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        {selectedSkills.map((skillVal) => {
          const isBuiltIn = SKILLS_TAXONOMY.some(
            (s) => s.id === skillVal.trim().toLowerCase(),
          );
          const displayLabel = getSkillLabel(skillVal, lang);
          return (
            <span
              key={skillVal}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs sm:text-sm font-semibold ${
                isBuiltIn
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-amber-50 border-amber-200 text-amber-950'
              }`}
            >
              <span>{displayLabel}</span>
              {!isBuiltIn && (
                <span className="text-[10px] font-bold uppercase tracking-wide text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">
                  Other
                </span>
              )}
              <button
                type="button"
                onClick={() => removeSkill(skillVal)}
                aria-label={`Remove ${displayLabel}`}
                className="ml-0.5 w-5 h-5 rounded flex items-center justify-center text-slate-500 hover:text-red-700 hover:bg-white/80 cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </span>
          );
        })}

        {!showOtherInput && (
          <button
            type="button"
            onClick={() => setShowOtherInput(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-[#047857] hover:text-[#047857] cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Other skill</span>
          </button>
        )}
      </div>

      {helperText && <p className="text-xs text-slate-500">{helperText}</p>}
    </div>
  );
};
