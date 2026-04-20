import { MapPin } from 'lucide-react';

export default function Header() {
  return (
    <header className="border-b border-border bg-card">
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MapPin className="w-8 h-8 text-accent" />
            <div>
              <h1 className="text-3xl font-bold text-foreground">Banking Friction Dashboard</h1>
              <p className="text-muted-foreground text-sm mt-1">
                Village-to-Bank Access Metrics & Analysis
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <div className="bg-white rounded-lg p-3">
              <img
                src="/SBI_Foundation_Logo_-_High_Res.png"
                alt="SBI Foundation – Service Beyond Banking"
                className="h-10 w-auto object-contain"
                style={{ minWidth: 120 }}
              />
            </div>
            <p className="text-muted-foreground text-xs">Supported by SBI Foundation</p>
          </div>
        </div>
      </div>
    </header>
  );
}
