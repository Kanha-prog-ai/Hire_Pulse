const Chip = ({ children, tone }) => {
  const tones = {
    green: 'bg-green-100 text-green-800',
    red: 'bg-red-100 text-red-800',
    amber: 'bg-amber-100 text-amber-800',
  };
  return <span className={`px-2 py-0.5 rounded text-xs ${tones[tone]}`}>{children}</span>;
};

const List = ({ label, items, tone }) =>
  items?.length > 0 && (
    <div className="mt-2">
      <p className="text-xs font-medium text-slate-500 mb-1">{label}</p>
      <div className="flex flex-wrap gap-1">
        {items.map((s) => <Chip key={s} tone={tone}>{s}</Chip>)}
      </div>
    </div>
  );

export default function SkillGapCard({ score, matched, missingRequired, missingOptional }) {
  const color = score >= 70 ? 'bg-green-500' : score >= 40 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="mt-3 border border-slate-200 rounded-lg p-3">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-slate-700">Match score</span>
        <span className="font-bold">{score}%</span>
      </div>
      <div className="h-2 bg-slate-100 rounded mt-1">
        <div className={`h-2 rounded ${color}`} style={{ width: `${Math.min(100, score)}%` }} />
      </div>
      <List label="You have" items={matched} tone="green" />
      <List label="Missing (required)" items={missingRequired} tone="red" />
      <List label="Missing (nice to have)" items={missingOptional} tone="amber" />
    </div>
  );
}