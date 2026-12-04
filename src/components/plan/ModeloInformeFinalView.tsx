import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Eye,
  FileText,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { useBienestar } from '../../context/BienestarContext';
import { AspectoMejorarItem, InformeFinalPlan } from '../../types/bienestar';
import {
  computeInformeFinalIndicadores,
  createEmptyInformeFinalPlan,
} from '../../utils/informeFinalHelpers';
import { triggerBlobDownload } from '../../utils/excelFormatsGenerator';
import { generateInformeFinalPlanWordBlob } from '../../utils/wordFormatsGenerator';
import { ConfirmModal } from '../ui/ConfirmModal';
import { InstitutionalQualityBox } from '../ui/InstitutionalQualityBox';

interface ModeloInformeFinalViewProps {
  onBack?: () => void;
}

export function ModeloInformeFinalView({ onBack }: ModeloInformeFinalViewProps) {
  const { state, updateInformeFinalPlan, resetInformeFinalPlan, notify } = useBienestar();
  const persisted = state.informeFinalPlan || createEmptyInformeFinalPlan();

  const [draft, setDraft] = useState<InformeFinalPlan>(persisted);
  const [isEditing, setIsEditing] = useState(false);
  const [downloading, setDownloading] = useState<'current' | 'blank' | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    setDraft(persisted);
  }, [persisted]);

  const indicadores = useMemo(() => computeInformeFinalIndicadores(draft), [draft]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(persisted),
    [draft, persisted]
  );

  const handleSave = () => {
    updateInformeFinalPlan(draft);
    setIsEditing(false);
  };

  const handleDownloadWord = async (mode: 'current' | 'blank') => {
    if (downloading) return;
    setDownloading(mode);
    try {
      const payload =
        mode === 'blank'
          ? createEmptyInformeFinalPlan(draft.empresa || 'Frikaz S.A.S.')
          : draft;
      const { blob, filename } = await generateInformeFinalPlanWordBlob(state, payload);
      const finalName =
        mode === 'blank'
          ? 'Modelo_En_Blanco_Informe_Final_Plan_Bienestar_Frikaz.docx'
          : filename;
      triggerBlobDownload(blob, finalName);
      notify(`Documento Word descargado: ${finalName}`);
    } catch {
      notify('No fue posible generar el documento Word. Inténtalo de nuevo.', 'warning');
    } finally {
      setDownloading(null);
    }
  };

  const handleAddMejoraRow = () => {
    const newRow: AspectoMejorarItem = {
      id: `mej-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      aspectoPorMejorar: '',
      accionPropuesta: '',
      responsable: 'Gerente',
      fechaPrevista: '',
    };
    setDraft((prev) => ({
      ...prev,
      aspectosMejorar: [...prev.aspectosMejorar, newRow],
    }));
  };

  const handleUpdateMejoraRow = (
    id: string,
    field: keyof Omit<AspectoMejorarItem, 'id'>,
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      aspectosMejorar: prev.aspectosMejorar.map((row) =>
        row.id === id ? { ...row, [field]: value } : row
      ),
    }));
  };

  const handleRemoveMejoraRow = (id: string) => {
    setDraft((prev) => {
      if (prev.aspectosMejorar.length <= 1) return prev;
      return {
        ...prev,
        aspectosMejorar: prev.aspectosMejorar.filter((row) => row.id !== id),
      };
    });
  };

  const renderReadOrInput = (
    value: string,
    onChange: (next: string) => void,
    opts?: {
      placeholder?: string;
      type?: 'text' | 'number' | 'date';
      ariaLabel?: string;
      testId?: string;
      alignCenter?: boolean;
    }
  ) => {
    if (!isEditing) {
      return (
        <span
          data-testid={opts?.testId}
          className={`block min-h-[1.5rem] text-sm text-slate-900 ${
            opts?.alignCenter ? 'text-center' : ''
          }`}
        >
          {value.trim() ? (
            value
          ) : (
            <span className="italic text-slate-400">
              {opts?.placeholder || 'En blanco (por diligenciar)'}
            </span>
          )}
        </span>
      );
    }
    return (
      <input
        type={opts?.type || 'text'}
        min={opts?.type === 'number' ? '0' : undefined}
        step={opts?.type === 'number' ? 'any' : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={opts?.placeholder || 'Diligenciar...'}
        aria-label={opts?.ariaLabel}
        data-testid={opts?.testId}
        className={`w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-[#0F294A] focus:outline-none ${
          opts?.alignCenter ? 'text-center' : ''
        }`}
      />
    );
  };

  const renderReadOrTextarea = (
    value: string,
    onChange: (next: string) => void,
    placeholder: string,
    ariaLabel: string,
    rows = 3,
    testId?: string
  ) => {
    if (!isEditing) {
      return (
        <div
          data-testid={testId}
          className="min-h-[4.2rem] whitespace-pre-line text-sm leading-relaxed text-slate-900"
        >
          {value.trim() ? (
            value
          ) : (
            <span className="italic text-slate-400">{placeholder}</span>
          )}
        </div>
      );
    }
    return (
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        data-testid={testId}
        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 focus:border-[#0F294A] focus:outline-none"
      />
    );
  };

  return (
    <div className="space-y-6">
      {/* Barra superior de acciones del Modelo de Informe Final */}
      <section
        data-submodule-surface="true"
        data-piggy-context="formatos:modelo-informe-final"
        className="rounded-2xl border-2 border-[#0F294A]/15 bg-white p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            {onBack && (
              <button
                type="button"
                data-piggy-submodule="true"
                onClick={onBack}
                className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold text-[#0F294A] hover:text-[#D61F26] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Volver al catálogo de formatos
              </button>
            )}
            <p className="text-xs font-extrabold uppercase tracking-wide text-[#D61F26]">
              EVALUACIÓN DE VIGENCIA · EFICACIA, EFICIENCIA Y EFECTIVIDAD · FRIKAZ S.A.S.
            </p>
            <h2 className="font-display text-xl font-extrabold text-[#0F294A] sm:text-2xl">
              Modelo de Informe Final del Plan de Bienestar Social Laboral
            </h2>
            <p className="text-xs text-slate-600 sm:text-sm">
              Consulta el modelo en blanco, diligencia o edita sus campos, guarda los cambios y
              descarga el documento institucional en Word (.docx) con Times New Roman 12 pt y tamaño
              carta.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              data-piggy-ignore="true"
              onClick={() => setIsEditing((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                isEditing
                  ? 'border border-slate-300 bg-slate-100 text-[#0F294A] hover:bg-slate-200'
                  : 'border border-[#FACC15] bg-[#FEF9C3] text-[#0F294A] hover:bg-[#FDE047]'
              }`}
            >
              {isEditing ? (
                <>
                  <Eye className="h-4 w-4 text-[#0F294A]" />
                  Consultar vista previa
                </>
              ) : (
                <>
                  <Pencil className="h-4 w-4 text-[#D61F26]" />
                  Diligenciar / Editar
                </>
              )}
            </button>

            {isEditing && (
              <button
                type="button"
                data-piggy-ignore="true"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F294A] px-4 py-2.5 text-xs font-bold text-[#FACC15] hover:bg-[#163A66] cursor-pointer"
              >
                <Save className="h-4 w-4" />
                Guardar cambios
              </button>
            )}

            {!isEditing && hasUnsavedChanges && (
              <button
                type="button"
                data-piggy-ignore="true"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F294A] px-4 py-2.5 text-xs font-bold text-[#FACC15] hover:bg-[#163A66] cursor-pointer"
              >
                <Check className="h-4 w-4" />
                Guardar cambios
              </button>
            )}

            <button
              type="button"
              data-piggy-ignore="true"
              onClick={() => handleDownloadWord('current')}
              disabled={downloading !== null}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D61F26] border-b-2 border-[#FACC15] px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#B3161C] disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-4 w-4 text-[#FACC15]" />
              {downloading === 'current'
                ? 'Generando Word...'
                : 'Descargar Word (.docx)'}
            </button>

            <button
              type="button"
              data-piggy-ignore="true"
              onClick={() => handleDownloadWord('blank')}
              disabled={downloading !== null}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-[#0F294A] hover:border-[#0F294A] disabled:opacity-60 cursor-pointer"
            >
              <FileText className="h-4 w-4 text-[#D61F26]" />
              {downloading === 'blank' ? 'Generando...' : 'Plantilla en blanco (.docx)'}
            </button>

            <button
              type="button"
              data-piggy-ignore="true"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-red-300 hover:bg-red-50 hover:text-[#D61F26] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpiar modelo
            </button>
          </div>
        </div>
      </section>

      {/* Hoja institucional en blanco (fondo blanco, bordes nítidos, tipografía formal Times New Roman) */}
      <article
        data-testid="modelo-informe-final-sheet"
        className="font-institutional-serif rounded-2xl border border-slate-300 bg-white p-5 sm:p-10 text-slate-900 shadow-xs space-y-6"
      >
        {/* Caja de Calidad Institucional exacta (únicamente CÓDIGO | VERSIÓN | FECHA, sin número de página) */}
        <InstitutionalQualityBox
          empresa={draft.empresa || 'Frikaz S.A.S.'}
          tituloDocumento="MODELO DE INFORME FINAL DEL PLAN DE BIENESTAR SOCIAL LABORAL"
          codigo={draft.codigo}
          version={draft.version}
          fecha={draft.fechaDocumento}
        />

        {/* Campos opcionales de control documental cuando se edita (permanecen en blanco por defecto) */}
        {isEditing && (
          <div className="font-sans rounded-xl border border-slate-200 bg-slate-50 p-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                Código de calidad (opcional)
              </label>
              <input
                type="text"
                value={draft.codigo}
                onChange={(e) => setDraft({ ...draft, codigo: e.target.value })}
                placeholder="Dejar en blanco"
                className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                Versión (opcional)
              </label>
              <input
                type="text"
                value={draft.version}
                onChange={(e) => setDraft({ ...draft, version: e.target.value })}
                placeholder="Dejar en blanco"
                className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                Fecha caja de calidad (opcional)
              </label>
              <input
                type="text"
                value={draft.fechaDocumento}
                onChange={(e) => setDraft({ ...draft, fechaDocumento: e.target.value })}
                placeholder="Dejar en blanco"
                className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
          </div>
        )}

        {/* Encabezado formal del informe */}
        <header className="text-center space-y-1 pt-2">
          <h3 className="text-lg font-bold tracking-wide text-slate-900 uppercase">
            MODELO DE INFORME FINAL DEL PLAN DE BIENESTAR SOCIAL LABORAL
          </h3>
          <p className="text-base font-bold text-slate-900 uppercase">
            {draft.empresa || 'FRIKAZ S.A.S.'}
          </p>
        </header>

        {/* 1. DATOS GENERALES */}
        <section className="space-y-2.5">
          <h4 className="text-base font-bold text-slate-900">1. DATOS GENERALES</h4>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-800 text-sm">
              <thead>
                <tr className="bg-slate-50">
                  <th className="w-2/5 border border-slate-800 px-3 py-2 text-left font-bold">
                    Información
                  </th>
                  <th className="w-3/5 border border-slate-800 px-3 py-2 text-left font-bold">
                    Registro
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">Empresa</td>
                  <td className="border border-slate-800 px-3 py-2">
                    {draft.empresa || 'Frikaz S.A.S.'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">
                    Nombre del informe
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {draft.nombreInforme || 'Informe final del Plan de Bienestar'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">Vigencia evaluada</td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.vigenciaEvaluada,
                      (val) => setDraft({ ...draft, vigenciaEvaluada: val }),
                      {
                        placeholder: 'Ej. 2027',
                        ariaLabel: 'Vigencia evaluada',
                        testId: 'informe-final-vigencia',
                      }
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">
                    Fecha de elaboración
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.fechaElaboracion,
                      (val) => setDraft({ ...draft, fechaElaboracion: val }),
                      {
                        type: isEditing ? 'date' : 'text',
                        placeholder: 'DD/MM/AAAA',
                        ariaLabel: 'Fecha de elaboración',
                        testId: 'informe-final-fecha-elaboracion',
                      }
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">Responsable</td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.responsable,
                      (val) => setDraft({ ...draft, responsable: val }),
                      {
                        placeholder: 'Gerente',
                        ariaLabel: 'Responsable del informe',
                      }
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 2. INTRODUCCIÓN */}
        <section className="space-y-2">
          <h4 className="text-base font-bold text-slate-900">2. INTRODUCCIÓN</h4>
          <div className="border border-slate-800 p-3.5">
            {renderReadOrTextarea(
              draft.introduccion,
              (val) => setDraft({ ...draft, introduccion: val }),
              'Espacio para explicar brevemente el propósito del informe y la importancia de evaluar el desarrollo del Plan de Bienestar.',
              'Introducción del informe final',
              4,
              'informe-final-introduccion'
            )}
          </div>
        </section>

        {/* 3. RESUMEN DE LAS ACTIVIDADES */}
        <section className="space-y-2.5">
          <h4 className="text-base font-bold text-slate-900">3. RESUMEN DE LAS ACTIVIDADES</h4>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-800 text-sm">
              <thead>
                <tr className="bg-slate-50">
                  <th className="w-3/5 border border-slate-800 px-3 py-2 text-left font-bold">
                    Concepto
                  </th>
                  <th className="w-2/5 border border-slate-800 px-3 py-2 text-center font-bold">
                    Cantidad
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">
                    Actividades programadas
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.actividadesProgramadas,
                      (val) => setDraft({ ...draft, actividadesProgramadas: val }),
                      {
                        type: 'number',
                        placeholder: 'Cantidad',
                        ariaLabel: 'Actividades programadas',
                        testId: 'informe-final-prog',
                        alignCenter: true,
                      }
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">
                    Actividades realizadas
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.actividadesRealizadas,
                      (val) => setDraft({ ...draft, actividadesRealizadas: val }),
                      {
                        type: 'number',
                        placeholder: 'Cantidad',
                        ariaLabel: 'Actividades realizadas',
                        testId: 'informe-final-real',
                        alignCenter: true,
                      }
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">
                    Actividades pendientes
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.actividadesPendientes,
                      (val) => setDraft({ ...draft, actividadesPendientes: val }),
                      {
                        type: 'number',
                        placeholder: 'Cantidad',
                        ariaLabel: 'Actividades pendientes',
                        testId: 'informe-final-pend',
                        alignCenter: true,
                      }
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">
                    Trabajadores convocados
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.trabajadoresConvocados,
                      (val) => setDraft({ ...draft, trabajadoresConvocados: val }),
                      {
                        type: 'number',
                        placeholder: 'Cantidad',
                        ariaLabel: 'Trabajadores convocados',
                        alignCenter: true,
                      }
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">
                    Participaciones registradas
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.participacionesRegistradas,
                      (val) => setDraft({ ...draft, participacionesRegistradas: val }),
                      {
                        type: 'number',
                        placeholder: 'Cantidad',
                        ariaLabel: 'Participaciones registradas',
                        alignCenter: true,
                      }
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. EVALUACIÓN DE LOS INDICADORES */}
        <section className="space-y-6">
          <h4 className="text-base font-bold text-slate-900">
            4. EVALUACIÓN DE LOS INDICADORES
          </h4>

          {/* 4.1 EFICACIA */}
          <div className="space-y-2.5">
            <h5 className="text-sm font-bold text-slate-900">
              4.1. EFICACIA – ¿Se realizaron las actividades planeadas?
            </h5>
            <p className="text-sm text-slate-800">
              Permite conocer qué porcentaje de las actividades programadas se llevó a cabo.
            </p>
            <p className="text-sm font-bold text-slate-900">
              Fórmula: Eficacia (%) = (Actividades realizadas / Actividades programadas) × 100
            </p>
            <table className="w-full border-collapse border border-slate-800 text-sm">
              <tbody>
                <tr>
                  <td className="w-2/5 border border-slate-800 px-3 py-2 font-bold">
                    Actividades programadas
                  </td>
                  <td className="w-3/5 border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.actividadesProgramadas,
                      (val) => setDraft({ ...draft, actividadesProgramadas: val }),
                      {
                        type: 'number',
                        placeholder: 'Cantidad programada',
                        ariaLabel: 'Eficacia - Actividades programadas',
                        testId: 'eficacia-programadas',
                      }
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">
                    Actividades realizadas
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.actividadesRealizadas,
                      (val) => setDraft({ ...draft, actividadesRealizadas: val }),
                      {
                        type: 'number',
                        placeholder: 'Cantidad realizada',
                        ariaLabel: 'Eficacia - Actividades realizadas',
                        testId: 'eficacia-realizadas',
                      }
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">Resultado</td>
                  <td
                    data-testid="eficacia-resultado"
                    className={`border border-slate-800 px-3 py-2 font-bold ${
                      indicadores.eficaciaValor !== null ? 'text-slate-900' : 'italic text-slate-500'
                    }`}
                  >
                    {indicadores.eficaciaTexto}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">Meta establecida</td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.eficaciaMetaEstablecida,
                      (val) => setDraft({ ...draft, eficaciaMetaEstablecida: val }),
                      {
                        placeholder: 'Ej. 90 %',
                        ariaLabel: 'Eficacia - Meta establecida',
                      }
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold align-top">
                    Análisis del resultado
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrTextarea(
                      draft.eficaciaAnalisisResultado,
                      (val) => setDraft({ ...draft, eficaciaAnalisisResultado: val }),
                      'Análisis del resultado de eficacia...',
                      'Análisis del resultado de eficacia',
                      3
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 4.2 EFICIENCIA */}
          <div className="space-y-2.5">
            <h5 className="text-sm font-bold text-slate-900">
              4.2. EFICIENCIA – ¿Se utilizaron adecuadamente los recursos?
            </h5>
            <p className="text-sm text-slate-800">
              Permite revisar cómo se administró el presupuesto destinado a las actividades.
            </p>
            <p className="text-sm font-bold text-slate-900">
              Fórmula propuesta: Eficiencia presupuestal (%) = (Presupuesto aprobado / Dinero
              utilizado) × 100
            </p>
            <p className="rounded border border-slate-300 bg-slate-50 px-3 py-2 text-sm italic text-slate-800">
              Aclaración: El resultado debe interpretarse teniendo en cuenta las actividades
              realizadas y los recursos utilizados. Gastar menos no significa automáticamente ser
              más eficiente.
            </p>
            <table className="w-full border-collapse border border-slate-800 text-sm">
              <tbody>
                <tr>
                  <td className="w-2/5 border border-slate-800 px-3 py-2 font-bold">
                    Presupuesto aprobado
                  </td>
                  <td className="w-3/5 border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.presupuestoAprobado,
                      (val) => setDraft({ ...draft, presupuestoAprobado: val }),
                      {
                        type: 'number',
                        placeholder: 'Valor en pesos sin signos',
                        ariaLabel: 'Eficiencia - Presupuesto aprobado',
                        testId: 'eficiencia-aprobado',
                      }
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">Dinero utilizado</td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.dineroUtilizado,
                      (val) => setDraft({ ...draft, dineroUtilizado: val }),
                      {
                        type: 'number',
                        placeholder: 'Valor utilizado sin signos',
                        ariaLabel: 'Eficiencia - Dinero utilizado',
                        testId: 'eficiencia-utilizado',
                      }
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">Resultado</td>
                  <td
                    data-testid="eficiencia-resultado"
                    className={`border border-slate-800 px-3 py-2 font-bold ${
                      indicadores.eficienciaValor !== null
                        ? 'text-slate-900'
                        : 'italic text-slate-500'
                    }`}
                  >
                    {indicadores.eficienciaTexto}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">Meta establecida</td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.eficienciaMetaEstablecida,
                      (val) => setDraft({ ...draft, eficienciaMetaEstablecida: val }),
                      {
                        placeholder: 'Meta de eficiencia presupuestal',
                        ariaLabel: 'Eficiencia - Meta establecida',
                      }
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold align-top">
                    Análisis del resultado
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrTextarea(
                      draft.eficienciaAnalisisResultado,
                      (val) => setDraft({ ...draft, eficienciaAnalisisResultado: val }),
                      'Análisis del resultado de eficiencia presupuestal...',
                      'Análisis del resultado de eficiencia',
                      3
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 4.3 EFECTIVIDAD */}
          <div className="space-y-2.5">
            <h5 className="text-sm font-bold text-slate-900">
              4.3. EFECTIVIDAD – ¿Las actividades aportaron al bienestar de los trabajadores?
            </h5>
            <p className="text-sm text-slate-800">
              Permite conocer la satisfacción de los trabajadores y su percepción sobre las
              actividades realizadas.
            </p>
            <p className="text-sm font-bold text-slate-900">
              Fórmula: Efectividad (%) = (Respuestas favorables / Total de respuestas válidas) × 100
            </p>
            <table className="w-full border-collapse border border-slate-800 text-sm">
              <tbody>
                <tr>
                  <td className="w-2/5 border border-slate-800 px-3 py-2 font-bold">
                    Total de respuestas válidas
                  </td>
                  <td className="w-3/5 border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.totalRespuestasValidas,
                      (val) => setDraft({ ...draft, totalRespuestasValidas: val }),
                      {
                        type: 'number',
                        placeholder: 'Número total de respuestas',
                        ariaLabel: 'Efectividad - Total de respuestas válidas',
                        testId: 'efectividad-total',
                      }
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">
                    Respuestas favorables
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.respuestasFavorables,
                      (val) => setDraft({ ...draft, respuestasFavorables: val }),
                      {
                        type: 'number',
                        placeholder: 'Número de respuestas favorables',
                        ariaLabel: 'Efectividad - Respuestas favorables',
                        testId: 'efectividad-favorables',
                      }
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">Resultado</td>
                  <td
                    data-testid="efectividad-resultado"
                    className={`border border-slate-800 px-3 py-2 font-bold ${
                      indicadores.efectividadValor !== null
                        ? 'text-slate-900'
                        : 'italic text-slate-500'
                    }`}
                  >
                    {indicadores.efectividadTexto}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">Meta establecida</td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrInput(
                      draft.efectividadMetaEstablecida,
                      (val) => setDraft({ ...draft, efectividadMetaEstablecida: val }),
                      {
                        placeholder: 'Meta de efectividad',
                        ariaLabel: 'Efectividad - Meta establecida',
                      }
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold align-top">
                    Análisis del resultado
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {renderReadOrTextarea(
                      draft.efectividadAnalisisResultado,
                      (val) => setDraft({ ...draft, efectividadAnalisisResultado: val }),
                      'Análisis del resultado de efectividad...',
                      'Análisis del resultado de efectividad',
                      3
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 5. CONSOLIDADO DE LOS INDICADORES */}
        <section className="space-y-2.5">
          <h4 className="text-base font-bold text-slate-900">
            5. CONSOLIDADO DE LOS INDICADORES
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-800 text-sm">
              <thead>
                <tr className="bg-slate-50">
                  <th className="w-1/4 border border-slate-800 px-3 py-2 text-left font-bold">
                    Indicador
                  </th>
                  <th className="w-1/2 border border-slate-800 px-3 py-2 text-left font-bold">
                    Aspecto evaluado
                  </th>
                  <th className="w-1/4 border border-slate-800 px-3 py-2 text-center font-bold">
                    Resultado
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">Eficacia</td>
                  <td className="border border-slate-800 px-3 py-2">
                    Cumplimiento de las actividades.
                  </td>
                  <td
                    data-testid="consolidado-eficacia"
                    className={`border border-slate-800 px-3 py-2 text-center font-bold ${
                      indicadores.eficaciaValor !== null ? 'text-slate-900' : 'italic text-slate-500'
                    }`}
                  >
                    {indicadores.eficaciaTexto}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">Eficiencia</td>
                  <td className="border border-slate-800 px-3 py-2">
                    Aprovechamiento de los recursos.
                  </td>
                  <td
                    data-testid="consolidado-eficiencia"
                    className={`border border-slate-800 px-3 py-2 text-center font-bold ${
                      indicadores.eficienciaValor !== null
                        ? 'text-slate-900'
                        : 'italic text-slate-500'
                    }`}
                  >
                    {indicadores.eficienciaTexto}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-bold">Efectividad</td>
                  <td className="border border-slate-800 px-3 py-2">
                    Aporte al bienestar de los trabajadores.
                  </td>
                  <td
                    data-testid="consolidado-efectividad"
                    className={`border border-slate-800 px-3 py-2 text-center font-bold ${
                      indicadores.efectividadValor !== null
                        ? 'text-slate-900'
                        : 'italic text-slate-500'
                    }`}
                  >
                    {indicadores.efectividadTexto}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 6. LOGROS ALCANZADOS */}
        <section className="space-y-2">
          <h4 className="text-base font-bold text-slate-900">6. LOGROS ALCANZADOS</h4>
          <div className="border border-slate-800 p-3.5">
            {renderReadOrTextarea(
              draft.logrosAlcanzados,
              (val) => setDraft({ ...draft, logrosAlcanzados: val }),
              'Espacio para describir los principales logros del Plan de Bienestar.',
              'Logros alcanzados'
            )}
          </div>
        </section>

        {/* 7. DIFICULTADES PRESENTADAS */}
        <section className="space-y-2">
          <h4 className="text-base font-bold text-slate-900">7. DIFICULTADES PRESENTADAS</h4>
          <div className="border border-slate-800 p-3.5">
            {renderReadOrTextarea(
              draft.dificultadesPresentadas,
              (val) => setDraft({ ...draft, dificultadesPresentadas: val }),
              'Espacio para registrar las dificultades que se presentaron durante el desarrollo de las actividades.',
              'Dificultades presentadas'
            )}
          </div>
        </section>

        {/* 8. ASPECTOS POR MEJORAR */}
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-base font-bold text-slate-900">8. ASPECTOS POR MEJORAR</h4>
            {isEditing && (
              <button
                type="button"
                data-piggy-ignore="true"
                onClick={handleAddMejoraRow}
                className="font-sans inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-bold text-[#0F294A] hover:bg-slate-100 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-[#D61F26]" />
                Agregar fila
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-800 text-sm">
              <thead>
                <tr className="bg-slate-50">
                  <th className="w-[30%] border border-slate-800 px-3 py-2 text-left font-bold">
                    Aspecto por mejorar
                  </th>
                  <th className="w-[34%] border border-slate-800 px-3 py-2 text-left font-bold">
                    Acción propuesta
                  </th>
                  <th className="w-[18%] border border-slate-800 px-3 py-2 text-left font-bold">
                    Responsable
                  </th>
                  <th className="w-[18%] border border-slate-800 px-3 py-2 text-center font-bold">
                    Fecha prevista
                  </th>
                  {isEditing && (
                    <th className="w-10 border border-slate-800 px-2 py-2 text-center font-bold">
                      ×
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {draft.aspectosMejorar.map((row) => (
                  <tr key={row.id}>
                    <td className="border border-slate-800 px-3 py-2">
                      {renderReadOrInput(
                        row.aspectoPorMejorar,
                        (val) => handleUpdateMejoraRow(row.id, 'aspectoPorMejorar', val),
                        { placeholder: 'Aspecto', ariaLabel: 'Aspecto por mejorar' }
                      )}
                    </td>
                    <td className="border border-slate-800 px-3 py-2">
                      {renderReadOrInput(
                        row.accionPropuesta,
                        (val) => handleUpdateMejoraRow(row.id, 'accionPropuesta', val),
                        { placeholder: 'Acción', ariaLabel: 'Acción propuesta' }
                      )}
                    </td>
                    <td className="border border-slate-800 px-3 py-2">
                      {renderReadOrInput(
                        row.responsable,
                        (val) => handleUpdateMejoraRow(row.id, 'responsable', val),
                        { placeholder: 'Gerente', ariaLabel: 'Responsable' }
                      )}
                    </td>
                    <td className="border border-slate-800 px-3 py-2">
                      {renderReadOrInput(
                        row.fechaPrevista,
                        (val) => handleUpdateMejoraRow(row.id, 'fechaPrevista', val),
                        {
                          type: isEditing ? 'date' : 'text',
                          placeholder: 'DD/MM/AAAA',
                          ariaLabel: 'Fecha prevista',
                          alignCenter: true,
                        }
                      )}
                    </td>
                    {isEditing && (
                      <td className="border border-slate-800 px-2 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveMejoraRow(row.id)}
                          disabled={draft.aspectosMejorar.length <= 1}
                          className="rounded p-1 text-slate-400 hover:text-[#D61F26] disabled:opacity-30 cursor-pointer"
                          aria-label="Eliminar fila"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 9. CONCLUSIONES */}
        <section className="space-y-2">
          <h4 className="text-base font-bold text-slate-900">9. CONCLUSIONES</h4>
          <div className="border border-slate-800 p-3.5">
            {renderReadOrTextarea(
              draft.conclusiones,
              (val) => setDraft({ ...draft, conclusiones: val }),
              'Espacio para presentar la valoración general del desarrollo del Plan de Bienestar.',
              'Conclusiones'
            )}
          </div>
        </section>

        {/* 10. SOPORTES Y EVIDENCIAS */}
        <section className="space-y-2">
          <h4 className="text-base font-bold text-slate-900">10. SOPORTES Y EVIDENCIAS</h4>
          <div className="border border-slate-800 p-3.5">
            {renderReadOrTextarea(
              draft.soportesEvidencias,
              (val) => setDraft({ ...draft, soportesEvidencias: val }),
              'Espacio para relacionar los informes de actividades, registros de asistencia, encuestas, fotografías y soportes presupuestales.',
              'Soportes y evidencias'
            )}
          </div>
        </section>

        {/* 11. FIRMA DEL RESPONSABLE */}
        <section className="space-y-3 pt-2">
          <h4 className="text-base font-bold text-slate-900">11. FIRMA DEL RESPONSABLE</h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
            <div className="flex items-center gap-2">
              <span className="font-bold shrink-0">Nombre:</span>
              {isEditing ? (
                <input
                  type="text"
                  value={draft.firmaNombre}
                  onChange={(e) => setDraft({ ...draft, firmaNombre: e.target.value })}
                  placeholder="Nombre de la Gerente"
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-sm text-slate-900"
                />
              ) : (
                <span className="border-b border-slate-700 min-w-[210px] inline-block pb-0.5">
                  {draft.firmaNombre || '\u00A0'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold shrink-0">Cargo:</span>
              <span>{draft.firmaCargo || 'Gerente'}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold shrink-0">Firma:</span>
              {isEditing ? (
                <input
                  type="text"
                  value={draft.firmaConstancia}
                  onChange={(e) => setDraft({ ...draft, firmaConstancia: e.target.value })}
                  placeholder="Firma o constancia"
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-sm text-slate-900"
                />
              ) : (
                <span className="border-b border-slate-700 min-w-[210px] inline-block pb-0.5">
                  {draft.firmaConstancia || '\u00A0'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold shrink-0">Fecha:</span>
              {isEditing ? (
                <input
                  type="date"
                  value={draft.firmaFecha}
                  onChange={(e) => setDraft({ ...draft, firmaFecha: e.target.value })}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-sm text-slate-900"
                />
              ) : (
                <span className="border-b border-slate-700 min-w-[210px] inline-block pb-0.5">
                  {draft.firmaFecha || '\u00A0'}
                </span>
              )}
            </div>
          </div>
        </section>
      </article>

      <ConfirmModal
        open={confirmResetOpen}
        title="Restablecer modelo completamente en blanco"
        description="¿Deseas limpiar todos los campos diligenciados y dejar nuevamente en blanco el Modelo de Informe Final del Plan de Bienestar Social Laboral?"
        confirmLabel="Sí, dejar en blanco"
        onConfirm={() => {
          resetInformeFinalPlan();
          setIsEditing(false);
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
