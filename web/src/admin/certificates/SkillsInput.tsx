import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, FormField } from '@/components';
import { controlClass } from '@/components/cx';
import {
  codePointLength,
  normalizeText,
  SKILL_MAX,
  SKILLS_MAX_ITEMS,
} from '@/lib/certificateContent';

/**
 * Chip input: Enter, comma or leaving the field adds the typed skill, and pasted text is split at
 * its commas; duplicates (case-insensitive) are ignored; at most 10 skills of 40 characters. Each
 * chip has a remove button.
 */
export function SkillsInput({
  label,
  value,
  onChange,
  error,
  disabled,
}: {
  label: string;
  value: readonly string[];
  onChange: (skills: string[]) => void;
  error?: string | undefined;
  disabled?: boolean;
}) {
  const { t } = useTranslation('admin');
  const [draft, setDraft] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  /**
   * Adds the comma-separated skills of `raw` and leaves `rest` in the field. At the first skill that
   * cannot be added it stops, and that skill and everything after it stay in the field.
   */
  function commit(raw: string, rest = '') {
    const parts = raw.split(',');
    const skills = [...value];
    let failure: string | null = null;
    let left = rest;
    for (const [index, part] of parts.entries()) {
      const skill = normalizeText(part);
      if (skill === '' || skills.some((s) => s.toLowerCase() === skill.toLowerCase())) continue;
      if (codePointLength(skill) > SKILL_MAX) {
        failure = t('certificates.issueForm.errors.skillTooLong', { max: SKILL_MAX });
      } else if (skills.length >= SKILLS_MAX_ITEMS) {
        failure = t('certificates.issueForm.errors.tooManySkills', { max: SKILLS_MAX_ITEMS });
      }
      if (failure !== null) {
        left = [...parts.slice(index), ...(rest === '' ? [] : [rest])].join(',').trimStart();
        break;
      }
      skills.push(skill);
    }
    if (skills.length > value.length) onChange(skills);
    setDraft(left);
    setProblem(failure);
  }

  function change(next: string) {
    // A comma that arrives without its own keydown: pasted text, or an on-screen keyboard. Editing
    // text that already holds commas (left after an error) must not add skills halfway.
    if (next.split(',').length > draft.split(',').length) {
      const lastComma = next.lastIndexOf(',');
      commit(next.slice(0, lastComma), next.slice(lastComma + 1).trimStart());
      return;
    }
    setDraft(next);
    setProblem(null);
  }

  const hint = t('certificates.issueForm.skillsHint', {
    count: value.length,
    max: SKILLS_MAX_ITEMS,
    limit: SKILL_MAX,
  });
  const counter =
    draft === ''
      ? ''
      : ` ${t('certificates.issueForm.counter', { current: codePointLength(normalizeText(draft)), max: SKILL_MAX })}`;

  return (
    <FormField label={label} hint={`${hint}${counter}`} error={problem ?? error}>
      {(control) => (
        <div className="flex flex-col gap-2">
          {value.length > 0 ? (
            <ul
              aria-label={t('certificates.issueForm.skillsList')}
              className="flex flex-wrap gap-2"
            >
              {value.map((skill) => (
                <li
                  key={skill}
                  className="inline-flex items-center gap-1 rounded-control border border-line bg-surface-muted pl-3"
                >
                  <span>{skill}</span>
                  <Button
                    variant="ghost"
                    className="px-2"
                    disabled={disabled}
                    aria-label={t('certificates.issueForm.skillRemove', { skill })}
                    onClick={() => onChange(value.filter((s) => s !== skill))}
                  >
                    <X aria-hidden="true" className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="flex gap-2">
            <input
              {...control}
              type="text"
              value={draft}
              disabled={disabled}
              autoComplete="off"
              className={controlClass}
              onChange={(event) => change(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ',') {
                  event.preventDefault();
                  commit(draft);
                }
              }}
              onBlur={() => {
                if (draft !== '') commit(draft);
              }}
            />
            <Button
              variant="secondary"
              icon={Plus}
              className="shrink-0 whitespace-nowrap"
              disabled={disabled || draft === ''}
              onClick={() => commit(draft)}
            >
              {t('certificates.issueForm.skillAdd')}
            </Button>
          </div>
        </div>
      )}
    </FormField>
  );
}
