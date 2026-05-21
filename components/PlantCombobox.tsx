"use client";

import { useState, useRef, useEffect } from "react";
import { Plant, getAllPlants, saveCustomPlant } from "@/lib/plantsData";
import { Search, Plus, Check, ChevronDown } from "lucide-react";

interface Props {
  value: string;
  onPlantSelect: (plant: Plant | null, name: string) => void;
}

const CATEGORIES = ["Vegetable", "Herb", "Fruit", "Flower", "Other"] as const;

export function PlantCombobox({ value, onPlantSelect }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const [plants, setPlants] = useState<Plant[]>(() => getAllPlants());
  const [addingNew, setAddingNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<Plant["category"]>("Vegetable");
  const [newDays, setNewDays] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  const filtered = query.trim()
    ? plants.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
    : plants;

  function selectPlant(plant: Plant) {
    setQuery(plant.name);
    setOpen(false);
    setAddingNew(false);
    onPlantSelect(plant, plant.name);
  }

  function clearSelection() {
    setQuery("");
    setOpen(true);
    onPlantSelect(null, "");
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function handleInputChange(v: string) {
    setQuery(v);
    setOpen(true);
    if (!v) onPlantSelect(null, "");
    else onPlantSelect(null, v);
  }

  function handleAddNew() {
    if (!newName.trim() || !newDays) return;
    const plant = saveCustomPlant({
      name: newName.trim(),
      category: newCategory,
      daysToMature: Number(newDays),
    });
    setPlants(getAllPlants());
    setAddingNew(false);
    setNewName("");
    setNewDays("");
    selectPlant(plant);
  }

  const selectedPlant = plants.find((p) => p.name === query);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#2F3A28]/40 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          placeholder="Search or type a plant name…"
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => setOpen(true)}
          className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-[#E8E3D5] bg-white text-sm text-[#10210F] placeholder:text-[#2F3A28]/40 focus:outline-none focus:ring-2 focus:ring-[#5F8D34]/40 focus:border-[#5F8D34]"
        />
        <button
          type="button"
          onClick={() => (selectedPlant ? clearSelection() : setOpen((o) => !o))}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#2F3A28]/40"
        >
          <ChevronDown size={15} className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>

      {open && (
        <div className="mt-1 rounded-xl border border-[#E8E3D5] bg-white shadow-lg overflow-hidden">
          <div className="max-h-52 overflow-y-auto">
            {filtered.length === 0 && !addingNew && (
              <p className="px-4 py-3 text-sm text-[#2F3A28]/50 italic">No match — add it below</p>
            )}
            {filtered.map((plant) => (
              <button
                key={plant.id}
                type="button"
                onClick={() => selectPlant(plant)}
                className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-[#F7F5ED] transition-colors"
              >
                <span className="flex items-center gap-2">
                  {selectedPlant?.id === plant.id && <Check size={14} className="text-[#5F8D34] flex-shrink-0" />}
                  {selectedPlant?.id !== plant.id && <span className="w-[14px]" />}
                  <span className="text-sm text-[#10210F]">{plant.name}</span>
                  <span className="text-xs text-[#2F3A28]/50">{plant.category}</span>
                </span>
                <span className="text-xs text-[#5F8D34] font-medium">{plant.daysToMature}d</span>
              </button>
            ))}
          </div>

          {!addingNew && (
            <button
              type="button"
              onClick={() => { setAddingNew(true); setNewName(query); }}
              className="w-full flex items-center gap-2 px-4 py-3 text-sm text-[#5F8D34] font-medium border-t border-[#E8E3D5] hover:bg-[#F7F5ED] transition-colors"
            >
              <Plus size={15} /> Add new variety to database
            </button>
          )}

          {addingNew && (
            <div className="border-t border-[#E8E3D5] bg-[#FFFDF8] p-3 space-y-2">
              <p className="text-xs font-semibold text-[#2F3A28] mb-1">New variety</p>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Plant name"
                maxLength={80}
                aria-label="New plant name"
                className="w-full px-3 py-2 rounded-lg border border-[#E8E3D5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#5F8D34]/40"
              />
              <div className="flex gap-2">
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as Plant["category"])}
                  className="flex-1 px-3 py-2 rounded-lg border border-[#E8E3D5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#5F8D34]/40"
                >
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
                <input
                  type="number"
                  value={newDays}
                  onChange={(e) => setNewDays(e.target.value)}
                  placeholder="Days"
                  min="1"
                  max="365"
                  aria-label="Days to mature"
                  className="w-24 px-3 py-2 rounded-lg border border-[#E8E3D5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#5F8D34]/40"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleAddNew}
                  disabled={!newName.trim() || !newDays}
                  className="flex-1 py-2 rounded-lg bg-[#5F8D34] text-white text-sm font-medium disabled:opacity-40"
                >
                  Save variety
                </button>
                <button
                  type="button"
                  onClick={() => setAddingNew(false)}
                  className="px-4 py-2 rounded-lg bg-[#E8E3D5] text-[#2F3A28] text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
