import { InformeFinalPlan } from '../types/bienestar';

export function createEmptyInformeFinalPlan(empresa = 'Frikaz S.A.S.'): InformeFinalPlan {
  return {
    codigo: '',
    version: '',
    fechaDocumento: '',
    empresa,
    nombreInforme: 'Informe final del Plan de Bienestar',
    vigenciaEvaluada: '',
    fechaElaboracion: '',
    responsable: 'Gerente',
    introduccion: '',
    actividadesProgramadas: '',
    actividadesRealizadas: '',
    actividadesPendientes: '',
    trabajadoresConvocados: '',
    participacionesRegistradas: '',
    eficaciaMetaEstablecida: '',
    eficaciaAnalisisResultado: '',
    presupuestoAprobado: '',
    dineroUtilizado: '',
    eficienciaMetaEstablecida: '',
    eficienciaAnalisisResultado: '',
    totalRespuestasValidas: '',
    respuestasFavorables: '',
    efectividadMetaEstablecida: '',
    efectividadAnalisisResultado: '',
    logrosAlcanzados: '',
    dificultadesPresentadas: '',
    aspectosMejorar: [
      {
        id: 'mej-1',
        aspectoPorMejorar: '',
        accionPropuesta: '',
        responsable: 'Gerente',
        fechaPrevista: '',
      },
      {
        id: 'mej-2',
        aspectoPorMejorar: '',
        accionPropuesta: '',
        responsable: 'Gerente',
        fechaPrevista: '',
      },
    ],
    conclusiones: '',
    soportesEvidencias: '',
    firmaNombre: '',
    firmaCargo: 'Gerente',
    firmaConstancia: '',
    firmaFecha: '',
  };
}

export function parseNumericInput(raw?: string | null): number | null {
  const clean = (raw ?? '').trim();
  if (!clean) return null;
  const normalized = clean.replace(/\s+/g, '').replace(/,/g, '.');
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

export function formatIndicatorPct(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'Pendiente';
  const rounded = Math.round(value * 100) / 100;
  const formatted = Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(2).replace(/\.?0+$/, '');
  return `${formatted} %`;
}

export interface InformeFinalIndicadoresCalculados {
  eficaciaValor: number | null;
  eficaciaTexto: string;
  eficienciaValor: number | null;
  eficienciaTexto: string;
  efectividadValor: number | null;
  efectividadTexto: string;
}

/**
 * Calcula los tres indicadores institucionales únicamente cuando los insumos requeridos
 * están completos y el denominador es mayor que cero. Si falta información, deja el
 * resultado como "Pendiente".
 */
export function computeInformeFinalIndicadores(
  data: InformeFinalPlan
): InformeFinalIndicadoresCalculados {
  const prog = parseNumericInput(data.actividadesProgramadas);
  const real = parseNumericInput(data.actividadesRealizadas);
  const eficaciaValor =
    prog !== null && real !== null && prog > 0 ? (real / prog) * 100 : null;

  const presAprob = parseNumericInput(data.presupuestoAprobado);
  const dineroUtil = parseNumericInput(data.dineroUtilizado);
  const eficienciaValor =
    presAprob !== null && dineroUtil !== null && dineroUtil > 0
      ? (presAprob / dineroUtil) * 100
      : null;

  const totResp = parseNumericInput(data.totalRespuestasValidas);
  const respFav = parseNumericInput(data.respuestasFavorables);
  const efectividadValor =
    totResp !== null && respFav !== null && totResp > 0
      ? (respFav / totResp) * 100
      : null;

  return {
    eficaciaValor,
    eficaciaTexto: formatIndicatorPct(eficaciaValor),
    eficienciaValor,
    eficienciaTexto: formatIndicatorPct(eficienciaValor),
    efectividadValor,
    efectividadTexto: formatIndicatorPct(efectividadValor),
  };
}
