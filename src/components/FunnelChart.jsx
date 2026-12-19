import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, LabelList } from 'recharts';

// data: [{ stage, count, conversionPct }]
export default function FunnelChart({ data }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="stage" tick={{ fontSize: 12 }} />
          <YAxis allowDecimals={false} />
          <Tooltip
            formatter={(value, name, item) => [`${value} (${item.payload.conversionPct}% of previous stage)`, 'Candidates']}
          />
          <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]}>
            <LabelList dataKey="count" position="top" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}