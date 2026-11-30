import { useEffect, useRef, useState } from 'react';
import {
  Pencil,
  Check,
  X,
  Plus,
  Trash2,
  FileText,
  FileDown,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  UserCheck,
} from 'lucide-react';
import { useBienestar } from '../../context/BienestarContext';
import { ManualSubSectionId } from '../../types/bienestar';
import { NormogramaManager } from '../manual/NormogramaManager';
import { TerminologiaManager } from '../manual/TerminologiaManager';
import { ResponsablesPlanSection } from './ResponsablesPlanSection';
import { FlujogramaSection } from './FlujogramaSection';
import { MatrizDetalladaSection } from './MatrizDetalladaSection';
import { PlanSubTab } from './ProgramasBienestarSection';
import { ConfirmModal } from '../ui/ConfirmModal';
import { ChipSvg } from '../ui/ChipGraphics';
import { InstitutionalQualityBox } from '../ui/InstitutionalQualityBox';
import {
  buildWordFilename,
  generateManualWordBlob,
} from '../../utils/wordManualGenerator';

interface ManualSectionProps {
  activeSubTab: ManualSubSectionId;
  onChangeSubTab: (tab: ManualSubSectionId) => void;
  onNavigateToProgramas?: (tab?: PlanSubTab) => void;
}

const SUB_TABS: Array<{ id: ManualSubSectionId; label: string }> = [
  { id: 'introduccion', label: '1. Introducción' },
  { id: 'objetivos', label: '2. Objetivos' },
  { id: 'responsables', label: '3. Responsables' },
  { id: 'alcance', label: '4. Alcance' },
  { id: 'justificacion', label: '5. Justificación' },
  { id: 'normograma', label: '6. Normograma' },
  { id: 'flujograma', label: '7. Flujograma' },
  { id: 'matriz', label: '8. Matriz detallada' },
  { id: 'terminologia', label: '9. Terminología' },
];

type EditableManualTextField = 'introduccion' | 'objetivoGeneral' | 'justificacion' | 'alcance';

