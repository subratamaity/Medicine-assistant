interface PageHeaderProps {
  title: string;
  backLabel: string;
  onBack: () => void;
}

export function PageHeader({ title, backLabel, onBack }: PageHeaderProps) {
  return (
    <header className="bg-medical-700 text-white p-6 shadow-lg flex items-center gap-4">
      <button
        onClick={onBack}
        className="px-4 py-2 rounded-lg bg-white text-medical-700 font-bold text-lg focus:outline-none focus:ring-4 focus:ring-medical-100"
      >
        ← {backLabel}
      </button>
      <h1 className="text-3xl font-bold">{title}</h1>
    </header>
  );
}
