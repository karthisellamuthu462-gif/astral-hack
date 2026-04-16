const priorityStyles: Record<string, string> = {
  P0: 'bg-red-100 text-red-700 ring-1 ring-red-300',
  P1: 'bg-orange-100 text-orange-700 ring-1 ring-orange-300',
  P2: 'bg-yellow-100 text-yellow-700 ring-1 ring-yellow-300',
  P3: 'bg-gray-100 text-gray-600 ring-1 ring-gray-300',
};

export default function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-bold ${priorityStyles[priority] || 'bg-gray-100 text-gray-600'}`}>
      {priority}
    </span>
  );
}
