import { useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Camera,
  Check,
  Download,
  Eye,
  FileCheck2,
  FilePlus2,
  FileText,
  ImagePlus,
  Loader2,
  Maximize2,
  Pencil,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useBienestar } from '../../context/BienestarContext';
import {
  EvidenciaFotograficaActividad,
  InformeResultadoActividad,
  ProgramaBienestar,
} from '../../types/bienestar';
import { generateInformeActividadWordBlob } from '../../utils/wordFormatsGenerator';
import { ConfirmModal } from '../ui/ConfirmModal';

interface ActividadInformesYEvidenciasProps {
  actividad: ProgramaBienestar;
}

interface InformeDraft {
  fechaRealizacion: string;
  horaInicio: string;
  horaFin: string;
  lugarRealizacion: string;
  responsable: string;
  objetivoActividad: string;
  descripcionDesarrollo: string;
  numeroConvocados: string;
  numeroParticipantes: string;
  resultadosObtenidos: string;
  nivelCumplimientoObjetivo: string;
  dificultadesPresentadas: string;
  observacionesMejora: string;
  conclusiones: string;
  aprobacionGerenteNombre: string;
  aprobacionGerenteCargo: string;
  aprobacionFecha: string;
  firmaGerente: string;
}

const COMPLIANCE_OPTIONS = [
  'Cumplido totalmente (100%)',
  'Cumplido satisfactoriamente',
  'Cumplido parcialmente',
  'En proceso de cumplimiento',
  'No cumplido / Reprogramado',
];

function createEmptyDraft(actividad: ProgramaBienestar): InformeDraft {
  return {
    fechaRealizacion: '',
    horaInicio: '',
    horaFin: '',
    lugarRealizacion: '',
    responsable: actividad.responsable || 'Gerente',
    objetivoActividad: actividad.objetivo,
    descripcionDesarrollo: '',
    numeroConvocados: '',
    numeroParticipantes: '',
    resultadosObtenidos: '',
    nivelCumplimientoObjetivo: '',
    dificultadesPresentadas: '',
    observacionesMejora: '',
    conclusiones: '',
    aprobacionGerenteNombre: '',
    aprobacionGerenteCargo: 'Gerente — Frikaz S.A.S.',
    aprobacionFecha: '',
    firmaGerente: '',
  };
}

function draftFromInforme(informe: InformeResultadoActividad): InformeDraft {
  return {
    fechaRealizacion: informe.fechaRealizacion || '',
    horaInicio: informe.horaInicio || '',
    horaFin: informe.horaFin || '',
    lugarRealizacion: informe.lugarRealizacion || '',
    responsable: informe.responsable || 'Gerente',
    objetivoActividad: informe.objetivoActividad || '',
    descripcionDesarrollo: informe.descripcionDesarrollo || '',
    numeroConvocados:
      informe.numeroConvocados === null || informe.numeroConvocados === undefined
        ? ''
        : String(informe.numeroConvocados),
    numeroParticipantes:
      informe.numeroParticipantes === null || informe.numeroParticipantes === undefined
        ? ''
        : String(informe.numeroParticipantes),
    resultadosObtenidos: informe.resultadosObtenidos || '',
    nivelCumplimientoObjetivo: informe.nivelCumplimientoObjetivo || '',
    dificultadesPresentadas: informe.dificultadesPresentadas || '',
    observacionesMejora: informe.observacionesMejora || '',
    conclusiones: informe.conclusiones || '',
    aprobacionGerenteNombre: informe.aprobacionGerenteNombre || '',
    aprobacionGerenteCargo: informe.aprobacionGerenteCargo || 'Gerente — Frikaz S.A.S.',
    aprobacionFecha: informe.aprobacionFecha || '',
    firmaGerente: informe.firmaGerente || '',
  };
}

function formatDateTimeCo(iso?: string): string {
  if (!iso) return 'Sin fecha';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-CO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isSupportedImageFile(file: File): 'image/jpeg' | 'image/png' | null {
  const mime = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();
  if (mime === 'image/jpeg' || mime === 'image/jpg' || /\.jpe?g$/i.test(name)) {
    return 'image/jpeg';
  }
  if (mime === 'image/png' || /\.png$/i.test(name)) {
    return 'image/png';
  }
  return null;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        resolve(reader.result);
      } else {
        reject(new Error('No fue posible leer la imagen seleccionada.'));
      }
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo de imagen.'));
    reader.readAsDataURL(file);
  });
}

