import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  LayoutDashboard,
  FileSpreadsheet,
  Leaf
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { db } from '../../services/db';
import { useLanguage } from '../../i18n/LanguageContext';

export const DashboardView: React.FC = () => {
  const { t } = useLanguage();
  const [selectedCropFilter, setSelectedCropFilter] = useState<string>('All');

  const scans = useLiveQuery(() => db.scans.orderBy('createdAt').reverse().toArray(), []) || [];
  const hotspots = useLiveQuery(() => db.hotspots.toArray(), []) || [];

  const totalScans = scans.length;
  const healthyCount = scans.filter((s) => s.status === 'healthy').length;
  const diseasedCount = scans.filter((s) => s.status === 'diseased').length;
  const healthyRatio = totalScans > 0 ? Math.round((healthyCount / totalScans) * 100) : 100;

  const diseaseCounts = new Map<string, number>();
  scans.forEach((s) => {
    if (s.status === 'diseased' && s.primaryDisease) {
      diseaseCounts.set(s.primaryDisease, (diseaseCounts.get(s.primaryDisease) || 0) + 1);
    }
  });

  let mostCommonDisease = 'None';
  let maxCount = 0;
  for (const [disease, count] of diseaseCounts.entries()) {
    if (count > maxCount) {
      maxCount = count;
      mostCommonDisease = disease;
    }
  }

  const chartData = Array.from(diseaseCounts.entries())
    .map(([name, count]) => ({ name: name.replace('Tomato ', '').replace('Cardamom ', ''), count }))
    .slice(0, 5);

  const severityData = [
    { name: 'Low', count: scans.filter((s) => s.severity === 'low').length, color: '#16a34a' },
    { name: 'Moderate', count: scans.filter((s) => s.severity === 'moderate').length, color: '#f59e0b' },
    { name: 'High', count: scans.filter((s) => s.severity === 'high').length, color: '#dc2626' }
  ].filter((d) => d.count > 0);

  const handleExportCSV = () => {
    if (scans.length === 0) {
      alert('No scan records to export.');
      return;
    }

    const headers = [
      'UUID',
      'Date',
      'Crop',
      'Plant Part',
      'Status',
      'Primary Disease',
      'Scientific Name',
      'Confidence',
      'Severity',
      'Latitude',
      'Longitude',
      'Provisional'
    ];

    const rows = scans.map((s) => [
      s.uuid,
      new Date(s.createdAt).toISOString(),
      s.crop,
      s.plantPart,
      s.status,
      `"${s.primaryDisease.replace(/"/g, '""')}"`,
      `"${(s.scientificName || '').replace(/"/g, '""')}"`,
      (s.confidence * 100).toFixed(1) + '%',
      s.severity,
      s.location?.latitude ?? '',
      s.location?.longitude ?? '',
      s.isProvisional ? 'Yes' : 'No'
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `CropGuard_Scans_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const cropFilterList = ['All', ...Array.from(new Set(scans.map((s) => s.crop)))];
  const filteredScans = scans.filter(
    (s) => selectedCropFilter === 'All' || s.crop === selectedCropFilter
  );

  return (
    <div className="p-3 sm:p-6 max-w-6xl mx-auto space-y-4">
      {/* Header and Export */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <LayoutDashboard className="w-6 h-6 text-agri-700 shrink-0" />
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-800">{t.nav.dashboard}</h2>
            <p className="text-xs text-slate-500">Farm scan analytics, health ratios, and history</p>
          </div>
        </div>

        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-agri-50 hover:bg-agri-100 text-agri-800 text-xs font-bold border border-agri-300 active:scale-95 transition-all"
        >
          <FileSpreadsheet className="w-4 h-4 text-agri-700" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm text-center">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Scans</span>
          <span className="text-2xl font-black text-slate-900 mt-1 block">{totalScans}</span>
          <span className="text-[10px] text-slate-500 font-semibold">{diseasedCount} diseased cases</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm text-center">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Healthy Ratio</span>
          <span className="text-2xl font-black text-emerald-600 mt-1 block">{healthyRatio}%</span>
          <span className="text-[10px] text-slate-500 font-semibold">{healthyCount} healthy plants</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm text-center">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Top Disease</span>
          <span className="text-sm font-black text-slate-900 mt-1.5 truncate block" title={mostCommonDisease}>
            {mostCommonDisease}
          </span>
          <span className="text-[10px] text-slate-500 font-semibold">{maxCount} confirmed scans</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm text-center">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Active Hotspots</span>
          <span className="text-2xl font-black text-rose-600 mt-1 block">{hotspots.length}</span>
          <span className="text-[10px] text-slate-500 font-semibold">clusters near farm</span>
        </div>
      </div>

      {/* Recharts Visual Graphs */}
      {chartData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider">
              Disease Frequency
            </h3>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#15803d" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider">
              Severity Distribution
            </h3>
            <div className="h-52 w-full flex items-center justify-center">
              {severityData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={severityData}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={70}
                      label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {severityData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <span className="text-xs text-slate-400">No data</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Scans History Table */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-slate-800">Recent Plant Scans</h3>

          <select
            value={selectedCropFilter}
            onChange={(e) => setSelectedCropFilter(e.target.value)}
            className="text-xs font-bold border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-700"
          >
            {cropFilterList.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {filteredScans.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No scans recorded yet. Go to the "Scan" tab to photograph a crop leaf!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[440px] overflow-y-auto">
            {filteredScans.map((scan) => (
              <div
                key={scan.uuid}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {scan.thumbnailBase64 ? (
                    <img
                      src={scan.thumbnailBase64}
                      alt="Thumbnail"
                      className="w-11 h-11 rounded-lg object-cover border shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-lg bg-agri-100 flex items-center justify-center text-agri-700 shrink-0">
                      <Leaf className="w-5 h-5" />
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-slate-800 truncate">
                        {scan.primaryDisease}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700 uppercase shrink-0">
                        {scan.crop}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 block">
                      {new Date(scan.createdAt).toLocaleDateString()} • {Math.round(scan.confidence * 100)}% confidence
                    </span>
                  </div>
                </div>

                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                    scan.status === 'healthy'
                      ? 'bg-emerald-100 text-emerald-800'
                      : scan.severity === 'high'
                      ? 'bg-rose-100 text-rose-800'
                      : scan.severity === 'moderate'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {scan.status === 'healthy' ? 'Healthy' : scan.severity}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
