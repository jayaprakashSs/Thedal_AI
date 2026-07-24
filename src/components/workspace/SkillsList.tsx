'use client';

import React, { useState } from 'react';
import { Search, BookOpen, Compass, Code, Brain, Settings, Database } from 'lucide-react';

interface SkillItem {
  name: string;
  description: string;
  category: 'genomics' | 'literature' | 'chemistry' | 'developer';
  details: string;
}

const SKILLS_DATA: SkillItem[] = [
  // Genomics
  {
    name: 'AlphaFold Structure Fetcher',
    description: 'Retrieve and analyze AlphaFold predicted 3D structures for UniProt IDs.',
    category: 'genomics',
    details: 'Calculates structural confidence metrics (pLDDT), defines domain boundaries, and assesses disordered regions of proteins.',
  },
  {
    name: 'gnomAD Database Explorer',
    description: 'Query population frequencies, loss-of-function constraint metrics, and structural variants.',
    category: 'genomics',
    details: 'Useful for determining variant rarity and assessing gene-level constraint metrics (pLI, LOEUF).',
  },
  {
    name: 'dbSNP Variant Lookup',
    description: 'Resolve genetic variant coordinates, HGVS strings, and clinical significance.',
    category: 'genomics',
    details: 'Maps rsIDs to genomic coordinates on GRCh38, and retrieves clinical significance classifications.',
  },
  {
    name: 'Ensembl Sequence Translator',
    description: 'Retrieve gene structures, exons, genomic/protein sequences, and run VEP consequence analysis.',
    category: 'genomics',
    details: 'Performs variant effect predictions (VEP) and serves as a genomic sequence database translator.',
  },
  // Literature
  {
    name: 'PubMed Literature Search',
    description: 'Search biomedical literature, download abstracts, and link papers to bioactivity databases.',
    category: 'literature',
    details: 'Allows bulk paper search, citation retrieval, and cross-linking to PubChem and biological databases.',
  },
  {
    name: 'arXiv & bioRxiv Preprints',
    description: 'Browse, search, and download scientific preprints in physics, computer science, and life sciences.',
    category: 'literature',
    details: 'Downloads metadata and full-text PDFs/HTML of preprint publications for local evaluation.',
  },
  {
    name: 'OpenAlex Scholarly Graph',
    description: 'Explore the global research graph of publications, authors, institutions, and citation statistics.',
    category: 'literature',
    details: 'Provides citation metrics, publisher metadata, author indexes, and h-index/impact calculations.',
  },
  // Chemistry
  {
    name: 'ChEMBL Bioactivity Queries',
    description: 'Retrieve target affiliations, drug mechanisms, and bioactivity data (IC50, Ki).',
    category: 'chemistry',
    details: 'Allows searching bioactive molecules, chemical structures, and target assay measurements.',
  },
  {
    name: 'PubChem Compound Lookup',
    description: 'Query chemical compounds by name, CID, or SMILES representation.',
    category: 'chemistry',
    details: 'Performs chemical structure similarity search and retrieves molecular properties.',
  },
  // Developer
  {
    name: 'Workflow Skill Creator',
    description: 'Distill any multi-step terminal or chat workflow into a reusable agent skill.',
    category: 'developer',
    details: 'Packages current instructions and scripts into a skill folder for automated executions in future sessions.',
  },
  {
    name: 'Android CLI Controller',
    description: 'Manage Android SDKs, emulate devices, run builds, and diagnose workspace environments.',
    category: 'developer',
    details: 'Integrates with Android developer command-line workflows for testing and deployments.',
  },
  {
    name: 'UV Package Manager',
    description: 'Install and manage lightning-fast Python virtual environments and dependencies.',
    category: 'developer',
    details: 'Verifies python package setups and optimizes script compilation speeds in background environments.',
  },
];

export function SkillsList() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | SkillItem['category']>('all');
  const [expandedSkill, setExpandedSkill] = useState<string | null>(null);

  const filteredSkills = SKILLS_DATA.filter((skill) => {
    const matchesSearch =
      skill.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      skill.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      skill.details.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || skill.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getCategoryIcon = (category: SkillItem['category']) => {
    switch (category) {
      case 'genomics':
        return <Brain className="h-3.5 w-3.5" />;
      case 'literature':
        return <BookOpen className="h-3.5 w-3.5" />;
      case 'chemistry':
        return <Database className="h-3.5 w-3.5" />;
      case 'developer':
        return <Code className="h-3.5 w-3.5" />;
    }
  };

  return (
    <div className="flex h-full flex-col bg-background/30">
      {/* Search Header */}
      <div className="p-4 border-b border-border/75 bg-muted/20 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search Thedal AI skills..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-border bg-background/50 text-foreground placeholder:text-muted-foreground outline-none focus:border-foreground/30 transition-all"
          />
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {(['all', 'genomics', 'literature', 'chemistry', 'developer'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold capitalize border transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-foreground text-background border-foreground'
                  : 'bg-card/85 text-muted-foreground border-border hover:text-foreground hover:bg-muted'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* List container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filteredSkills.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-12 px-4 space-y-3">
            <Compass className="h-8 w-8 text-muted-foreground/30" />
            <h4 className="text-xs font-semibold text-foreground/80">No skills found</h4>
            <p className="text-[11px] text-muted-foreground max-w-xs leading-5">
              Try adjusting your search query or switching categories.
            </p>
          </div>
        ) : (
          filteredSkills.map((skill) => {
            const isExpanded = expandedSkill === skill.name;
            return (
              <div
                key={skill.name}
                onClick={() => setExpandedSkill(isExpanded ? null : skill.name)}
                className={`group rounded-2xl border p-3.5 transition-all cursor-pointer ${
                  isExpanded
                    ? 'border-foreground/20 bg-muted/40 shadow-sm'
                    : 'border-border bg-card/65 hover:border-foreground/10 hover:bg-muted/20'
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="space-y-1">
                    <h4 className="text-xs font-semibold text-foreground leading-snug">
                      {skill.name}
                    </h4>
                    <p className="text-[11px] text-muted-foreground leading-normal">
                      {skill.description}
                    </p>
                  </div>
                  <span className="flex-shrink-0 p-1.5 rounded-lg bg-muted/60 text-muted-foreground">
                    {getCategoryIcon(skill.category)}
                  </span>
                </div>

                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-border/40 text-[11px] text-muted-foreground leading-relaxed">
                    {skill.details}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
