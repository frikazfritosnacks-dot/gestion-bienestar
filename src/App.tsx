import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  HeartHandshake,
  Home,
  Info,
  Menu,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { BienestarProvider, useBienestar } from './context/BienestarContext';
import { DimensionBienestar, ManualSubSectionId, SectionId } from './types/bienestar';
import { CoverPortada } from './components/sections/CoverPortada';
import { InicioSection } from './components/sections/InicioSection';
import { ManualSection } from './components/sections/ManualSection';
import {
  PlanSubTab,
  ProgramasBienestarSection,
} from './components/sections/ProgramasBienestarSection';
import { ChipButtonBurstOverlay } from './components/ui/ChipButtonBurstOverlay';
import {
  WalkingPiggyCompanion,
  requestPiggyWalkAndNavigate,
} from './components/mascot/WalkingPiggyCompanion';

const FRIKAZ_LOGO_URL = '/assets/aistudio/image_44eb546f.png';

/**
 * Menú principal ÚNICO y despejado: únicamente Inicio, Manual de Bienestar y Programas de Bienestar
 * (junto con el Logo Frikaz S.A.S. y Portada en la barra superior).
 */
const MENU_ITEMS: Array<{
  id: SectionId;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'manual', label: 'Manual de Bienestar', icon: BookOpen },
  { id: 'programas', label: 'Programas de Bienestar', icon: HeartHandshake },
];

