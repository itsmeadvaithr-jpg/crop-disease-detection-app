import React, { useState } from 'react';
import {
  Landmark,
  Search,
  ExternalLink,
  CheckCircle2,
  ShieldCheck,
  Calendar,
  Filter,
  FileText,
  ChevronRight,
  HelpCircle,
  X
} from 'lucide-react';
import govSchemesData from '../../data/govSchemes.json';
import { GovScheme } from '../../types';
import { currentRegion } from '../../config/regionConfig';
import { useLanguage } from '../../i18n/LanguageContext';

export const SchemesView: React.FC = () => {
  const { t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedState, setSelectedState] = useState<string>('All');
  const [eligibilityModalScheme, setEligibilityModalScheme] = useState<GovScheme | null>(null);

  const schemes: GovScheme[] = govSchemesData as unknown as GovScheme[];

  const categories = [
    { id: 'all', label: 'All Schemes' },
    { id: 'subsidy', label: 'Direct Subsidy' },
    { id: 'insurance', label: 'Crop Insurance' },
    { id: 'credit', label: 'Credit & Loans' },
    { id: 'soil_health', label: 'Soil Health' },
    { id: 'equipment', label: 'Farm Equipment' }
  ];

  const filteredSchemes = schemes.filter((s) => {
    const matchesCategory = selectedCategory === 'all' || s.category === selectedCategory;
    const matchesState =
      selectedState === 'All' ||
      s.applicableStates.includes('All') ||
      s.applicableStates.includes(selectedState);
    const matchesSearch =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.benefits.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.eligibility.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesCategory && matchesState && matchesSearch;
  });

  return (
    <div className="p-4 max-w-4xl mx-auto space-y-4">
      {/* Header & Search */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 space-y-3">
        <div className="flex items-center gap-2">
          <Landmark className="w-6 h-6 text-agri-700" />
          <div>
            <h2 className="text-xl font-black text-slate-800">{t.schemes.title}</h2>
            <p className="text-xs text-slate-500">
              Verified national & state government subsidies, credit facilities, and insurance.
            </p>
          </div>
        </div>

        {/* Search input */}
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search scheme name, insurance, loan, subsidy..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-agri-600 focus:outline-none text-sm font-medium"
          />
        </div>

        {/* Filter Row: Category pills + State selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 transition-colors ${selectedCategory === c.id
                  ? 'bg-agri-700 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 text-xs">
            <span className="font-bold text-slate-500">{t.schemes.filterState}:</span>
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 bg-white"
            >
              {currentRegion.statesList.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Schemes Cards List */}
      <div className="space-y-4">
        {filteredSchemes.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl text-center text-slate-500 text-sm border">
            No agricultural schemes match your search criteria.
          </div>
        ) : (
          filteredSchemes.map((scheme) => (
            <div
              key={scheme.id}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3.5 hover:border-agri-400 transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-agri-100 text-agri-800">
                    {scheme.category.replace('_', ' ')}
                  </span>
                  <h3 className="text-lg font-black text-slate-900 mt-1">{scheme.name}</h3>
                </div>

                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600 shrink-0">
                  {t.schemes.verifiedOn}: {scheme.lastVerified}
                </span>
              </div>

              {/* Benefits */}
              <div className="text-xs text-slate-700 bg-agri-50/60 p-3 rounded-xl border border-agri-200">
                <b className="text-agri-950 block mb-1">Key Benefits:</b>
                {scheme.benefits}
              </div>

              {/* Eligibility & Documents */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                  <b className="text-slate-800 block mb-1">Eligibility:</b>
                  <p className="text-slate-600">{scheme.eligibility}</p>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                  <b className="text-slate-800 block mb-1">Required Documents:</b>
                  <ul className="text-slate-600 list-disc pl-4 space-y-0.5">
                    {scheme.documentsRequired.slice(0, 3).map((doc, idx) => (
                      <li key={idx}>{doc}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => setEligibilityModalScheme(scheme)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-300 active:scale-95 transition-all"
                >
                  <HelpCircle className="w-4 h-4 text-agri-700" />
                  <span>{t.schemes.eligibilityCheck}</span>
                </button>

                <a
                  href={scheme.officialLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-agri-700 hover:bg-agri-800 text-white text-xs font-extrabold shadow-sm active:scale-95 transition-all"
                >
                  <span>{t.schemes.applyLink}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Interactive Eligibility Checklist Modal */}
      {eligibilityModalScheme && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl border-2 border-agri-300 animate-in fade-in">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-agri-700">Eligibility Checklist</span>
                <h3 className="text-lg font-black text-slate-900">{eligibilityModalScheme.name}</h3>
              </div>
              <button
                onClick={() => setEligibilityModalScheme(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Check off your documents and criteria to confirm readiness for official application:
            </p>

            <div className="space-y-2">
              <label className="flex items-center gap-3 p-3 rounded-xl border bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded text-agri-600 focus:ring-agri-500" />
                <span>I have valid Aadhaar card linked with active bank account & mobile number</span>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-xl border bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded text-agri-600 focus:ring-agri-500" />
                <span>I possess land ownership document / RoR / Patta / Sowing certificate</span>
              </label>

              {eligibilityModalScheme.documentsRequired.map((doc, idx) => (
                <label key={idx} className="flex items-center gap-3 p-3 rounded-xl border bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded text-agri-600 focus:ring-agri-500" />
                  <span>{doc} ready</span>
                </label>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setEligibilityModalScheme(null)}
                className="w-full min-h-[46px] rounded-xl bg-agri-700 text-white text-xs font-extrabold hover:bg-agri-800"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
