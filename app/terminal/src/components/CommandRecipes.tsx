import { useState } from "react";
import { Disclosure, DisclosureButton, DisclosurePanel } from "@headlessui/react";
import { RECIPES, CATEGORIES, type Recipe } from "../data/recipes";

function RecipeCard({ recipe }: { recipe: Recipe }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(recipe.command);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="rounded-lg border border-slate-700/50 bg-slate-800/40 hover:bg-slate-800/70 p-3 transition-colors">
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="min-w-0">
          <h4 className="text-sm font-medium text-slate-200">{recipe.name}</h4>
          <p className="text-xs text-slate-400">{recipe.description}</p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 rounded-md bg-slate-950/60 border border-slate-700/30 px-2.5 py-1.5">
        <code className="text-xs font-mono text-slate-300 truncate flex-1 min-w-0">
          {recipe.command}
        </code>
        <button
          onClick={handleCopy}
          className="shrink-0 p-0.5 rounded transition-colors"
          aria-label={`Copy command: ${recipe.command}`}
        >
          {copied ? (
            <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          ) : (
            <svg className="w-3.5 h-3.5 text-slate-500 hover:text-blue-400 transition-colors" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9.75a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}

export function CommandRecipes() {
  const [activeCategory, setActiveCategory] = useState("All");

  const filtered =
    activeCategory === "All"
      ? RECIPES
      : RECIPES.filter((r) => r.category === activeCategory);

  return (
    <Disclosure as="div" defaultOpen={false}>
      {({ open }) => (
        <div className="rounded-lg border border-slate-700/80 bg-slate-800/60">
          <DisclosureButton className="flex w-full items-center gap-2 px-4 py-2.5 text-left hover:bg-slate-800 rounded-lg transition-colors">
            <svg
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${open ? "rotate-90" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
            <span className="text-sm font-medium text-slate-200">Quick Commands</span>
            <span className="text-xs text-slate-500 ml-1">({RECIPES.length})</span>
          </DisclosureButton>

          <div
            className="overflow-hidden transition-all duration-200 ease-out"
            style={{
              maxHeight: open ? "1000px" : "0px",
              opacity: open ? 1 : 0,
            }}
          >
            <DisclosurePanel static>
              <div className="flex gap-1.5 px-4 py-2 overflow-x-auto">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-full border whitespace-nowrap transition-colors ${
                      activeCategory === cat
                        ? "bg-blue-600/20 text-blue-400 border-blue-500/40"
                        : "bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 px-4 py-3">
                {filtered.map((recipe) => (
                  <RecipeCard key={recipe.id} recipe={recipe} />
                ))}
              </div>
            </DisclosurePanel>
          </div>
        </div>
      )}
    </Disclosure>
  );
}