function AppShell() {
  const {
    state,
    saveStatus,
    saveError,
    retrySave,
    toasts,
    dismissToast,
  } = useBienestar();
  const [showCover, setShowCover] = useState(true);
  const [activeSection, setActiveSection] = useState<SectionId>('inicio');
  const [manualSubTab, setManualSubTab] = useState<ManualSubSectionId>('introduccion');
  const [programasSubTab, setProgramasSubTab] = useState<PlanSubTab>('general');
  const [programasDimension, setProgramasDimension] = useState<'ALL' | DimensionBienestar>('ALL');
  const [programasActividadId, setProgramasActividadId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavigate = (section: SectionId, tab?: ManualSubSectionId) => {
    if (section !== activeSection && typeof window !== 'undefined' && window.scrollY > 80) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setActiveSection(section);
    if (tab) setManualSubTab(tab);
    setMobileMenuOpen(false);
  };

  const handleWalkNavigate = (
    e: React.MouseEvent<HTMLElement>,
    section: SectionId,
    tab?: ManualSubSectionId
  ) => {
    setMobileMenuOpen(false);
    if (section !== activeSection && typeof window !== 'undefined' && window.scrollY > 80) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setActiveSection(section);
    if (tab) setManualSubTab(tab);
    requestPiggyWalkAndNavigate(e.currentTarget);
  };

  const activeRouteKey =
    activeSection === 'manual'
      ? `manual:${manualSubTab}`
      : activeSection === 'programas'
        ? `programas:${programasSubTab}:${programasDimension}:${programasActividadId ?? 'list'}`
        : activeSection;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen">
        {/* Animación global de papitas saltando desde los botones */}
        <ChipButtonBurstOverlay />

        {/* Cerdito oficial anclado al documento: camina al módulo seleccionado, se sienta y permanece allí */}
        {!showCover && <WalkingPiggyCompanion activeContextKey={activeRouteKey} />}

        <AnimatePresence mode="wait">
        {showCover ? (
          <motion.div
            key="cover-portada"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <CoverPortada
              empresa={state.manual.portada.empresa}
              onStart={() => {
                setShowCover(false);
                setActiveSection('inicio');
              }}
            />
          </motion.div>
        ) : (
          <motion.div
            key="main-platform"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-screen bg-[#F8FAFC] text-[#0F294A] flex flex-col"
          >
            {/* Barra de navegación superior limpia y equilibrada */}
            <header className="sticky top-0 z-30 border-b-2 border-[#FACC15] bg-white/95 backdrop-blur-xs">
              <div className="mx-auto flex h-16 sm:h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                {/* 1. Logo oficial Frikaz S.A.S. */}
                <button
                  type="button"
                  data-piggy-walk-nav="true"
                  onClick={(e) => handleWalkNavigate(e, 'inicio')}
                  className="flex items-center gap-3 shrink-0 rounded-xl px-1.5 py-1 transition-transform hover:scale-[1.02] cursor-pointer"
                  aria-label="Frikaz S.A.S. Inicio"
                >
                  <img
                    src={FRIKAZ_LOGO_URL}
                    alt="Logo oficial Frikaz S.A.S."
                    className="h-10 w-auto object-contain sm:h-11"
                    referrerPolicy="no-referrer"
                  />
                  <span className="font-display text-base font-extrabold tracking-tight text-[#D61F26] whitespace-nowrap">
                    Frikaz S.A.S.
                  </span>
                </button>

                {/* 2, 3 y 4. Navegación principal horizontal en escritorio */}
                <nav
                  className="hidden lg:flex items-center justify-center gap-4 xl:gap-7"
                  aria-label="Menú principal"
                >
                  {MENU_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-piggy-walk-nav="true"
                        onClick={(e) => handleWalkNavigate(e, item.id)}
                        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#D61F26] text-white border-b-2 border-[#FACC15] shadow-xs'
                            : 'text-[#0F294A] hover:bg-[#FEF9C3]/80 hover:text-[#D61F26]'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${active ? 'text-[#FACC15]' : 'text-[#0F294A]/75'}`}
                        />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>

                {/* 5. Portada (escritorio) + botón de menú compacto en tabletas y celulares */}
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowCover(true)}
                    className="hidden lg:inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-[#0F294A] transition-colors hover:border-[#D61F26] hover:text-[#D61F26] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4 shrink-0 text-[#D61F26]" />
                    <span>Portada</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#0F294A] hover:bg-[#FEF9C3] lg:hidden cursor-pointer"
                    aria-label="Abrir menú de navegación"
                  >
                    <Menu className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline">Menú</span>
                  </button>
                </div>
              </div>
            </header>

            {saveStatus === 'error' && saveError && (
              <div
                role="alert"
                data-save-error-banner="true"
                className="border-b border-[#FCA5A5] bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#991B1B]"
              >
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#D61F26]" />
                    <span>{saveError}</span>
                  </div>
                  <button
                    type="button"
                    data-piggy-ignore="true"
                    onClick={retrySave}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D61F26] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#B3161C] cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Reintentar
                  </button>
                </div>
              </div>
            )}

            {/* Drawer móvil */}
            {mobileMenuOpen && (
              <div data-mobile-drawer="true" className="fixed inset-0 z-50 flex justify-end lg:hidden">
                <div
                  className="fixed inset-0 bg-[#0F294A]/40 backdrop-blur-[1px]"
                  onClick={() => setMobileMenuOpen(false)}
                />
                <div className="relative z-10 flex h-full w-76 max-w-[85vw] flex-col justify-between bg-white p-5 shadow-2xl">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <span className="font-display text-sm font-extrabold text-[#D61F26]">
                        Frikaz S.A.S.
                      </span>
                      <button
                        type="button"
                        onClick={() => setMobileMenuOpen(false)}
                        className="rounded-lg p-1.5 text-[#0F294A]/70 hover:bg-[#FEE2E2] hover:text-[#D61F26]"
                        aria-label="Cerrar menú"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {MENU_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const active = activeSection === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-piggy-walk-nav="true"
                            onClick={(e) => handleWalkNavigate(e, item.id)}
                            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold cursor-pointer ${
                              active
                                ? 'bg-[#D61F26] text-white border-b-2 border-[#FACC15]'
                                : 'text-[#0F294A] hover:bg-[#FEF9C3]/70'
                            }`}
                          >
                            <Icon
                              className={`h-4 w-4 ${active ? 'text-[#FACC15]' : 'text-[#0F294A]/75'}`}
                            />
                            {item.label}
                          </button>
                        );
                      })}

                      <div className="pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setMobileMenuOpen(false);
                            setShowCover(true);
                          }}
                          className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold text-[#0F294A] hover:border-[#D61F26] hover:text-[#D61F26] cursor-pointer"
                        >
                          <Sparkles className="h-4 w-4 text-[#D61F26]" />
                          Portada
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Espacio de trabajo dedicado del módulo activo */}
            <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-11 pb-8 sm:px-6 sm:pt-14 lg:px-10">
              {activeSection !== 'inicio' && (
                <div className="mb-8 sm:mb-10">
                  <button
                    type="button"
                    data-piggy-walk-nav="true"
                    onClick={(e) => handleWalkNavigate(e, 'inicio')}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#0F294A] transition-colors hover:border-[#D61F26] hover:text-[#D61F26] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 text-[#D61F26]" />
                    Volver a la pantalla principal
                  </button>
                </div>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSection}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                >
                  {activeSection === 'inicio' && (
                    <InicioSection onSelectSection={(sec, tab) => handleNavigate(sec, tab)} />
                  )}

                  {activeSection === 'manual' && (
                    <ManualSection
                      activeSubTab={manualSubTab}
                      onChangeSubTab={(tab) => setManualSubTab(tab)}
                      onNavigateToProgramas={(subTab) => {
                        if (subTab) {
                          setProgramasSubTab(subTab);
                          setProgramasActividadId(null);
                        }
                        handleNavigate('programas');
                      }}
                    />
                  )}

                  {activeSection === 'programas' && (
                    <ProgramasBienestarSection
                      activeSubTab={programasSubTab}
                      onChangeSubTab={setProgramasSubTab}
                      selectedDimensionProp={programasDimension}
                      onChangeDimensionProp={setProgramasDimension}
                      selectedActividadIdProp={programasActividadId}
                      onChangeActividadIdProp={setProgramasActividadId}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </main>

            {/* Notificaciones Toast */}
            {toasts.length > 0 && (
              <div
                className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm"
                aria-live="polite"
              >
                {toasts.map((t) => (
                  <div
                    key={t.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-semibold shadow-md ${
                      t.tone === 'warning'
                        ? 'border-[#FACC15] bg-[#FEF9C3] text-[#0F294A]'
                        : t.tone === 'info'
                          ? 'border-[#0F294A]/25 bg-[#EFF6FF] text-[#0F294A]'
                          : 'border-[#FCA5A5] bg-white text-[#0F294A]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {t.tone === 'warning' ? (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-[#B45309]" />
                      ) : t.tone === 'info' ? (
                        <Info className="h-4 w-4 shrink-0 text-[#0F294A]" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D61F26]" />
                      )}
                      <span>{t.text}</span>
                    </div>
                    <button
                      type="button"
                      data-piggy-ignore="true"
                      onClick={() => dismissToast(t.id)}
                      className="rounded p-0.5 opacity-60 hover:opacity-100"
                      aria-label="Cerrar aviso"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <BienestarProvider>
      <AppShell />
    </BienestarProvider>
  );
}
