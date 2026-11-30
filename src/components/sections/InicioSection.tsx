import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen, HeartHandshake } from 'lucide-react';
import { useBienestar } from '../../context/BienestarContext';
import { ManualSubSectionId, SectionId } from '../../types/bienestar';
import { requestPiggyWalkAndNavigate } from '../mascot/WalkingPiggyCompanion';
import { ChipHeaderAccent } from '../ui/ChipGraphics';

interface InicioSectionProps {
  onSelectSection: (section: Exclude<SectionId, 'inicio'>, tab?: ManualSubSectionId) => void;
}

/**
 * Pantalla de Inicio única y equilibrada: presenta los 2 módulos principales
 * (Manual de Bienestar con sus 9 apartados integrados y Programas de Bienestar).
 */
export function InicioSection({ onSelectSection }: InicioSectionProps) {
  const { state } = useBienestar();
  const [navigatingId, setNavigatingId] = useState<string | null>(null);

  const handleOpen = (
    e: React.MouseEvent<HTMLButtonElement>,
    section: Exclude<SectionId, 'inicio'>,
    tab?: ManualSubSectionId
  ) => {
    if (navigatingId) return;
    setNavigatingId(section);
    requestPiggyWalkAndNavigate(e.currentTarget);
    onSelectSection(section, tab);
    setNavigatingId(null);
  };

  const modules: Array<{
    id: Exclude<SectionId, 'inicio'>;
    title: string;
    description: string;
    detail: string;
    icon: typeof BookOpen;
    accent: string;
    iconBg: string;
  }> = [
    {
      id: 'manual',
      title: 'Manual de Bienestar',
      description:
        'Documentación integral organizada en 9 apartados: Introducción, Objetivos, Responsables (Gerente), Alcance, Justificación, Normograma, Flujograma interactivo, Matriz Detallada y Terminología, con descarga completa en Word (.docx).',
      detail: `9 apartados · ${state.proceso.length} etapas · ${state.normograma.length} normas · Word (.docx)`,
      icon: BookOpen,
      accent: 'border-[#0F294A]/20 hover:border-[#0F294A]',
      iconBg: 'bg-[#0F294A] text-[#FACC15]',
    },
    {
      id: 'programas',
      title: 'Programas de Bienestar',
      description:
        'Plan Anual 2027 (10 trabajadores): 8 dimensiones, 9 fichas de actividades, Informes de Resultados y Evidencias Fotográficas, Pausas Activas Interactivas, Presupuesto General 2027, Cronograma y Gantt, Seguimiento, Encuestas, Asistencia, Convenios y Formatos.',
      detail: `${state.planBienestar.length} actividades · Informes y Evidencias · Presupuesto 2027`,
      icon: HeartHandshake,
      accent: 'border-[#FCA5A5] bg-gradient-to-br from-[#FEF2F2]/60 via-white to-[#FFFBEB] hover:border-[#D61F26]',
      iconBg: 'bg-[#D61F26] text-[#FACC15]',
    },
  ];

  return (
    <div className="space-y-10 pt-10 sm:pt-12 pb-2">
      {/* Encabezado limpio y amplio de bienvenida */}
      <section
        data-module-surface="true"
        className="relative overflow-hidden rounded-3xl border border-[#FDE047] bg-white p-8 sm:p-10 shadow-xs"
      >
        <div className="absolute inset-x-0 top-0 flex h-2">
          <div className="w-2/3 bg-[#D61F26]" />
          <div className="w-1/3 bg-[#FACC15]" />
        </div>
        <div className="max-w-3xl space-y-3 pt-1">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-extrabold tracking-wide text-[#D61F26]">
              {state.planGeneral.empresa} · VIGENCIA {state.planGeneral.vigenciaAnual}
            </span>
            <ChipHeaderAccent className="hidden sm:inline-flex" />
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0F294A] sm:text-4xl">
            {state.planGeneral.nombrePrograma}
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            Selecciona un módulo para consultar o actualizar la documentación completa del Manual de
            Bienestar y la gestión operativa de los Programas de Bienestar de Frikaz S.A.S.
          </p>
        </div>
      </section>

      {/* Cuadrícula limpia de los 2 módulos principales */}
      <section aria-label="Secciones principales" className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {modules.map((mod, idx) => {
          const Icon = mod.icon;
          return (
            <motion.button
              key={mod.id}
              type="button"
              data-piggy-walk-nav="true"
              onClick={(e) => handleOpen(e, mod.id)}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.05 }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.99 }}
              className={`group flex flex-col justify-between rounded-2xl border-2 bg-white p-7 text-left shadow-xs transition-all cursor-pointer ${mod.accent}`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl shadow-xs ${mod.iconBg}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <ArrowRight className="h-5 w-5 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-[#D61F26]" />
                </div>

                <div>
                  <h2 className="font-display text-xl font-extrabold text-[#0F294A] group-hover:text-[#D61F26] transition-colors">
                    {mod.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{mod.description}</p>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-3.5 text-xs font-bold text-[#0F294A]/75">
                {mod.detail}
              </div>
            </motion.button>
          );
        })}
      </section>
    </div>
  );
}