export function ManualSection({
  activeSubTab,
  onChangeSubTab,
  onNavigateToProgramas,
}: ManualSectionProps) {
  const {
    state,
    updatePortada,
    updateManualField,
    addObjetivoEspecifico,
    updateObjetivoEspecifico,
    deleteObjetivoEspecifico,
    hasPendingWordSync,
    syncWordDocument,
    notify,
  } = useBienestar();

  const [downloadingWord, setDownloadingWord] = useState(false);

  // Encabezado documental del manual (con guardado automático en vivo)
  const [editingHeaderMeta, setEditingHeaderMeta] = useState(false);
  const [headerMetaForm, setHeaderMetaForm] = useState(state.manual.portada);
  const headerMetaOriginalRef = useRef(state.manual.portada);

  useEffect(() => {
    if (!editingHeaderMeta) {
      setHeaderMetaForm(state.manual.portada);
    }
  }, [state.manual.portada, editingHeaderMeta]);

  useEffect(() => {
    if (!editingHeaderMeta) return;
    if (
      !headerMetaForm.empresa.trim() ||
      !headerMetaForm.nombreDocumento.trim() ||
      !headerMetaForm.areaResponsable.trim()
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      updatePortada(headerMetaForm, { silent: true });
    }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headerMetaForm, editingHeaderMeta]);

  const handleDownloadWord = async () => {
    if (downloadingWord) return;
    setDownloadingWord(true);
    try {
      if (hasPendingWordSync) {
        syncWordDocument(true);
      }
      const blob = await generateManualWordBlob(state);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = buildWordFilename(state);
      anchor.click();
      URL.revokeObjectURL(url);
      notify(
        'Manual de Procedimiento completo (.docx) descargado con los 9 apartados: Introducción, Objetivos, Responsables, Alcance, Justificación, Normograma, Flujograma, Matriz Detallada y Terminología.'
      );
    } catch {
      notify('No fue posible generar el archivo Word. Inténtalo nuevamente.', 'warning');
    } finally {
      setDownloadingWord(false);
    }
  };

  const formattedSyncDate = (() => {
    const raw = state.wordSync?.lastSyncedAt || state.lastUpdated;
    try {
      return new Intl.DateTimeFormat('es-CO', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(raw));
    } catch {
      return state.manual.portada.fechaActualizacion;
    }
  })();

  // Edición de secciones de texto (introducción, objetivo general, justificación, alcance) con autoguardado
  const [editingTextTab, setEditingTextTab] = useState<EditableManualTextField | null>(null);
  const [textDraft, setTextDraft] = useState('');
  const textOriginalRef = useRef('');

  // Edición de objetivos específicos y responsables con autoguardado
  const [newObjText, setNewObjText] = useState('');
  const [newObjResp, setNewObjResp] = useState('Gerente');
  const [newObjFunc, setNewObjFunc] = useState('');
  const [editingObjId, setEditingObjId] = useState<string | null>(null);
  const [editingObjText, setEditingObjText] = useState('');
  const [editingObjResp, setEditingObjResp] = useState('Gerente');
  const [editingObjFunc, setEditingObjFunc] = useState('');
  const objOriginalRef = useRef<{ texto: string; resp: string; func: string }>({
    texto: '',
    resp: 'Gerente',
    func: '',
  });
  const [objGenRespDraft, setObjGenRespDraft] = useState(
    state.manual.objetivoGeneralResponsable || 'Gerente'
  );
  const [objGenFuncDraft, setObjGenFuncDraft] = useState(
    state.manual.objetivoGeneralFuncion || ''
  );
  const [deleteObjId, setDeleteObjId] = useState<string | null>(null);

  useEffect(() => {
    if (!editingTextTab) return;
    if (!textDraft.trim()) return;
    const timer = window.setTimeout(() => {
      updateManualField(editingTextTab, textDraft.trim(), { silent: true });
    }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textDraft, editingTextTab]);

  useEffect(() => {
    if (!editingObjId) return;
    if (!editingObjText.trim()) return;
    const timer = window.setTimeout(() => {
      updateObjetivoEspecifico(
        editingObjId,
        editingObjText.trim(),
        { silent: true },
        editingObjResp.trim() || 'Gerente',
        editingObjFunc.trim()
      );
    }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingObjText, editingObjResp, editingObjFunc, editingObjId]);

  const openTextEditor = (field: EditableManualTextField) => {
    const current = state.manual[field];
    textOriginalRef.current = current;
    setTextDraft(current);
    if (field === 'objetivoGeneral') {
      setObjGenRespDraft(state.manual.objetivoGeneralResponsable || 'Gerente');
      setObjGenFuncDraft(state.manual.objetivoGeneralFuncion || '');
    }
    setEditingTextTab(field);
  };

  const cancelTextEditor = () => {
    if (editingTextTab) {
      updateManualField(editingTextTab, textOriginalRef.current, { silent: true });
    }
    setEditingTextTab(null);
  };

  const saveTextEditor = (field: EditableManualTextField) => {
    if (!textDraft.trim()) return;
    updateManualField(field, textDraft.trim());
    if (field === 'objetivoGeneral') {
      updateManualField(
        'objetivoGeneralResponsable',
        objGenRespDraft.trim() || 'Gerente',
        { silent: true }
      );
      updateManualField('objetivoGeneralFuncion', objGenFuncDraft.trim(), { silent: true });
    }
    setEditingTextTab(null);
  };

  const renderEditableProseCard = (
    field: 'introduccion' | 'justificacion' | 'alcance',
    title: string,
    subtitle: string,
    tone: 'red' | 'navy' | 'yellow'
  ) => {
    const isEditing = editingTextTab === field;
    const toneHeader =
      tone === 'red'
        ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#D61F26]'
        : tone === 'yellow'
          ? 'border-[#FDE047] bg-[#FFFBEB] text-[#0F294A]'
          : 'border-[#0F294A]/15 bg-[#EFF6FF] text-[#0F294A]';

    return (
      <div
        data-submodule-surface="true"
        data-piggy-context={`manual:${field}`}
        className="rounded-xl border border-slate-200 bg-white overflow-hidden"
      >
        <div
          className={`flex flex-col gap-3 border-b px-6 py-4 sm:flex-row sm:items-center sm:justify-between ${toneHeader}`}
        >
          <div>
            <h2 className="text-lg font-bold">{title}</h2>
            <p className="text-xs opacity-80">{subtitle}</p>
          </div>
          {!isEditing && (
            <button
              type="button"
              onClick={() => openTextEditor(field)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F294A]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F294A] transition-all duration-150 hover:border-[#D61F26] hover:text-[#D61F26] whitespace-nowrap shrink-0"
            >
              <Pencil className="h-3.5 w-3.5" />
              Editar contenido
            </button>
          )}
        </div>

        <div className="p-6">
          {isEditing ? (
            <div className="space-y-4">
              <textarea
                rows={8}
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-[#0F294A] focus:border-[#0F294A] focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] font-medium text-slate-500">
                  Los cambios se guardan automáticamente mientras editas.
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={cancelTextEditor}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0F294A] hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <X className="h-4 w-4" />
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => saveTextEditor(field)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D61F26] border-b-2 border-[#FACC15] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B3161C] whitespace-nowrap shrink-0"
                  >
                    <Check className="h-4 w-4" />
                    Guardar cambios
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-4xl whitespace-pre-line text-base leading-relaxed text-slate-700">
              {state.manual[field]}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Encabezado general de identificación documental del Manual */}
      <section data-module-surface="true" className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-5 sm:p-6">
        {editingHeaderMeta ? (
          <form
            data-submodule-surface="true"
            data-piggy-priority="form"
            data-piggy-context="manual:edit-quality-box"
            onSubmit={(e) => {
              e.preventDefault();
              updatePortada(headerMetaForm);
              setEditingHeaderMeta(false);
            }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#FCA5A5] pb-3">
              <h2 className="text-sm font-bold text-[#D61F26]">
                Editar identificación documental del Manual
              </h2>
              <button
                type="button"
                onClick={() => {
                  updatePortada(headerMetaOriginalRef.current, { silent: true });
                  setHeaderMetaForm(headerMetaOriginalRef.current);
                  setEditingHeaderMeta(false);
                }}
                className="rounded p-1 text-[#D61F26]/70 hover:text-[#D61F26]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0F294A]">Empresa</label>
                <input
                  type="text"
                  required
                  value={headerMetaForm.empresa}
                  onChange={(e) =>
                    setHeaderMetaForm({ ...headerMetaForm, empresa: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#0F294A]">
                  Nombre del documento
                </label>
                <input
                  type="text"
                  required
                  value={headerMetaForm.nombreDocumento}
                  onChange={(e) =>
                    setHeaderMetaForm({ ...headerMetaForm, nombreDocumento: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0F294A]">
                  Área responsable
                </label>
                <input
                  type="text"
                  required
                  value={headerMetaForm.areaResponsable}
                  onChange={(e) =>
                    setHeaderMetaForm({ ...headerMetaForm, areaResponsable: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0F294A]">Código</label>
                <input
                  type="text"
                  value={headerMetaForm.codigoDocumental}
                  onChange={(e) =>
                    setHeaderMetaForm({ ...headerMetaForm, codigoDocumental: e.target.value })
                  }
                  placeholder="Pendiente de asignación"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0F294A]">Versión</label>
                <input
                  type="text"
                  value={headerMetaForm.version}
                  onChange={(e) =>
                    setHeaderMetaForm({ ...headerMetaForm, version: e.target.value })
                  }
                  placeholder="Pendiente de asignación"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0F294A]">
                  Fecha de actualización
                </label>
                <input
                  type="text"
                  value={headerMetaForm.fechaActualizacion}
                  onChange={(e) =>
                    setHeaderMetaForm({ ...headerMetaForm, fechaActualizacion: e.target.value })
                  }
                  placeholder="Pendiente de asignación"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0F294A]">
                  Elaborado por
                </label>
                <input
                  type="text"
                  value={headerMetaForm.elaboradoPor || ''}
                  onChange={(e) =>
                    setHeaderMetaForm({ ...headerMetaForm, elaboradoPor: e.target.value })
                  }
                  placeholder="Cargo o responsable"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0F294A]">
                  Revisado por
                </label>
                <input
                  type="text"
                  value={headerMetaForm.revisadoPor || ''}
                  onChange={(e) =>
                    setHeaderMetaForm({ ...headerMetaForm, revisadoPor: e.target.value })
                  }
                  placeholder="Cargo o responsable"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#0F294A]">
                  Aprobado por
                </label>
                <input
                  type="text"
                  value={headerMetaForm.aprobadoPor || ''}
                  onChange={(e) =>
                    setHeaderMetaForm({ ...headerMetaForm, aprobadoPor: e.target.value })
                  }
                  placeholder="Cargo o responsable de aprobación"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  updatePortada(headerMetaOriginalRef.current, { silent: true });
                  setHeaderMetaForm(headerMetaOriginalRef.current);
                  setEditingHeaderMeta(false);
                }}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F294A]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#D61F26] border-b-2 border-[#FACC15] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B3161C]"
              >
                Guardar encabezado
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#FACC15] bg-[#FEF9C3] text-[#D61F26]">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#D61F26]">
                    <span>{state.manual.portada.empresa}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#0F294A]">{state.manual.portada.areaResponsable}</span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2">
                    <h1 className="text-lg font-extrabold text-[#0F294A] sm:text-xl">
                      {state.manual.portada.nombreDocumento}
                    </h1>
                    <ChipSvg variant="ondulada" className="hidden sm:block h-6 w-6 shrink-0" />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600 font-mono tabular-nums">
                    <span>Código: {state.manual.portada.codigoDocumental}</span>
                    <span aria-hidden="true">·</span>
                    <span>Versión: {state.manual.portada.version}</span>
                    <span aria-hidden="true">·</span>
                    <span>Actualización: {state.manual.portada.fechaActualizacion}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  data-piggy-ignore="true"
                  onClick={handleDownloadWord}
                  disabled={downloadingWord}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] border-b-2 border-[#FACC15] px-4 py-2.5 text-xs font-bold tracking-wide text-white shadow-xs transition-all duration-150 hover:bg-[#D61F26] hover:-translate-y-0.5 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileDown className="h-4 w-4 text-[#FACC15]" />
                  {downloadingWord
                    ? 'GENERANDO MANUAL COMPLETO...'
                    : 'DESCARGAR MANUAL COMPLETO EN WORD'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    headerMetaOriginalRef.current = state.manual.portada;
                    setHeaderMetaForm(state.manual.portada);
                    setEditingHeaderMeta(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#FACC15] bg-[#FEF9C3] px-3.5 py-2.5 text-xs font-semibold text-[#0F294A] transition-all duration-150 hover:bg-[#FDE047] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5 text-[#D61F26]" />
                  Editar caja de calidad
                </button>
              </div>
            </div>

            {/* Caja de Calidad institucional unificada */}
            <InstitutionalQualityBox
              empresa={state.manual.portada.empresa}
              tituloDocumento={state.manual.portada.nombreDocumento}
              codigo={state.manual.portada.codigoDocumental}
              version={state.manual.portada.version}
              fecha={state.manual.portada.fechaActualizacion}
            />

            {/* Control de elaboración, aprobaciones y sincronización Word */}
            <div className="grid grid-cols-1 gap-3 border-t border-[#FCA5A5]/60 pt-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5">
                <p className="text-[11px] font-semibold text-slate-500">Elaborado / Revisado / Aprobado</p>
                <p className="mt-0.5 text-xs font-semibold text-[#0F294A] truncate">
                  {state.manual.portada.elaboradoPor || 'Pendiente de asignación'} ·{' '}
                  {state.manual.portada.revisadoPor || 'Pendiente de asignación'} ·{' '}
                  {state.manual.portada.aprobadoPor || 'Pendiente de asignación'}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5">
                <p className="text-[11px] font-semibold text-slate-500">Contenido del manual</p>
                <p className="mt-0.5 font-mono text-xs font-bold text-[#0F294A] tabular-nums">
                  9 apartados · {state.proceso.length} etapas · {state.normograma.length} normas
                </p>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5">
                <p className="text-[11px] font-semibold text-slate-500">Última sincronización Word</p>
                <p className="mt-0.5 text-xs font-semibold text-[#0F294A] tabular-nums">
                  {formattedSyncDate}
                </p>
              </div>
              <div
                className={`flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 ${
                  hasPendingWordSync
                    ? 'border-[#FACC15] bg-[#FEF9C3] text-[#0F294A]'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {hasPendingWordSync ? (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#D61F26]" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold truncate">
                      {hasPendingWordSync
                        ? 'Cambios pendientes de sincronización'
                        : 'Word sincronizado'}
                    </p>
                    <p className="text-[10px] opacity-80 truncate">
                      {hasPendingWordSync
                        ? 'Se actualizará antes de descargar'
                        : 'Documento único APA 7ª ed. listo'}
                    </p>
                  </div>
                </div>
                {hasPendingWordSync && (
                  <button
                    type="button"
                    onClick={() => syncWordDocument(false)}
                    className="inline-flex items-center gap-1 rounded-md bg-[#D61F26] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#B3161C] whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Sincronizar
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Navegación interna del Manual: 9 apartados ordenados sin saturar */}
      <nav
        aria-label="Navegación interna del Manual de Bienestar"
        className="rounded-xl border border-slate-200 bg-white p-2 shadow-2xs"
      >
        <div
          className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9"
          role="tablist"
          aria-label="Apartados del Manual"
        >
          {SUB_TABS.map((tab) => {
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-piggy-submodule="true"
                onClick={() => {
                  onChangeSubTab(tab.id);
                  setEditingTextTab(null);
                }}
                className={`rounded-lg px-2.5 py-2 text-center text-xs font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#D61F26] text-white border-b-2 border-[#FACC15] shadow-2xs'
                    : 'bg-slate-50/70 text-[#0F294A] hover:bg-[#FEF9C3] hover:text-[#0F294A]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Contenido del subapartado activo con margen superior limpio para el acompañante */}
      <div className="pt-14 sm:pt-18">
        {/* 1. Introducción */}
        {activeSubTab === 'introduccion' &&
          renderEditableProseCard(
            'introduccion',
            'Introducción',
            'Propósito general y lineamientos de participación, integración, reconocimiento y acompañamiento',
            'navy'
          )}

        {/* 2. Objetivos (Objetivo general + Objetivos específicos unificados) */}
        {activeSubTab === 'objetivos' && (
          <div className="space-y-6">
            {/* Bloque A: Objetivo general */}
            <section
              data-submodule-surface="true"
              data-piggy-context="manual:objetivos"
              className="rounded-xl border border-slate-200 bg-white overflow-hidden"
            >
            <div className="flex flex-col gap-3 border-b border-[#FCA5A5] bg-[#FEF2F2] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#D61F26]">Objetivo general</h2>
                <p className="text-xs text-[#0F294A]/75">
                  Propósito rector de los programas de bienestar social laboral en Frikaz S.A.S.
                </p>
              </div>
              {editingTextTab !== 'objetivoGeneral' && (
                <button
                  type="button"
                  onClick={() => openTextEditor('objetivoGeneral')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F294A]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F294A] transition-colors hover:border-[#D61F26] hover:text-[#D61F26] whitespace-nowrap shrink-0"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar objetivo general
                </button>
              )}
            </div>

            <div className="p-6">
              {editingTextTab === 'objetivoGeneral' ? (
                <div className="space-y-4">
                  <textarea
                    rows={4}
                    value={textDraft}
                    onChange={(e) => setTextDraft(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-[#0F294A] focus:border-[#0F294A] focus:outline-none"
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#0F294A]">
                        Responsable del objetivo
                      </label>
                      <input
                        type="text"
                        value={objGenRespDraft}
                        onChange={(e) => setObjGenRespDraft(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F294A]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#0F294A]">
                        Función breve del responsable
                      </label>
                      <input
                        type="text"
                        value={objGenFuncDraft}
                        onChange={(e) => setObjGenFuncDraft(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F294A]"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={cancelTextEditor}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0F294A] hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <X className="h-4 w-4" />
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => saveTextEditor('objetivoGeneral')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#D61F26] border-b-2 border-[#FACC15] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B3161C] whitespace-nowrap shrink-0"
                    >
                      <Check className="h-4 w-4" />
                      Guardar objetivo general
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="max-w-4xl whitespace-pre-line text-base leading-relaxed text-slate-700">
                    {state.manual.objetivoGeneral}
                  </p>
                  <div className="rounded-xl border border-[#FDE047] bg-[#FFFBEB] p-3.5 text-xs text-[#0F294A] space-y-1">
                    <p className="flex items-center gap-1.5 font-extrabold">
                      <UserCheck className="h-4 w-4 text-[#D61F26]" />
                      Responsable: {state.manual.objetivoGeneralResponsable || 'Gerente'}
                    </p>
                    {state.manual.objetivoGeneralFuncion && (
                      <p className="leading-relaxed text-slate-700">
                        <strong className="text-[#0F294A]">Función de la Gerente:</strong>{' '}
                        {state.manual.objetivoGeneralFuncion}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Bloque B: Objetivos específicos */}
          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-[#0F294A]/15 bg-[#EFF6FF] px-6 py-4">
              <h2 className="text-lg font-bold text-[#0F294A]">Objetivos específicos</h2>
              <p className="text-xs text-[#0F294A]/75">
                Cada objetivo específico conserva su propósito en Frikaz S.A.S. e indica el cargo
                responsable y su función operativa
              </p>
            </div>

            <div className="p-6 space-y-6">
              <div className="space-y-3">
                {state.manual.objetivosEspecificos.map((obj, idx) => {
                  const isEditing = editingObjId === obj.id;
                  return (
                    <div
                      key={obj.id}
                      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      {isEditing ? (
                        <div className="flex-1 space-y-3">
                          <textarea
                            rows={2}
                            value={editingObjText}
                            onChange={(e) => setEditingObjText(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F294A]"
                          />
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-[#0F294A]">
                                Responsable
                              </label>
                              <input
                                type="text"
                                value={editingObjResp}
                                onChange={(e) => setEditingObjResp(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-[#0F294A]"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="mb-1 block text-[11px] font-semibold text-[#0F294A]">
                                Función breve del responsable
                              </label>
                              <input
                                type="text"
                                value={editingObjFunc}
                                onChange={(e) => setEditingObjFunc(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-[#0F294A]"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                updateObjetivoEspecifico(
                                  obj.id,
                                  objOriginalRef.current.texto,
                                  { silent: true },
                                  objOriginalRef.current.resp,
                                  objOriginalRef.current.func
                                );
                                setEditingObjId(null);
                              }}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F294A]"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingObjText.trim()) {
                                  updateObjetivoEspecifico(
                                    obj.id,
                                    editingObjText.trim(),
                                    undefined,
                                    editingObjResp.trim() || 'Gerente',
                                    editingObjFunc.trim()
                                  );
                                  setEditingObjId(null);
                                }
                              }}
                              className="rounded-lg bg-[#D61F26] border-b-2 border-[#FACC15] px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              Guardar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start gap-3 flex-1">
                            <span className="mt-0.5 font-mono text-sm font-bold text-[#D61F26] tabular-nums">
                              {idx + 1}.
                            </span>
                            <div className="space-y-2 flex-1">
                              <p className="text-sm leading-relaxed text-slate-700">{obj.texto}</p>
                              <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
                                <span className="inline-flex items-center gap-1.5 font-bold text-[#0F294A]">
                                  <UserCheck className="h-3.5 w-3.5 text-[#D61F26]" />
                                  Responsable: {obj.responsable || 'Gerente'}
                                </span>
                                {obj.funcionResponsable && (
                                  <p className="mt-0.5 text-slate-600 leading-relaxed">
                                    <strong className="text-[#0F294A]">Función:</strong>{' '}
                                    {obj.funcionResponsable}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0 self-end sm:self-start">
                            <button
                              type="button"
                              onClick={() => {
                                objOriginalRef.current = {
                                  texto: obj.texto,
                                  resp: obj.responsable || 'Gerente',
                                  func: obj.funcionResponsable || '',
                                };
                                setEditingObjId(obj.id);
                                setEditingObjText(obj.texto);
                                setEditingObjResp(obj.responsable || 'Gerente');
                                setEditingObjFunc(obj.funcionResponsable || '');
                              }}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-[#FEF9C3] hover:text-[#0F294A]"
                              title="Editar objetivo específico"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteObjId(obj.id)}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-[#FEE2E2] hover:text-[#D61F26]"
                              title="Eliminar objetivo específico"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newObjText.trim()) return;
                  addObjetivoEspecifico(
                    newObjText.trim(),
                    newObjResp.trim() || 'Gerente',
                    newObjFunc.trim() ||
                      'Coordinar, ejecutar y verificar el cumplimiento del objetivo en Frikaz S.A.S.'
                  );
                  setNewObjText('');
                  setNewObjResp('Gerente');
                  setNewObjFunc('');
                }}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
              >
                <label className="block text-xs font-semibold text-[#0F294A]">
                  Agregar nuevo objetivo específico
                </label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={newObjText}
                    onChange={(e) => setNewObjText(e.target.value)}
                    placeholder="Describe el nuevo objetivo específico..."
                    className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F294A] focus:border-[#0F294A] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newObjResp}
                    onChange={(e) => setNewObjResp(e.target.value)}
                    placeholder="Cargo responsable (Ej. Gerente)"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F294A] focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    value={newObjFunc}
                    onChange={(e) => setNewObjFunc(e.target.value)}
                    placeholder="Función breve del responsable para este objetivo..."
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F294A] focus:border-[#0F294A] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#D61F26] border-b-2 border-[#FACC15] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B3161C] whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-4 w-4 text-[#FACC15]" />
                    Agregar objetivo
                  </button>
                </div>
              </form>
            </div>

            <ConfirmModal
              open={Boolean(deleteObjId)}
              title="Eliminar objetivo específico"
              description="¿Deseas eliminar este objetivo específico del Manual de Bienestar Social Laboral?"
              onConfirm={() => {
                if (deleteObjId) deleteObjetivoEspecifico(deleteObjId);
                setDeleteObjId(null);
              }}
              onCancel={() => setDeleteObjId(null)}
            />
          </section>
        </div>
      )}

        {/* 3. Responsables del Plan de Bienestar */}
        {activeSubTab === 'responsables' && (
          <ResponsablesPlanSection
            embedded
            onOpenManualTab={(tab) => onChangeSubTab(tab)}
            onNavigateToProgramas={onNavigateToProgramas}
          />
        )}

        {/* 4. Alcance */}
        {activeSubTab === 'alcance' &&
          renderEditableProseCard(
            'alcance',
            'Alcance',
            'Cobertura sobre colaboradores administrativos, operativos, logísticos y áreas de intervención',
            'navy'
          )}

        {/* 5. Justificación */}
        {activeSubTab === 'justificacion' &&
          renderEditableProseCard(
            'justificacion',
            'Justificación',
            'Importancia estratégica del bienestar, motivación, relaciones interpersonales e integración',
            'yellow'
          )}

        {/* 6. Normograma */}
        {activeSubTab === 'normograma' && <NormogramaManager />}

        {/* 7. Flujograma del Plan de Bienestar */}
        {activeSubTab === 'flujograma' && (
          <FlujogramaSection embedded onOpenMatriz={() => onChangeSubTab('matriz')} />
        )}

        {/* 8. Matriz Detallada del Plan de Bienestar */}
        {activeSubTab === 'matriz' && (
          <MatrizDetalladaSection
            embedded
            onOpenFlowchart={() => onChangeSubTab('flujograma')}
          />
        )}

        {/* 9. Terminología */}
        {activeSubTab === 'terminologia' && <TerminologiaManager />}
      </div>
    </div>
  );
}