async function optimizeImageDataUrl(
  rawDataUrl: string,
  targetMime: 'image/jpeg' | 'image/png'
): Promise<string> {
  if (typeof Image === 'undefined' || typeof document === 'undefined') {
    return rawDataUrl;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const MAX_DIM = 1600;
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h) {
        resolve(rawDataUrl);
        return;
      }
      const needsResize = w > MAX_DIM || h > MAX_DIM;
      const needsCompress = rawDataUrl.length > 900_000;
      if (!needsResize && !needsCompress) {
        resolve(rawDataUrl);
        return;
      }
      const scale = needsResize ? Math.min(MAX_DIM / w, MAX_DIM / h) : 1;
      const targetW = Math.max(1, Math.round(w * scale));
      const targetH = Math.max(1, Math.round(h * scale));
      try {
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const out =
          targetMime === 'image/jpeg'
            ? canvas.toDataURL('image/jpeg', 0.85)
            : canvas.toDataURL('image/png');
        resolve(out && out.length < rawDataUrl.length ? out : rawDataUrl);
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function ActividadInformesYEvidencias({
  actividad,
}: ActividadInformesYEvidenciasProps) {
  const {
    state,
    notify,
    addInformeActividad,
    updateInformeActividad,
    deleteInformeActividad,
    addEvidenciasActividad,
    updateEvidenciaActividad,
    deleteEvidenciaActividad,
  } = useBienestar();

  const empresa = state.planGeneral.empresa || 'Frikaz S.A.S.';
  const anio = state.planGeneral.vigenciaAnual || '2027';

  // Informes de resultados estrictamente asociados a esta actividad
  const informesActividad = useMemo(
    () =>
      (state.informesActividad || [])
        .filter((i) => i.actividadId === actividad.id)
        .sort((a, b) => (b.numeroEjecucion || 0) - (a.numeroEjecucion || 0)),
    [state.informesActividad, actividad.id]
  );

  // Evidencias fotográficas estrictamente asociadas a esta actividad
  const evidenciasActividad = useMemo(
    () =>
      (state.evidenciasActividad || [])
        .filter((ev) => ev.actividadId === actividad.id)
        .sort((a, b) => Date.parse(b.fechaCarga || '') - Date.parse(a.fechaCarga || '')),
    [state.evidenciasActividad, actividad.id]
  );

  // Estado del formulario digital de Informe
  const [formOpen, setFormOpen] = useState(false);
  const [editingInforme, setEditingInforme] = useState<InformeResultadoActividad | null>(null);
  const [draft, setDraft] = useState<InformeDraft>(() => createEmptyDraft(actividad));
  const [detailInforme, setDetailInforme] = useState<InformeResultadoActividad | null>(null);
  const [pendingDeleteInforme, setPendingDeleteInforme] =
    useState<InformeResultadoActividad | null>(null);
  const [downloadingWordId, setDownloadingWordId] = useState<string | null>(null);

  // Estado de Evidencias Fotográficas
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadInformeId, setUploadInformeId] = useState<string>('');
  const [uploadFechaEjecucion, setUploadFechaEjecucion] = useState<string>('');
  const [uploadDescripcion, setUploadDescripcion] = useState<string>('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [filterInformeId, setFilterInformeId] = useState<string>('ALL');
  const [editingDescById, setEditingDescById] = useState<Record<string, string>>({});
  const [lightboxEvidencia, setLightboxEvidencia] =
    useState<EvidenciaFotograficaActividad | null>(null);
  const [pendingDeleteEvidencia, setPendingDeleteEvidencia] =
    useState<EvidenciaFotograficaActividad | null>(null);

  const visibleEvidencias = useMemo(() => {
    if (filterInformeId === 'ALL') return evidenciasActividad;
    if (filterInformeId === 'UNLINKED') {
      return evidenciasActividad.filter((ev) => !ev.informeId);
    }
    return evidenciasActividad.filter((ev) => ev.informeId === filterInformeId);
  }, [evidenciasActividad, filterInformeId]);

  const openNewInformeForm = () => {
    setEditingInforme(null);
    setDraft(createEmptyDraft(actividad));
    setFormOpen(true);
  };

  const openEditInformeForm = (informe: InformeResultadoActividad) => {
    setEditingInforme(informe);
    setDraft(draftFromInforme(informe));
    setFormOpen(true);
  };

  const handleDownloadWordTemplate = async () => {
    setDownloadingWordId('blank');
    try {
      const { blob, filename } = await generateInformeActividadWordBlob(actividad, state);
      triggerBlobDownload(blob, filename);
      notify(`Formato Word editable "${filename}" descargado.`);
    } catch {
      notify('No fue posible generar el archivo Word. Intenta nuevamente.', 'warning');
    } finally {
      setDownloadingWordId(null);
    }
  };

  const handleDownloadRegisteredReportWord = async (informe: InformeResultadoActividad) => {
    setDownloadingWordId(informe.id);
    try {
      const { blob, filename } = await generateInformeActividadWordBlob(
        actividad,
        state,
        informe
      );
      triggerBlobDownload(blob, filename);
      notify(`Informe "${filename}" descargado en Word.`);
    } catch {
      notify('No fue posible descargar el informe en Word. Intenta nuevamente.', 'warning');
    } finally {
      setDownloadingWordId(null);
    }
  };

  const handleSubmitInforme = (e: React.FormEvent) => {
    e.preventDefault();
    const parseOptionalInt = (raw: string): number | null => {
      const clean = raw.trim();
      if (!clean) return null;
      const num = Number(clean);
      return Number.isFinite(num) && num >= 0 ? Math.round(num) : null;
    };

    const convocadosNum = parseOptionalInt(draft.numeroConvocados);
    const participantesNum = parseOptionalInt(draft.numeroParticipantes);

    if (editingInforme) {
      updateInformeActividad({
        ...editingInforme,
        empresa,
        nombrePrograma: actividad.nombrePrograma,
        dimension: actividad.dimension,
        actividadNombre: actividad.actividad,
        anio,
        fechaRealizacion: draft.fechaRealizacion,
        horaInicio: draft.horaInicio,
        horaFin: draft.horaFin,
        lugarRealizacion: draft.lugarRealizacion.trim(),
        responsable: draft.responsable.trim() || 'Gerente',
        objetivoActividad: draft.objetivoActividad.trim() || actividad.objetivo,
        descripcionDesarrollo: draft.descripcionDesarrollo.trim(),
        numeroConvocados: convocadosNum,
        numeroParticipantes: participantesNum,
        resultadosObtenidos: draft.resultadosObtenidos.trim(),
        nivelCumplimientoObjetivo: draft.nivelCumplimientoObjetivo.trim(),
        dificultadesPresentadas: draft.dificultadesPresentadas.trim(),
        observacionesMejora: draft.observacionesMejora.trim(),
        conclusiones: draft.conclusiones.trim(),
        aprobacionGerenteNombre: draft.aprobacionGerenteNombre.trim(),
        aprobacionGerenteCargo: draft.aprobacionGerenteCargo.trim() || `Gerente — ${empresa}`,
        aprobacionFecha: draft.aprobacionFecha,
        firmaGerente: draft.firmaGerente.trim(),
      });
      setFormOpen(false);
      setEditingInforme(null);
      return;
    }

    const res = addInformeActividad({
      actividadId: actividad.id,
      empresa,
      nombrePrograma: actividad.nombrePrograma,
      dimension: actividad.dimension,
      actividadNombre: actividad.actividad,
      anio,
      fechaRealizacion: draft.fechaRealizacion,
      horaInicio: draft.horaInicio,
      horaFin: draft.horaFin,
      lugarRealizacion: draft.lugarRealizacion.trim(),
      responsable: draft.responsable.trim() || 'Gerente',
      objetivoActividad: draft.objetivoActividad.trim() || actividad.objetivo,
      descripcionDesarrollo: draft.descripcionDesarrollo.trim(),
      numeroConvocados: convocadosNum,
      numeroParticipantes: participantesNum,
      resultadosObtenidos: draft.resultadosObtenidos.trim(),
      nivelCumplimientoObjetivo: draft.nivelCumplimientoObjetivo.trim(),
      dificultadesPresentadas: draft.dificultadesPresentadas.trim(),
      observacionesMejora: draft.observacionesMejora.trim(),
      conclusiones: draft.conclusiones.trim(),
      aprobacionGerenteNombre: draft.aprobacionGerenteNombre.trim(),
      aprobacionGerenteCargo: draft.aprobacionGerenteCargo.trim() || `Gerente — ${empresa}`,
      aprobacionFecha: draft.aprobacionFecha,
      firmaGerente: draft.firmaGerente.trim(),
    });

    if (res.ok) {
      setFormOpen(false);
      setDraft(createEmptyDraft(actividad));
    }
  };

  const processSelectedPhotoFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setUploadingPhotos(true);

    try {
      const validPayload: Array<Omit<EvidenciaFotograficaActividad, 'id' | 'fechaCarga'>> = [];
      const rejectedNames: string[] = [];

      const linkedReport = informesActividad.find((i) => i.id === uploadInformeId);
      const effectiveFechaEjecucion =
        uploadFechaEjecucion.trim() || linkedReport?.fechaRealizacion || undefined;

      for (const file of files) {
        const mime = isSupportedImageFile(file);
        if (!mime) {
          rejectedNames.push(file.name);
          continue;
        }
        try {
          const rawUrl = await readFileAsDataUrl(file);
          const optimizedUrl = await optimizeImageDataUrl(rawUrl, mime);
          validPayload.push({
            actividadId: actividad.id,
            actividadNombre: actividad.actividad,
            nombrePrograma: actividad.nombrePrograma,
            dimension: actividad.dimension,
            anio,
            informeId: uploadInformeId || undefined,
            fechaEjecucion: effectiveFechaEjecucion,
            nombreArchivo: file.name,
            tipoArchivo: mime,
            tamanoBytes: file.size,
            descripcion: uploadDescripcion.trim(),
            dataUrl: optimizedUrl,
          });
        } catch {
          rejectedNames.push(file.name);
        }
      }

      if (rejectedNames.length > 0) {
        notify(
          `Solo se permiten imágenes JPG, JPEG o PNG. No se pudieron cargar: ${rejectedNames.join(', ')}.`,
          'warning'
        );
      }

      if (validPayload.length > 0) {
        addEvidenciasActividad(validPayload);
        setUploadDescripcion('');
      }
    } finally {
      setUploadingPhotos(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSavePhotoDescription = (ev: EvidenciaFotograficaActividad) => {
    const nextDesc = (editingDescById[ev.id] ?? ev.descripcion).trim();
    updateEvidenciaActividad({ ...ev, descripcion: nextDesc });
    setEditingDescById((prev) => {
      const copy = { ...prev };
      delete copy[ev.id];
      return copy;
    });
  };

  return (
    <div className="space-y-10 pt-4">
      {/* APARTADO 1: INFORME DE RESULTADOS DE LA ACTIVIDAD */}
      <section
        id="apartado-informe-resultados"
        data-submodule-surface="true"
        data-piggy-context={`informe-resultados:${actividad.id}`}
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
              <span className="text-[#D61F26] font-extrabold">{empresa}</span>
              <span aria-hidden="true">·</span>
              <span>Dimensión {actividad.dimension}</span>
              <span aria-hidden="true">·</span>
              <span>Responsable: Gerente</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-semibold text-[#0F294A]">
                {informesActividad.length}{' '}
                {informesActividad.length === 1 ? 'informe registrado' : 'informes registrados'}
              </span>
            </div>
            <h3 className="font-display text-xl font-extrabold text-[#0F294A]">
              INFORME DE RESULTADOS DE LA ACTIVIDAD
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 max-w-2xl">
              Descarga el formato editable en Word con los 17 campos oficiales de{' '}
              <strong className="text-[#0F294A]">{actividad.actividad}</strong> o registra en línea
              los resultados de cada ejecución realizada durante {anio}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              data-piggy-submodule="true"
              disabled={downloadingWordId === 'blank'}
              onClick={handleDownloadWordTemplate}
              className="inline-flex items-center gap-2 rounded-xl border border-[#0F294A]/25 bg-[#F8FAFC] px-4 py-2.5 text-xs font-bold text-[#0F294A] transition-colors hover:border-[#0F294A] hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {downloadingWordId === 'blank' ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#D61F26]" />
              ) : (
                <Download className="h-4 w-4 text-[#D61F26]" />
              )}
              Descargar formato Word (.docx)
            </button>
            <button
              type="button"
              data-piggy-submodule="true"
              onClick={openNewInformeForm}
              className="inline-flex items-center gap-2 rounded-xl bg-[#D61F26] border-b-2 border-[#FACC15] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#B3161C] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilePlus2 className="h-4 w-4 text-[#FACC15]" />
              Registrar informe diligenciado
            </button>
          </div>
        </div>

        {/* Formulario digital para registrar o editar un informe de resultados */}
        {formOpen && (
          <form
            onSubmit={handleSubmitInforme}
            className="rounded-2xl border border-[#0F294A]/20 bg-[#F8FAFC] p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-col gap-2 border-b border-slate-200 pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h4 className="font-display text-base font-extrabold text-[#0F294A]">
                  {editingInforme
                    ? `Editar Informe · Ejecución #${editingInforme.numeroEjecucion}`
                    : `Registrar Informe Diligenciado · Ejecución #${informesActividad.length + 1}`}
                </h4>
                <p className="text-xs text-slate-600">
                  Registra únicamente los datos reales verificados en la jornada ejecutada.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setEditingInforme(null);
                }}
                className="inline-flex items-center gap-1 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-[#D61F26] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Cerrar formulario
              </button>
            </div>

            {/* Referencia fija institucional (Campos 1, 2, 3, 7) */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs sm:grid-cols-2">
              <div>
                <span className="font-bold text-slate-500">1. Empresa:</span>{' '}
                <strong className="text-[#0F294A]">{empresa}</strong>
              </div>
              <div>
                <span className="font-bold text-slate-500">2. Programa o dimensión:</span>{' '}
                <strong className="text-[#0F294A]">
                  {actividad.nombrePrograma} ({actividad.dimension})
                </strong>
              </div>
              <div>
                <span className="font-bold text-slate-500">3. Actividad:</span>{' '}
                <strong className="text-[#0F294A]">{actividad.actividad}</strong>
              </div>
              <div>
                <span className="font-bold text-slate-500">7. Responsable:</span>{' '}
                <strong className="text-[#0F294A]">{draft.responsable || 'Gerente'}</strong>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                  4. Fecha de realización *
                </label>
                <input
                  type="date"
                  required
                  value={draft.fechaRealizacion}
                  onChange={(e) => setDraft({ ...draft, fechaRealizacion: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                  5a. Hora de inicio *
                </label>
                <input
                  type="time"
                  required
                  value={draft.horaInicio}
                  onChange={(e) => setDraft({ ...draft, horaInicio: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                  5b. Hora de finalización *
                </label>
                <input
                  type="time"
                  required
                  value={draft.horaFin}
                  onChange={(e) => setDraft({ ...draft, horaFin: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                  6. Lugar de realización *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Sede principal / Área operativa"
                  value={draft.lugarRealizacion}
                  onChange={(e) => setDraft({ ...draft, lugarRealizacion: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                  10. Trabajadores convocados
                </label>
                <input
                  type="number"
                  min={0}
                  max={500}
                  placeholder="Ej. 10"
                  value={draft.numeroConvocados}
                  onChange={(e) => setDraft({ ...draft, numeroConvocados: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                  11. Trabajadores participantes
                </label>
                <input
                  type="number"
                  min={0}
                  max={500}
                  placeholder="Ej. 9"
                  value={draft.numeroParticipantes}
                  onChange={(e) => setDraft({ ...draft, numeroParticipantes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                  13. Nivel de cumplimiento del objetivo
                </label>
                <select
                  value={draft.nivelCumplimientoObjetivo}
                  onChange={(e) =>
                    setDraft({ ...draft, nivelCumplimientoObjetivo: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Pendiente de valoración</option>
                  {COMPLIANCE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                  8. Objetivo de la actividad
                </label>
                <textarea
                  rows={2}
                  required
                  value={draft.objetivoActividad}
                  onChange={(e) => setDraft({ ...draft, objetivoActividad: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                  9. Descripción del desarrollo (cómo se llevó a cabo la actividad) *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe paso a paso cómo se realizó la jornada, dinámica, participación del equipo y recursos empleados."
                  value={draft.descripcionDesarrollo}
                  onChange={(e) => setDraft({ ...draft, descripcionDesarrollo: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                    12. Resultados obtenidos *
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Resultados concretos alcanzados durante y después de la actividad."
                    value={draft.resultadosObtenidos}
                    onChange={(e) => setDraft({ ...draft, resultadosObtenidos: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                    14. Dificultades o situaciones presentadas
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Novedades operativas, ausencias justificadas, tiempos o barreras presentadas (dejar vacío si no hubo)."
                    value={draft.dificultadesPresentadas}
                    onChange={(e) => setDraft({ ...draft, dificultadesPresentadas: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                    15. Observaciones y oportunidades de mejora
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Recomendaciones para fortalecer futuras ejecuciones."
                    value={draft.observacionesMejora}
                    onChange={(e) => setDraft({ ...draft, observacionesMejora: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                    16. Conclusiones *
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Conclusión general sobre el aporte al bienestar de los colaboradores."
                    value={draft.conclusiones}
                    onChange={(e) => setDraft({ ...draft, conclusiones: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* 17. Firma o espacio de aprobación de la gerente */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wide text-[#0F294A]">
                  17. Firma o aprobación de la Gerente (opcional si se firma en Word impreso)
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Nombre de la Gerente
                    </label>
                    <input
                      type="text"
                      placeholder="Pendiente de firma"
                      value={draft.aprobacionGerenteNombre}
                      onChange={(e) =>
                        setDraft({ ...draft, aprobacionGerenteNombre: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Fecha de aprobación
                    </label>
                    <input
                      type="date"
                      value={draft.aprobacionFecha}
                      onChange={(e) => setDraft({ ...draft, aprobacionFecha: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Constancia / Firma digital
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Aprobado por Gerencia"
                      value={draft.firmaGerente}
                      onChange={(e) => setDraft({ ...draft, firmaGerente: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setEditingInforme(null);
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#0F294A] hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F294A] px-5 py-2.5 text-xs font-bold text-[#FACC15] transition-colors hover:bg-[#163A66] cursor-pointer"
              >
                <Check className="h-4 w-4" />
                {editingInforme ? 'Guardar cambios del informe' : 'Guardar informe en historial'}
              </button>
            </div>
          </form>
        )}

        {/* Historial de informes registrados para esta actividad */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-extrabold text-[#0F294A]">
              Historial de informes registrados ({informesActividad.length})
            </h4>
          </div>

          {informesActividad.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-6 text-center space-y-3">
              <FileText className="mx-auto h-7 w-7 text-slate-400" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#0F294A]">
                  Aún no hay informes de resultados registrados para esta actividad
                </p>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Cuando la actividad se ejecute, puedes descargar el formato editable en Word o
                  registrar aquí cada ejecución con sus resultados y observaciones.
                </p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {informesActividad.map((inf) => {
                const linkedPhotos = evidenciasActividad.filter(
                  (ev) => ev.informeId === inf.id
                ).length;
                return (
                  <article
                    key={inf.id}
                    className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between"
                  >
                    <div className="space-y-2 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-extrabold text-[#D61F26] tabular-nums">
                          EJECUCIÓN #{inf.numeroEjecucion}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#0F294A] tabular-nums">
                          Fecha: {inf.fechaRealizacion}
                        </span>
                        {(inf.horaInicio || inf.horaFin) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {inf.horaInicio || '—'} a {inf.horaFin || '—'}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{inf.lugarRealizacion}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 tabular-nums">
                        <span>
                          Convocados:{' '}
                          <strong className="text-[#0F294A]">
                            {inf.numeroConvocados ?? 'Pendiente'}
                          </strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Participantes:{' '}
                          <strong className="text-[#0F294A]">
                            {inf.numeroParticipantes ?? 'Pendiente'}
                          </strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Cumplimiento:{' '}
                          <strong className="text-[#0F294A]">
                            {inf.nivelCumplimientoObjetivo || 'Pendiente'}
                          </strong>
                        </span>
                        {linkedPhotos > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#0F294A]">
                              {linkedPhotos} {linkedPhotos === 1 ? 'foto asociada' : 'fotos asociadas'}
                            </span>
                          </>
                        )}
                      </div>

                      {inf.resultadosObtenidos && (
                        <p className="text-xs leading-relaxed text-slate-700 line-clamp-2">
                          <strong className="text-[#0F294A]">Resultados:</strong>{' '}
                          {inf.resultadosObtenidos}
                        </p>
                      )}
                      {inf.observacionesMejora && (
                        <p className="text-xs leading-relaxed text-slate-600 line-clamp-2">
                          <strong className="text-[#0F294A]">Observaciones y mejora:</strong>{' '}
                          {inf.observacionesMejora}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setDetailInforme(inf)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0F294A] hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#0F294A]" />
                        Ver detalle
                      </button>
                      <button
                        type="button"
                        disabled={downloadingWordId === inf.id}
                        onClick={() => handleDownloadRegisteredReportWord(inf)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F294A]/20 bg-[#EFF6FF] px-3 py-1.5 text-xs font-bold text-[#0F294A] hover:bg-[#DBEAFE] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                      >
                        {downloadingWordId === inf.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        Word (.docx)
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditInformeForm(inf)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#FACC15] bg-[#FEF9C3] px-3 py-1.5 text-xs font-bold text-[#0F294A] hover:bg-[#FDE047] whitespace-nowrap cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[#D61F26]" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteInforme(inf)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-[#D61F26] hover:bg-red-50 whitespace-nowrap cursor-pointer"
                        aria-label={`Eliminar informe de ejecución ${inf.numeroEjecucion}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* APARTADO 2: EVIDENCIAS FOTOGRÁFICAS (CLARAMENTE SEPARADO) */}
      <section
        id="apartado-evidencias-fotograficas"
        data-submodule-surface="true"
        data-piggy-context={`evidencias-fotograficas:${actividad.id}`}
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
              <span className="text-[#D61F26] font-extrabold">SOPORTE VISUAL</span>
              <span aria-hidden="true">·</span>
              <span>{actividad.actividad}</span>
              <span aria-hidden="true">·</span>
              <span>Dimensión {actividad.dimension}</span>
              <span aria-hidden="true">·</span>
              <span>Vigencia {anio}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-semibold text-[#0F294A]">
                {evidenciasActividad.length}{' '}
                {evidenciasActividad.length === 1 ? 'fotografía' : 'fotografías'}
              </span>
            </div>
            <h3 className="font-display text-xl font-extrabold text-[#0F294A]">
              EVIDENCIAS FOTOGRÁFICAS
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 max-w-2xl">
              Adjunta una o varias fotografías reales en formato JPG, JPEG o PNG para demostrar la
              ejecución de esta actividad. Todas las imágenes quedan almacenadas de forma
              permanente en tu navegador.
            </p>
          </div>
        </div>

        {/* Zona de carga múltiple con asociación automática a actividad, programa y año */}
        <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                Descripción inicial (opcional)
              </label>
              <input
                type="text"
                placeholder="Ej. Inicio de jornada en planta"
                value={uploadDescripcion}
                onChange={(e) => setUploadDescripcion(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                Vincular a informe de ejecución (opcional)
              </label>
              <select
                value={uploadInformeId}
                onChange={(e) => {
                  const id = e.target.value;
                  setUploadInformeId(id);
                  const found = informesActividad.find((inf) => inf.id === id);
                  if (found?.fechaRealizacion) {
                    setUploadFechaEjecucion(found.fechaRealizacion);
                  }
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Evidencia general de la actividad</option>
                {informesActividad.map((inf) => (
                  <option key={inf.id} value={inf.id}>
                    Ejecución #{inf.numeroEjecucion} ({inf.fechaRealizacion})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#0F294A]">
                Fecha de la ejecución fotografiada (opcional)
              </label>
              <input
                type="date"
                value={uploadFechaEjecucion}
                onChange={(e) => setUploadFechaEjecucion(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              void processSelectedPhotoFiles(e.dataTransfer.files);
            }}
            className="flex flex-col items-center justify-between gap-4 rounded-xl border border-dashed border-[#0F294A]/30 bg-white p-5 sm:flex-row"
          >
            <div className="flex items-center gap-3 text-left">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FDE047] bg-[#FFFBEB] text-[#D61F26]">
                <Camera className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0F294A]">
                  Cargar evidencias fotográficas de &ldquo;{actividad.actividad}&rdquo;
                </p>
                <p className="text-xs text-slate-600">
                  Formatos permitidos: JPG, JPEG y PNG · Puedes seleccionar múltiples archivos al
                  tiempo.
                </p>
              </div>
            </div>

            <div className="shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                onChange={(e) => void processSelectedPhotoFiles(e.target.files)}
                className="sr-only"
                aria-label="Subir fotografías en formato JPG, JPEG o PNG"
              />
              <button
                type="button"
                disabled={uploadingPhotos}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F294A] px-4 py-2.5 text-xs font-bold text-[#FACC15] transition-colors hover:bg-[#163A66] disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                {uploadingPhotos ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {uploadingPhotos ? 'Procesando imágenes...' : 'Subir fotografías (JPG, JPEG, PNG)'}
              </button>
            </div>
          </div>
        </div>

        {/* Filtro cuando existen múltiples ejecuciones */}
        {evidenciasActividad.length > 0 && informesActividad.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-bold text-[#0F294A]">
              Galería de evidencias ({visibleEvidencias.length} de {evidenciasActividad.length})
            </p>
            <div className="flex items-center gap-2">
              <label
                htmlFor={`filter-fotos-${actividad.id}`}
                className="text-xs font-semibold text-slate-600"
              >
                Filtrar por ejecución:
              </label>
              <select
                id={`filter-fotos-${actividad.id}`}
                value={filterInformeId}
                onChange={(e) => setFilterInformeId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F294A]"
              >
                <option value="ALL">Todas las fotografías</option>
                <option value="UNLINKED">Sin informe vinculado</option>
                {informesActividad.map((inf) => (
                  <option key={inf.id} value={inf.id}>
                    Ejecución #{inf.numeroEjecucion} ({inf.fechaRealizacion})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Galería de fotografías persistentes */}
        {visibleEvidencias.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-6 text-center space-y-2">
            <ImagePlus className="mx-auto h-7 w-7 text-slate-400" />
            <p className="text-sm font-bold text-[#0F294A]">
              {evidenciasActividad.length === 0
                ? 'Aún no se han cargado fotografías para esta actividad'
                : 'No hay fotografías asociadas al filtro seleccionado'}
            </p>
            <p className="text-xs text-slate-600">
              Las nuevas fotografías que subas se agregarán a esta galería sin borrar las anteriores.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleEvidencias.map((ev) => {
              const linkedReport = ev.informeId
                ? informesActividad.find((inf) => inf.id === ev.informeId)
                : undefined;
              const currentDraftDesc = editingDescById[ev.id] ?? ev.descripcion;
              const isDirty =
                editingDescById[ev.id] !== undefined &&
                editingDescById[ev.id].trim() !== (ev.descripcion || '').trim();

              return (
                <article
                  key={ev.id}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => setLightboxEvidencia(ev)}
                      className="group relative block aspect-[4/3] w-full overflow-hidden bg-slate-100 text-left cursor-pointer"
                      aria-label={`Ampliar fotografía ${ev.nombreArchivo}`}
                    >
                      <img
                        src={ev.dataUrl}
                        alt={ev.descripcion || ev.nombreArchivo}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                      <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-lg bg-[#0F294A]/85 px-2.5 py-1 text-[11px] font-bold text-white">
                        <Maximize2 className="h-3 w-3 text-[#FACC15]" />
                        Ampliar
                      </span>
                    </button>

                    <div className="p-4 space-y-2.5">
                      <div className="space-y-1">
                        <p className="truncate text-xs font-extrabold text-[#0F294A]" title={ev.nombreArchivo}>
                          {ev.nombreArchivo}
                        </p>
                        <p className="text-[11px] leading-snug text-slate-500">
                          {ev.actividadNombre} · {ev.dimension} · Año {ev.anio}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          Cargada: {formatDateTimeCo(ev.fechaCarga)} · {formatBytes(ev.tamanoBytes)}
                        </p>
                        {(linkedReport || ev.fechaEjecucion) && (
                          <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D61F26] tabular-nums">
                            <Calendar className="h-3 w-3" />
                            {linkedReport
                              ? `Ejecución #${linkedReport.numeroEjecucion} (${linkedReport.fechaRealizacion})`
                              : `Ejecución: ${ev.fechaEjecucion}`}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <label
                          htmlFor={`desc-${ev.id}`}
                          className="block text-[11px] font-bold text-[#0F294A]"
                        >
                          Descripción o comentario
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            id={`desc-${ev.id}`}
                            type="text"
                            placeholder="Agregar descripción de la foto..."
                            value={currentDraftDesc}
                            onChange={(e) =>
                              setEditingDescById((prev) => ({
                                ...prev,
                                [ev.id]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSavePhotoDescription(ev);
                              }
                            }}
                            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                          {isDirty && (
                            <button
                              type="button"
                              onClick={() => handleSavePhotoDescription(ev)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0F294A] px-2.5 py-1.5 text-[11px] font-bold text-[#FACC15] hover:bg-[#163A66] shrink-0 cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Guardar
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => setLightboxEvidencia(ev)}
                      className="text-xs font-bold text-[#0F294A] hover:text-[#D61F26] cursor-pointer"
                    >
                      Ver imagen completa
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteEvidencia(ev)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#D61F26] hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal de detalle completo del informe de resultados */}
      {detailInforme && (
        <div
          data-piggy-modal-surface="true"
          data-piggy-context={`informe-detalle:${detailInforme.id}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F294A]/50 p-4 pt-16 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[calc(100vh-5.5rem)] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-extrabold text-[#D61F26] tabular-nums">
                  EJECUCIÓN #{detailInforme.numeroEjecucion} · {detailInforme.empresa}
                </p>
                <h3 className="font-display text-lg font-extrabold text-[#0F294A]">
                  Informe de Resultados: {detailInforme.actividadNombre}
                </h3>
                <p className="text-xs text-slate-600">
                  {detailInforme.nombrePrograma} · Dimensión {detailInforme.dimension} · Vigencia{' '}
                  {detailInforme.anio}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailInforme(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#D61F26] cursor-pointer"
                aria-label="Cerrar detalle"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <dt className="font-bold text-slate-500">4. Fecha de realización</dt>
                <dd className="mt-0.5 font-semibold text-[#0F294A] tabular-nums">
                  {detailInforme.fechaRealizacion || 'Pendiente de diligenciamiento'}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <dt className="font-bold text-slate-500">5. Horario</dt>
                <dd className="mt-0.5 font-semibold text-[#0F294A] tabular-nums">
                  {detailInforme.horaInicio || '—'} a {detailInforme.horaFin || '—'}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <dt className="font-bold text-slate-500">6. Lugar de realización</dt>
                <dd className="mt-0.5 font-semibold text-[#0F294A]">
                  {detailInforme.lugarRealizacion || 'Pendiente'}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <dt className="font-bold text-slate-500">7. Responsable</dt>
                <dd className="mt-0.5 font-semibold text-[#0F294A]">
                  {detailInforme.responsable || 'Gerente'}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <dt className="font-bold text-slate-500">10. Convocados / 11. Participantes</dt>
                <dd className="mt-0.5 font-semibold text-[#0F294A] tabular-nums">
                  {detailInforme.numeroConvocados ?? 'Pendiente'} convocados ·{' '}
                  {detailInforme.numeroParticipantes ?? 'Pendiente'} participantes
                </dd>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <dt className="font-bold text-slate-500">13. Nivel de cumplimiento</dt>
                <dd className="mt-0.5 font-semibold text-[#0F294A]">
                  {detailInforme.nivelCumplimientoObjetivo || 'Pendiente de valoración'}
                </dd>
              </div>
            </dl>

            <div className="space-y-3 text-xs leading-relaxed">
              <div>
                <p className="font-extrabold text-[#0F294A]">8. Objetivo de la actividad</p>
                <p className="mt-1 text-slate-700">{detailInforme.objetivoActividad}</p>
              </div>
              <div>
                <p className="font-extrabold text-[#0F294A]">9. Descripción del desarrollo</p>
                <p className="mt-1 text-slate-700 whitespace-pre-line">
                  {detailInforme.descripcionDesarrollo || 'Pendiente de diligenciamiento'}
                </p>
              </div>
              <div>
                <p className="font-extrabold text-[#0F294A]">12. Resultados obtenidos</p>
                <p className="mt-1 text-slate-700 whitespace-pre-line">
                  {detailInforme.resultadosObtenidos || 'Pendiente de diligenciamiento'}
                </p>
              </div>
              <div>
                <p className="font-extrabold text-[#0F294A]">
                  14. Dificultades o situaciones presentadas
                </p>
                <p className="mt-1 text-slate-700 whitespace-pre-line">
                  {detailInforme.dificultadesPresentadas || 'Sin dificultades reportadas'}
                </p>
              </div>
              <div>
                <p className="font-extrabold text-[#0F294A]">
                  15. Observaciones y oportunidades de mejora
                </p>
                <p className="mt-1 text-slate-700 whitespace-pre-line">
                  {detailInforme.observacionesMejora || 'Pendiente de diligenciamiento'}
                </p>
              </div>
              <div>
                <p className="font-extrabold text-[#0F294A]">16. Conclusiones</p>
                <p className="mt-1 text-slate-700 whitespace-pre-line">
                  {detailInforme.conclusiones || 'Pendiente de diligenciamiento'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="font-extrabold text-[#0F294A]">
                  17. Firma o aprobación de la Gerente
                </p>
                <p className="mt-1 text-slate-700">
                  {detailInforme.aprobacionGerenteNombre
                    ? `${detailInforme.aprobacionGerenteNombre} (${detailInforme.aprobacionGerenteCargo}) · ${detailInforme.aprobacionFecha || 'Sin fecha'} · ${detailInforme.firmaGerente || 'Aprobado'}`
                    : 'Pendiente de firma y aprobación de la Gerente'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setDetailInforme(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-[#0F294A] cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                disabled={downloadingWordId === detailInforme.id}
                onClick={() => handleDownloadRegisteredReportWord(detailInforme)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-bold text-[#FACC15] hover:bg-[#163A66] cursor-pointer"
              >
                <FileCheck2 className="h-4 w-4" />
                Descargar este informe en Word (.docx)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox para vista ampliada de fotografía */}
      {lightboxEvidencia && (
        <div
          data-piggy-modal-ignore="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxEvidencia(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-700 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-[#0F294A]">
                  {lightboxEvidencia.nombreArchivo}
                </p>
                <p className="text-xs text-slate-600">
                  {lightboxEvidencia.actividadNombre} · Dimensión {lightboxEvidencia.dimension} ·{' '}
                  {formatDateTimeCo(lightboxEvidencia.fechaCarga)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxEvidencia(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#D61F26] cursor-pointer"
                aria-label="Cerrar vista ampliada"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex max-h-[70vh] items-center justify-center bg-slate-900 p-3">
              <img
                src={lightboxEvidencia.dataUrl}
                alt={lightboxEvidencia.descripcion || lightboxEvidencia.nombreArchivo}
                referrerPolicy="no-referrer"
                className="max-h-[66vh] max-w-full object-contain"
              />
            </div>
            {lightboxEvidencia.descripcion && (
              <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-700">
                <strong className="text-[#0F294A]">Descripción:</strong>{' '}
                {lightboxEvidencia.descripcion}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmación para eliminar un informe */}
      <ConfirmModal
        open={Boolean(pendingDeleteInforme)}
        title="Eliminar informe de resultados"
        description={
          pendingDeleteInforme
            ? `¿Deseas eliminar el informe de la Ejecución #${pendingDeleteInforme.numeroEjecucion} (${pendingDeleteInforme.fechaRealizacion})? Las evidencias fotográficas asociadas permanecerán en la galería de la actividad.`
            : ''
        }
        confirmLabel="Eliminar informe"
        onCancel={() => setPendingDeleteInforme(null)}
        onConfirm={() => {
          if (pendingDeleteInforme) {
            deleteInformeActividad(pendingDeleteInforme.id);
            setPendingDeleteInforme(null);
          }
        }}
      />

      {/* Confirmación para eliminar una fotografía */}
      <ConfirmModal
        open={Boolean(pendingDeleteEvidencia)}
        title="Eliminar evidencia fotográfica"
        description={
          pendingDeleteEvidencia
            ? `¿Deseas eliminar la fotografía "${pendingDeleteEvidencia.nombreArchivo}" de esta actividad? Esta acción solo elimina la imagen seleccionada.`
            : ''
        }
        confirmLabel="Eliminar fotografía"
        onCancel={() => setPendingDeleteEvidencia(null)}
        onConfirm={() => {
          if (pendingDeleteEvidencia) {
            deleteEvidenciaActividad(pendingDeleteEvidencia.id);
            setPendingDeleteEvidencia(null);
          }
        }}
      />
    </div>
  );
}
