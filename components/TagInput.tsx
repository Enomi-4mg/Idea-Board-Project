"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";

type TagInputProps = {
  name?: string;
  defaultTags?: string[];
  candidates?: string[];
  placeholder?: string;
  label?: string;
};

function uniqueTags(tags: string[]) {
  const seen = new Set<string>();
  const unique: string[] = [];

  for (const tag of tags) {
    const trimmed = tag.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    unique.push(trimmed);
  }

  return unique;
}

export function TagInput({
  name = "tags",
  defaultTags = [],
  candidates = [],
  placeholder = "Add tags",
  label
}: TagInputProps) {
  const [tags, setTags] = useState(() => uniqueTags(defaultTags));
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const candidateTags = useMemo(() => uniqueTags(candidates), [candidates]);
  const selectedTags = useMemo(() => new Set(tags), [tags]);
  const normalizedQuery = query.trim().toLowerCase();
  const suggestions = candidateTags
    .filter((candidate) => !selectedTags.has(candidate))
    .filter((candidate) => candidate.toLowerCase().includes(normalizedQuery))
    .slice(0, 8);

  function addTag(value: string) {
    const nextTag = value.trim();
    if (!nextTag) return;

    setTags((current) => {
      if (current.includes(nextTag)) return current;
      return [...current, nextTag];
    });
    setQuery("");
    setIsOpen(false);
    setActiveIndex(0);
  }

  function removeTag(value: string) {
    setTags((current) => current.filter((tag) => tag !== value));
  }

  function addTypedTag() {
    addTag(query);
  }

  function addSuggestion(value: string) {
    addTag(value);
  }

  return (
    <div className="grid gap-1 text-sm font-medium text-slate-700">
      {label ? <p>{label}</p> : null}
      <div className="grid gap-2">
        <div className="flex min-h-11 flex-wrap items-center gap-2 rounded-md border border-slate-300 bg-white px-2 py-2 font-normal">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex max-w-full items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700"
            >
              <span className="truncate">{tag}</span>
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="rounded-full p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                aria-label={`Remove ${tag}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          <input type="hidden" name={name} value={tags.join(",")} />
          <input
            value={query}
            onChange={(event) => {
              const value = event.target.value;

              if (value.includes(",")) {
                const parts = value.split(",");
                parts.slice(0, -1).forEach(addTag);
                setQuery(parts.at(-1) || "");
                setIsOpen(true);
                return;
              }

              setQuery(value);
              setIsOpen(true);
              setActiveIndex(0);
            }}
            onFocus={() => setIsOpen(true)}
            onBlur={() => {
              window.setTimeout(() => setIsOpen(false), 120);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" && suggestions.length > 0) {
                event.preventDefault();
                setIsOpen(true);
                setActiveIndex((current) => (current + 1) % suggestions.length);
              }

              if (event.key === "ArrowUp" && suggestions.length > 0) {
                event.preventDefault();
                setIsOpen(true);
                setActiveIndex((current) => (current - 1 + suggestions.length) % suggestions.length);
              }

              if (event.key === "Enter") {
                event.preventDefault();
                if (isOpen && suggestions[activeIndex]) {
                  addSuggestion(suggestions[activeIndex]);
                } else {
                  addTypedTag();
                }
              }

              if (event.key === "," || (event.key === "Tab" && query.trim())) {
                event.preventDefault();
                addTypedTag();
              }

              if (event.key === "Backspace" && !query) {
                setTags((current) => current.slice(0, -1));
              }
            }}
            placeholder={tags.length ? "Add tag" : placeholder}
            className="min-w-32 flex-1 border-0 px-1 py-0 text-sm outline-none"
          />
        </div>

        {isOpen && query.trim() && suggestions.length > 0 ? (
          <div className="overflow-hidden rounded-md border border-slate-200 bg-white font-normal text-sm shadow-sm">
            {suggestions.map((candidate, index) => (
              <button
                key={candidate}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => addSuggestion(candidate)}
                className={`flex w-full px-3 py-2 text-left hover:bg-slate-50 ${
                  index === activeIndex ? "bg-slate-50" : ""
                }`}
              >
                {candidate}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
