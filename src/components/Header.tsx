export type AppView = 'estudio' | 'inteligencia' | 'projetos' | 'prompts' | 'metodo';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onNewFranchise: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'estudio', label: 'Estúdio' },
  { id: 'inteligencia', label: 'Inteligência' },
  { id: 'projetos', label: 'Projetos' },
  { id: 'prompts', label: 'Prompts' },
  { id: 'metodo', label: 'Método' },
];

export function Header({ activeView, onNavigate, onNewFranchise }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0E0E10]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
        <button
          type="button"
          onClick={() => onNavigate('estudio')}
          className="font-display text-2xl font-semibold tracking-tight text-[#F4F1EA] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A14B]"
        >
          Cânone
        </button>

        <nav className="hidden md:flex items-center gap-8" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A14B] ${
                  isActive
                    ? 'text-[#F4F1EA] after:absolute after:inset-x-0 after:-bottom-[17px] after:h-[2px] after:bg-[#D4A14B]'
                    : 'text-[#9C9A93] hover:text-[#F4F1EA]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onNewFranchise}
          className="rounded-md bg-[#D4A14B] px-4 py-2 text-sm font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A14B]"
        >
          Nova Franquia
        </button>
      </div>

      {/* Compact mobile nav row */}
      <nav
        className="flex md:hidden items-center justify-between border-t border-white/10 px-4 py-2"
        aria-label="Navegação móvel"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`px-2 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive ? 'text-[#D4A14B]' : 'text-[#9C9A93] hover:text-[#F4F1EA]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
