"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X, Check } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
  keywords?: string;
}

interface SearchableSelectProps {
  id?: string;
  ariaLabel?: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  clearable?: boolean;
  className?: string;
}

export function SearchableSelect({
  id,
  ariaLabel,
  options,
  value,
  onChange,
  placeholder = "Pilih opsi...",
  searchPlaceholder = "Ketik untuk mencari...",
  emptyText = "Tidak ada data yang cocok.",
  disabled = false,
  clearable = false,
  className = "",
}: SearchableSelectProps) {
  const autoId = useId();
  const listboxId = `${id || autoId}-listbox`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selected = useMemo(
    () => options.find((o) => o.value === value) || null,
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => {
      const hay = `${o.label} ${o.sublabel || ""} ${o.badge || ""} ${o.keywords || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filtered.length === 0 ? 0 : (prev + 1) % filtered.length
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filtered.length === 0
          ? 0
          : (prev - 1 + filtered.length) % filtered.length
      );
    } else if (e.key === "Enter") {
      if (filtered[activeIndex]) {
        e.preventDefault();
        onChange(filtered[activeIndex].value);
        setOpen(false);
        triggerRef.current?.focus();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          onClick={() => !disabled && setOpen((prev) => !prev)}
          className={`ui-input w-full min-h-[44px] pl-3.5 py-2 text-left text-sm flex items-center justify-between gap-2 ${
            clearable && selected && !disabled ? "pr-16" : "pr-3.5"
          }`}
        >
          <span className="truncate flex-1">
            {selected ? (
              <span className="font-medium">
                {selected.label}
                {selected.sublabel ? (
                  <span className="ui-muted font-normal">
                    {" "}
                    ({selected.sublabel})
                  </span>
                ) : null}
              </span>
            ) : (
              <span className="ui-muted">{placeholder}</span>
            )}
          </span>
          <ChevronDown
            className={`w-4 h-4 ui-muted shrink-0 transition-transform ${
              open ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        {clearable && selected && !disabled && (
          <button
            type="button"
            aria-label="Hapus pilihan"
            onClick={() => onChange("")}
            className="absolute right-8 top-1/2 -translate-y-1/2 p-1.5 rounded-md ui-btn-ghost ui-muted"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <div className="ui-float absolute left-0 right-0 mt-1.5 z-50 overflow-hidden">
          <div className="p-2 border-b ui-divider" style={{ background: "var(--bg-soft)" }}>
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 ui-muted absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="text"
                aria-label={searchPlaceholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder={searchPlaceholder}
                className="ui-input w-full min-h-[38px] pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <ul
            id={listboxId}
            role="listbox"
            className="max-h-60 overflow-y-auto divide-y ui-divider py-1"
          >
            {filtered.length === 0 ? (
              <li className="px-3.5 py-4 text-xs text-center ui-muted">
                {emptyText}
              </li>
            ) : (
              filtered.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === activeIndex;
                return (
                  <li key={opt.value} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                        triggerRef.current?.focus();
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors ui-table-row"
                      style={
                        isSelected
                          ? {
                              background: "var(--accent-soft)",
                              color: "var(--accent-soft-fg)",
                              fontWeight: 600,
                            }
                          : isHighlighted
                            ? { background: "var(--row-hover)" }
                            : undefined
                      }
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate">{opt.label}</p>
                        {opt.sublabel && (
                          <p className="text-xs ui-muted truncate">
                            {opt.sublabel}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {opt.badge && (
                          <span className="ui-tag st-ANTRIAN font-tech !text-[11px] !py-0.5 !px-2">
                            {opt.badge}
                          </span>
                        )}
                        {isSelected && (
                          <Check
                            className="w-4 h-4"
                            style={{ color: "var(--accent)" }}
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
