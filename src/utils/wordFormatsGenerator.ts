import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import {
  DIMENSIONES_BIENESTAR,
  ENCUESTAS_POR_ACTIVIDAD,
} from '../data/planBienestarData';
import {
  BienestarState,
  InformeFinalPlan,
  InformeResultadoActividad,
  ProgramaBienestar,
} from '../types/bienestar';
import {
  computeInformeFinalIndicadores,
  createEmptyInformeFinalPlan,
} from './informeFinalHelpers';
import {
  fitAspectDimensions,
  loadInstitutionalQualityLogo,
  QualityLogoAsset,
} from './institutionalLogoAsset';

const FONT = 'Times New Roman';
const MARGIN = 1440; // 2.54 cm (norma formal APA 7ª ed.)
const BODY_LINE_SPACING = 360; // Interlineado 1.5 líneas
const NAVY = '0F294A';
const RED = '0F294A';
const YELLOW_SOFT = 'F1F5F9';
const BLUE_SOFT = 'F8FAFC';
const ZEBRA = 'F8FAFC';
const BORDER = 'CBD5E1';
const HEADER_BG = 'F1F5F9';
const HEADER_BORDER = '334155';
const TEXT = '000000';
const MUTED = '334155';

export type FormatoWordKey =
  | 'portada'
  | 'planificacion'
  | 'ficha'
  | 'encuesta'
  | 'asistencia'
  | 'acta'
  | 'evidencias'
  | 'informe'
  | 'informe_final'
  | 'mejora'
  | 'compromisos'
  | 'bonos'
  | 'convenios';

function pText(
  text: string,
  opts?: {
    bold?: boolean;
    italic?: boolean;
    size?: number;
    color?: string;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    before?: number;
    after?: number;
  }
): Paragraph {
  return new Paragraph({
    alignment: opts?.align ?? AlignmentType.LEFT,
    spacing: {
      line: BODY_LINE_SPACING,
      before: opts?.before ?? 40,
      after: opts?.after ?? 80,
    },
    children: [
      new TextRun({
        text,
        font: FONT,
        size: opts?.size ?? 24, // 12pt Times New Roman
        bold: opts?.bold,
        italics: opts?.italic,
        color: opts?.color ?? TEXT,
      }),
    ],
  });
}

function mainHeading(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    keepNext: true,
    alignment: AlignmentType.CENTER,
    spacing: { line: BODY_LINE_SPACING, before: 140, after: 100 },
    children: [
      new TextRun({
        text,
        font: FONT,
        size: 28, // 14pt Times New Roman
        bold: true,
        color: NAVY,
      }),
    ],
  });
}

function sectionTitle(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    keepNext: true,
    spacing: { line: BODY_LINE_SPACING, before: 180, after: 80 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 4, color: HEADER_BORDER },
    },
    children: [
      new TextRun({
        text,
        font: FONT,
        size: 24, // 12pt Times New Roman negrita
        bold: true,
        color: TEXT,
      }),
    ],
  });
}

function cell(
  text: string,
  opts?: {
    widthPct?: number;
    colSpan?: number;
    bold?: boolean;
    header?: boolean;
    fill?: string;
    color?: string;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    size?: number;
  }
): TableCell {
  return new TableCell({
    columnSpan: opts?.colSpan,
    width: opts?.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
    verticalAlign: VerticalAlign.CENTER,
    shading: opts?.header
      ? { type: ShadingType.CLEAR, color: 'auto', fill: HEADER_BG }
      : opts?.fill
        ? { type: ShadingType.CLEAR, color: 'auto', fill: opts.fill }
        : { type: ShadingType.CLEAR, color: 'auto', fill: 'FFFFFF' },
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: opts?.header ? HEADER_BORDER : BORDER },
      bottom: {
        style: BorderStyle.SINGLE,
        size: opts?.header ? 8 : 4,
        color: opts?.header ? HEADER_BORDER : BORDER,
      },
      left: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
      right: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
    },
    children: [
      new Paragraph({
        alignment: opts?.align ?? AlignmentType.LEFT,
        spacing: { line: 276, before: 0, after: 0 },
        children: [
          new TextRun({
            text,
            font: FONT,
            size: opts?.size ?? 20, // 10pt en tablas para ajuste limpio
            bold: opts?.bold || opts?.header,
            color: opts?.header ? NAVY : opts?.color ?? TEXT,
          }),
        ],
      }),
    ],
  });
}

function buildInstructionsBox(instrucciones: string): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          cell(`INSTRUCCIONES DE DILIGENCIAMIENTO: ${instrucciones}`, {
            widthPct: 100,
            fill: BLUE_SOFT,
            color: TEXT,
            size: 22,
          }),
        ],
      }),
    ],
  });
}

function qualityBoxBorder() {
  return {
    top: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
    bottom: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
    left: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
    right: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
  };
}

/**
 * Caja de Calidad institucional obligatoria y uniforme para todos los documentos Word,
 * fiel al formato oficial: fondo blanco limpio, bordes oscuros nítidos y grilla de 3 columnas
 * (logo izquierdo en 3 filas, razón social + título del formato en el centro, CÓDIGO/VERSIÓN/FECHA a la derecha).
 */
function buildUniformQualityBox(
  title: string,
  logoAsset: QualityLogoAsset | null,
  meta?: {
    empresa?: string;
    codigo?: string;
    version?: string;
    fecha?: string;
  }
): Table {
  const logoFit = logoAsset
    ? fitAspectDimensions(logoAsset.width, logoAsset.height, 128, 66)
    : null;
  const empresa = meta?.empresa?.trim() || 'Frikaz S.A.S.';
  const cleanCode = meta?.codigo?.trim() || '';
  const cleanVersion = meta?.version?.trim() || '';
  const cleanDate = meta?.fecha?.trim() || '';

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: [
          new TableCell({
            rowSpan: 3,
            width: { size: 23, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FFFFFF' },
            margins: { top: 65, bottom: 65, left: 80, right: 80 },
            borders: qualityBoxBorder(),
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { line: 220, before: 0, after: 0 },
                children:
                  logoAsset && logoFit
                    ? [
                        new ImageRun({
                          data: logoAsset.bytes,
                          transformation: {
                            width: logoFit.width,
                            height: logoFit.height,
                          },
                          type: 'png',
                        }),
                      ]
                    : [
                        new TextRun({
                          text: empresa,
                          font: FONT,
                          size: 22,
                          bold: true,
                          color: RED,
                        }),
                      ],
              }),
            ],
          }),
          new TableCell({
            rowSpan: 2,
            width: { size: 52, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FFFFFF' },
            margins: { top: 85, bottom: 85, left: 110, right: 110 },
            borders: qualityBoxBorder(),
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { line: 240, before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: empresa,
                    font: FONT,
                    size: 22,
                    bold: true,
                    color: TEXT,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 25, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FFFFFF' },
            margins: { top: 60, bottom: 60, left: 95, right: 95 },
            borders: qualityBoxBorder(),
            children: [
              new Paragraph({
                alignment: AlignmentType.LEFT,
                spacing: { line: 220, before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: `CÓDIGO: ${cleanCode}`,
                    font: FONT,
                    size: 18,
                    bold: true,
                    color: TEXT,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 25, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FFFFFF' },
            margins: { top: 60, bottom: 60, left: 95, right: 95 },
            borders: qualityBoxBorder(),
            children: [
              new Paragraph({
                alignment: AlignmentType.LEFT,
                spacing: { line: 220, before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: `VERSIÓN: ${cleanVersion}`,
                    font: FONT,
                    size: 18,
                    bold: true,
                    color: TEXT,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 52, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FFFFFF' },
            margins: { top: 60, bottom: 60, left: 110, right: 110 },
            borders: qualityBoxBorder(),
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { line: 220, before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: title.toUpperCase(),
                    font: FONT,
                    size: 18,
                    bold: true,
                    color: TEXT,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 25, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FFFFFF' },
            margins: { top: 60, bottom: 60, left: 95, right: 95 },
            borders: qualityBoxBorder(),
            children: [
              new Paragraph({
                alignment: AlignmentType.LEFT,
                spacing: { line: 220, before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: `FECHA: ${cleanDate}`,
                    font: FONT,
                    size: 18,
                    bold: true,
                    color: TEXT,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function buildSignatureBlock(
  leftLabel = 'Elaborado / Responsable de ejecución',
  rightLabel = 'Revisado / Aprobado por Gerencia'
): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          cell(
            `${leftLabel}\n\nNombre: ___________________________\nCargo:  ___________________________\nFecha:  ____ / ____ / 2027\nFirma:  ___________________________`,
            { widthPct: 50, fill: ZEBRA, size: 20 }
          ),
          cell(
            `${rightLabel}\n\nNombre: ___________________________\nCargo:  ___________________________\nFecha:  ____ / ____ / 2027\nFirma:  ___________________________`,
            { widthPct: 50, fill: ZEBRA, size: 20 }
          ),
        ],
      }),
    ],
  });
}

function wrapInInstitutionalDocument(
  title: string,
  instrucciones: string,
  logoAsset: QualityLogoAsset | null,
  bodyChildren: (Paragraph | Table)[],
  empresa = 'Frikaz S.A.S.',
  footerSubtitle = 'Formato Oficial Listo para Diligenciar'
): Document {
  return new Document({
    creator: empresa,
    title,
    description: `${title} - ${footerSubtitle} - ${empresa}`,
    styles: {
      default: {
        document: {
          run: {
            font: FONT,
            size: 24, // 12pt Times New Roman
            color: TEXT,
          },
          paragraph: {
            spacing: { line: BODY_LINE_SPACING, lineRule: 'auto' },
          },
        },
        heading1: {
          run: {
            font: FONT,
            size: 28, // 14pt Times New Roman
            bold: true,
            color: NAVY,
          },
          paragraph: {
            spacing: { line: BODY_LINE_SPACING, before: 140, after: 100 },
          },
        },
        heading2: {
          run: {
            font: FONT,
            size: 24, // 12pt Times New Roman
            bold: true,
            color: TEXT,
          },
          paragraph: {
            spacing: { line: BODY_LINE_SPACING, before: 180, after: 80 },
          },
        },
      },
      paragraphStyles: [
        {
          id: 'Normal',
          name: 'Normal',
          basedOn: 'Normal',
          next: 'Normal',
          run: {
            font: FONT,
            size: 24,
            color: TEXT,
          },
          paragraph: {
            spacing: { line: BODY_LINE_SPACING, lineRule: 'auto' },
          },
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840 },
            margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `${empresa} · ${title}    Página `,
                    font: FONT,
                    size: 18,
                    color: MUTED,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: FONT,
                    size: 18,
                    bold: true,
                    color: NAVY,
                  }),
                  new TextRun({ text: ' de ', font: FONT, size: 18, color: MUTED }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    font: FONT,
                    size: 18,
                    color: MUTED,
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: `${empresa} · Plan Anual de Bienestar Social Laboral 2027 · ${footerSubtitle}`,
                    font: FONT,
                    size: 18,
                    color: MUTED,
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          buildUniformQualityBox(title, logoAsset, {
            empresa,
            codigo: '',
            version: '',
            fecha: '',
          }),
          mainHeading(title),
          buildInstructionsBox(instrucciones),
          new Paragraph({ spacing: { before: 60, after: 60 }, children: [] }),
          ...bodyChildren,
        ],
      },
    ],
  });
}

/**
 * 1. Portada del Plan Anual de Bienestar Social Laboral 2027 (campos de aprobación en blanco)
 */
function buildPortadaBody(state: BienestarState): (Paragraph | Table)[] {
  return [
    pText('', { before: 200, after: 140 }),
    pText('PLAN ANUAL DE BIENESTAR SOCIAL LABORAL', {
      bold: true,
      size: 40,
      color: NAVY,
      align: AlignmentType.CENTER,
      after: 80,
    }),
    pText('VIGENCIA ENERO – DICIEMBRE 2027', {
      bold: true,
      size: 28,
      color: RED,
      align: AlignmentType.CENTER,
      after: 220,
    }),
    pText(state.planGeneral.nombrePrograma, {
      bold: true,
      size: 24,
      color: NAVY,
      align: AlignmentType.CENTER,
      after: 220,
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          children: [
            cell('Empresa', { widthPct: 34, bold: true, fill: YELLOW_SOFT, color: NAVY }),
            cell('Frikaz S.A.S.', { widthPct: 66, bold: true }),
          ],
        }),
        new TableRow({
          children: [
            cell('Vigencia del Plan', { widthPct: 34, bold: true, fill: ZEBRA, color: NAVY }),
            cell('Enero a diciembre de 2027', { widthPct: 66 }),
          ],
        }),
        new TableRow({
          children: [
            cell('Población beneficiaria', { widthPct: 34, bold: true, fill: ZEBRA, color: NAVY }),
            cell('', { widthPct: 66 }),
          ],
        }),
        new TableRow({
          children: [
            cell('Presupuesto general aprobado (COP)', { widthPct: 34, bold: true, fill: ZEBRA, color: NAVY }),
            cell('$ ', { widthPct: 66 }),
          ],
        }),
        new TableRow({
          children: [
            cell('Fecha de presentación / aprobación', { widthPct: 34, bold: true, fill: ZEBRA, color: NAVY }),
            cell('____ / ____ / 2027', { widthPct: 66 }),
          ],
        }),
        new TableRow({
          children: [
            cell('Área o comité responsable', { widthPct: 34, bold: true, fill: ZEBRA, color: NAVY }),
            cell('', { widthPct: 66 }),
          ],
        }),
      ],
    }),
    pText('', { before: 240, after: 100 }),
    buildSignatureBlock('Elaborado por (Responsable del Plan)', 'Aprobado por (Gerente Frikaz S.A.S.)'),
  ];
}

/**
 * 2. Documento de planificación general del programa (estructura institucional + campos de seguimiento vacíos)
 */
function buildPlanificacionGeneralBody(state: BienestarState): (Paragraph | Table)[] {
  const g = state.planGeneral;
  return [
    sectionTitle('1. Identificación General del Programa 2027'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({ children: [cell('Nombre del programa', { widthPct: 30, bold: true, fill: YELLOW_SOFT }), cell(g.nombrePrograma, { widthPct: 70, bold: true })] }),
        new TableRow({ children: [cell('Empresa y vigencia', { widthPct: 30, bold: true, fill: ZEBRA }), cell('Frikaz S.A.S. · Vigencia 2027', { widthPct: 70 })] }),
        new TableRow({ children: [cell('Objetivo general', { widthPct: 30, bold: true, fill: ZEBRA }), cell(g.objetivoGeneral, { widthPct: 70 })] }),
        new TableRow({ children: [cell('Alcance', { widthPct: 30, bold: true, fill: ZEBRA }), cell(g.alcance, { widthPct: 70 })] }),
        new TableRow({ children: [cell('Responsable diligenciamiento', { widthPct: 30, bold: true, fill: ZEBRA }), cell('', { widthPct: 70 })] }),
        new TableRow({ children: [cell('Fecha de revisión / aprobación', { widthPct: 30, bold: true, fill: ZEBRA }), cell('____ / ____ / 2027', { widthPct: 70 })] }),
      ],
    }),
    sectionTitle('2. Las 8 Dimensiones del Bienestar Social Laboral'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({ tableHeader: true, children: [cell('Dimensión', { widthPct: 22, header: true }), cell('Enfoque', { widthPct: 36, header: true }), cell('Descripción', { widthPct: 42, header: true })] }),
        ...DIMENSIONES_BIENESTAR.map((d, i) =>
          new TableRow({
            cantSplit: true,
            children: [
              cell(d.nombre, { widthPct: 22, bold: true, color: RED, fill: i % 2 ? ZEBRA : undefined }),
              cell(d.enfoque, { widthPct: 36, fill: i % 2 ? ZEBRA : undefined }),
              cell(d.descripcion, { widthPct: 42, fill: i % 2 ? ZEBRA : undefined }),
            ],
          })
        ),
      ],
    }),
    sectionTitle('3. Matriz de Planificación de Actividades (Espacios en Blanco para Registro)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('#', { widthPct: 6, header: true, align: AlignmentType.CENTER }),
            cell('Actividad programada', { widthPct: 28, header: true }),
            cell('Dimensión', { widthPct: 16, header: true }),
            cell('Fecha ejecutada', { widthPct: 16, header: true, align: AlignmentType.CENTER }),
            cell('Asistentes', { widthPct: 14, header: true, align: AlignmentType.CENTER }),
            cell('Valor ejecutado (COP)', { widthPct: 20, header: true, align: AlignmentType.RIGHT }),
          ],
        }),
        ...state.planBienestar.map((a, i) =>
          new TableRow({
            cantSplit: true,
            children: [
              cell(String(a.numero || i + 1), { widthPct: 6, align: AlignmentType.CENTER, bold: true }),
              cell(a.actividad, { widthPct: 28, bold: true, color: NAVY }),
              cell(a.dimension, { widthPct: 16 }),
              cell('', { widthPct: 16 }),
              cell('', { widthPct: 14 }),
              cell('', { widthPct: 20 }),
            ],
          })
        ),
      ],
    }),
    pText('', { before: 120 }),
    buildSignatureBlock(),
  ];
}

/**
 * 3. Ficha técnica individual por actividad (parámetros de referencia + tabla de ejecución completamente vacía)
 */
function buildFichaActividadBody(act: ProgramaBienestar): (Paragraph | Table)[] {
  return [
    sectionTitle(`Ficha Técnica #${act.numero}: ${act.actividad}`),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({ children: [cell('1. Nombre de la actividad', { widthPct: 30, bold: true, fill: YELLOW_SOFT }), cell(act.actividad, { widthPct: 70, bold: true, color: NAVY })] }),
        new TableRow({ children: [cell('2. Dimensión', { widthPct: 30, bold: true, fill: ZEBRA }), cell(act.dimension, { widthPct: 70, bold: true, color: RED })] }),
        new TableRow({ children: [cell('3. Objetivo general del programa', { widthPct: 30, bold: true, fill: ZEBRA }), cell(act.objetivoGeneralPrograma, { widthPct: 70 })] }),
        new TableRow({ children: [cell('4. Metodología', { widthPct: 30, bold: true, fill: ZEBRA }), cell(act.metodologia, { widthPct: 70 })] }),
        new TableRow({ children: [cell('5. Descripción general', { widthPct: 30, bold: true, fill: ZEBRA }), cell(act.descripcion, { widthPct: 70 })] }),
        new TableRow({ children: [cell('6. Objetivo específico', { widthPct: 30, bold: true, fill: ZEBRA }), cell(act.objetivo, { widthPct: 70 })] }),
        new TableRow({ children: [cell('7. Descripción detallada', { widthPct: 30, bold: true, fill: ZEBRA }), cell(act.descripcionDetallada, { widthPct: 70 })] }),
        new TableRow({ children: [cell('8. Justificación', { widthPct: 30, bold: true, fill: ZEBRA }), cell(act.justificacion, { widthPct: 70 })] }),
        new TableRow({ children: [cell('9. Frecuencia esperada', { widthPct: 30, bold: true, fill: ZEBRA }), cell(act.frecuencia, { widthPct: 70 })] }),
        new TableRow({ children: [cell('10. Indicador y evidencia', { widthPct: 30, bold: true, fill: ZEBRA }), cell(`${act.indicador} | Evidencia: ${act.evidencias}`, { widthPct: 70 })] }),
      ],
    }),
    sectionTitle('Registro de Ejecución en Campo (Diligenciar al realizar la jornada)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({ children: [cell('Fecha real de ejecución:', { widthPct: 30, bold: true, fill: YELLOW_SOFT }), cell('____ / ____ / 2027', { widthPct: 20 }), cell('Horario real:', { widthPct: 22, bold: true, fill: YELLOW_SOFT }), cell('____ : ____ a ____ : ____', { widthPct: 28 })] }),
        new TableRow({ children: [cell('Responsable asignado:', { widthPct: 30, bold: true, fill: ZEBRA }), cell('', { widthPct: 20 }), cell('Lugar de realización:', { widthPct: 22, bold: true, fill: ZEBRA }), cell('', { widthPct: 28 })] }),
        new TableRow({ children: [cell('Total participantes:', { widthPct: 30, bold: true, fill: ZEBRA }), cell('', { widthPct: 20 }), cell('Valor ejecutado (COP):', { widthPct: 22, bold: true, fill: ZEBRA }), cell('$ ', { widthPct: 28 })] }),
        new TableRow({ children: [cell('Observaciones y novedades:', { widthPct: 30, bold: true, fill: ZEBRA }), cell('\n', { colSpan: 3 })] }),
      ],
    }),
    sectionTitle('Registro de Recursos e Insumos Utilizados (Tabla en Blanco)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('Recurso o material', { widthPct: 40, header: true }),
            cell('Cantidad', { widthPct: 12, header: true, align: AlignmentType.CENTER }),
            cell('Unidad', { widthPct: 16, header: true }),
            cell('Valor unitario', { widthPct: 16, header: true, align: AlignmentType.RIGHT }),
            cell('Valor total', { widthPct: 16, header: true, align: AlignmentType.RIGHT }),
          ],
        }),
        ...Array.from({ length: 5 }).map(() =>
          new TableRow({
            cantSplit: true,
            children: [
              cell('', { widthPct: 40 }),
              cell('', { widthPct: 12 }),
              cell('', { widthPct: 16 }),
              cell('', { widthPct: 16 }),
              cell('', { widthPct: 16 }),
            ],
          })
        ),
      ],
    }),
    pText('', { before: 100 }),
    buildSignatureBlock(),
  ];
}

/**
 * 4. Formato de encuesta de satisfacción en blanco por actividad
 */
function buildEncuestaWordBody(actividadId: string): (Paragraph | Table)[] {
  const cfg =
    ENCUESTAS_POR_ACTIVIDAD.find((e) => e.actividadId === actividadId) ||
    ENCUESTAS_POR_ACTIVIDAD[0];
  return [
    sectionTitle(`Encuesta de Satisfacción: ${cfg.actividadNombre} (Dimensión ${cfg.dimension})`),
    pText(cfg.introduccion, { italic: true, color: MUTED }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          children: [
            cell('Nombre del participante (opcional):', { widthPct: 30, bold: true, fill: ZEBRA }),
            cell('', { widthPct: 26 }),
            cell('Fecha de respuesta:', { widthPct: 22, bold: true, fill: ZEBRA }),
            cell('____ / ____ / 2027', { widthPct: 22 }),
          ],
        }),
        new TableRow({
          children: [
            cell('Área / Cargo (opcional):', { widthPct: 30, bold: true, fill: ZEBRA }),
            cell('', { widthPct: 26 }),
            cell('Actividad evaluada:', { widthPct: 22, bold: true, fill: YELLOW_SOFT }),
            cell(cfg.actividadNombre, { widthPct: 22, bold: true, color: NAVY }),
          ],
        }),
      ],
    }),
    pText(
      'Marque con una X su calificación:   1 = Muy insatisfecho   |   2 = Insatisfecho   |   3 = Neutral   |   4 = Satisfecho   |   5 = Muy satisfecho',
      { bold: true, size: 22, color: RED, before: 120 }
    ),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('#', { widthPct: 6, header: true, align: AlignmentType.CENTER }),
            cell('Criterio y pregunta específica', { widthPct: 64, header: true }),
            cell('1', { widthPct: 6, header: true, align: AlignmentType.CENTER }),
            cell('2', { widthPct: 6, header: true, align: AlignmentType.CENTER }),
            cell('3', { widthPct: 6, header: true, align: AlignmentType.CENTER }),
            cell('4', { widthPct: 6, header: true, align: AlignmentType.CENTER }),
            cell('5', { widthPct: 6, header: true, align: AlignmentType.CENTER }),
          ],
        }),
        ...cfg.preguntas.map((q, idx) =>
          new TableRow({
            cantSplit: true,
            children: [
              cell(String(idx + 1), { widthPct: 6, align: AlignmentType.CENTER, bold: true }),
              cell(`${q.criterio}: ${q.enunciado}`, { widthPct: 64 }),
              cell('[  ]', { widthPct: 6, align: AlignmentType.CENTER }),
              cell('[  ]', { widthPct: 6, align: AlignmentType.CENTER }),
              cell('[  ]', { widthPct: 6, align: AlignmentType.CENTER }),
              cell('[  ]', { widthPct: 6, align: AlignmentType.CENTER }),
              cell('[  ]', { widthPct: 6, align: AlignmentType.CENTER }),
            ],
          })
        ),
      ],
    }),
    sectionTitle('Preguntas Abiertas y Sugerencias (Campos en Blanco)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({ children: [cell('1. ¿Qué fue lo que más le gustó de la actividad?\n\n\n', { widthPct: 100 })] }),
        new TableRow({ children: [cell('2. ¿Qué aspectos considera que se pueden mejorar?\n\n\n', { widthPct: 100 })] }),
        new TableRow({ children: [cell('3. ¿Qué otras actividades le gustaría que se realizaran en Frikaz S.A.S.?\n\n\n', { widthPct: 100 })] }),
        new TableRow({ children: [cell('4. Comentarios u observaciones adicionales:\n\n\n', { widthPct: 100 })] }),
      ],
    }),
  ];
}

/**
 * 5. Formato de lista de asistencia COMPLETAMENTE EN BLANCO
 */
function buildListaAsistenciaWordBody(): (Paragraph | Table)[] {
  return [
    sectionTitle('Lista Oficial de Asistencia — Formato en Blanco'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          children: [
            cell('Nombre de la actividad:', { widthPct: 22, bold: true, fill: YELLOW_SOFT }),
            cell('', { widthPct: 33 }),
            cell('Dimensión:', { widthPct: 18, bold: true, fill: YELLOW_SOFT }),
            cell('', { widthPct: 27 }),
          ],
        }),
        new TableRow({
          children: [
            cell('Fecha:', { widthPct: 22, bold: true, fill: ZEBRA }),
            cell('____ / ____ / 2027', { widthPct: 33 }),
            cell('Horario (Inicio - Fin):', { widthPct: 18, bold: true, fill: ZEBRA }),
            cell('____ : ____  a  ____ : ____', { widthPct: 27 }),
          ],
        }),
        new TableRow({
          children: [
            cell('Lugar:', { widthPct: 22, bold: true, fill: ZEBRA }),
            cell('', { widthPct: 33 }),
            cell('Responsable:', { widthPct: 18, bold: true, fill: ZEBRA }),
            cell('', { widthPct: 27 }),
          ],
        }),
      ],
    }),
    pText('', { before: 80, after: 40 }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('N.º', { widthPct: 7, header: true, align: AlignmentType.CENTER }),
            cell('Nombre completo', { widthPct: 28, header: true }),
            cell('Cargo', { widthPct: 19, header: true }),
            cell('Área', { widthPct: 15, header: true }),
            cell('Documento / ID', { widthPct: 16, header: true }),
            cell('Firma', { widthPct: 15, header: true }),
          ],
        }),
        ...Array.from({ length: 15 }).map((_, idx) =>
          new TableRow({
            cantSplit: true,
            children: [
              cell(String(idx + 1), { widthPct: 7, align: AlignmentType.CENTER, bold: true }),
              cell('', { widthPct: 28 }),
              cell('', { widthPct: 19 }),
              cell('', { widthPct: 15 }),
              cell('', { widthPct: 16 }),
              cell('', { widthPct: 15 }),
            ],
          })
        ),
      ],
    }),
    pText('Total de asistentes: ________     |     Observaciones: ____________________________________________________', {
      before: 100,
    }),
    buildSignatureBlock('Responsable de la jornada', 'Vo. Bo. Gerente'),
  ];
}

/**
 * 6. Formato de acta de ejecución de actividades COMPLETAMENTE EN BLANCO
 */
function buildActaEjecucionBody(): (Paragraph | Table)[] {
  return [
    sectionTitle('Acta de Ejecución de Actividades de Bienestar'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({ children: [cell('Acta N.º:', { widthPct: 25, bold: true, fill: YELLOW_SOFT }), cell('', { widthPct: 25 }), cell('Fecha de ejecución:', { widthPct: 25, bold: true, fill: YELLOW_SOFT }), cell('____ / ____ / 2027', { widthPct: 25 })] }),
        new TableRow({ children: [cell('Actividad realizada:', { widthPct: 25, bold: true, fill: ZEBRA }), cell('', { colSpan: 3 })] }),
        new TableRow({ children: [cell('Dimensión asociada:', { widthPct: 25, bold: true, fill: ZEBRA }), cell('', { widthPct: 25 }), cell('Total asistentes:', { widthPct: 25, bold: true, fill: ZEBRA }), cell('', { widthPct: 25 })] }),
        new TableRow({ children: [cell('Lugar:', { widthPct: 25, bold: true, fill: ZEBRA }), cell('', { widthPct: 25 }), cell('Horario (Inicio - Fin):', { widthPct: 25, bold: true, fill: ZEBRA }), cell('____:____ a ____:____', { widthPct: 25 })] }),
        new TableRow({ children: [cell('Objetivo y desarrollo de la actividad:', { colSpan: 4, bold: true, fill: YELLOW_SOFT })] }),
        new TableRow({ children: [cell('\n\n\n\n', { colSpan: 4 })] }),
        new TableRow({ children: [cell('Recursos utilizados y valor ejecutado (COP):', { colSpan: 4, bold: true, fill: YELLOW_SOFT })] }),
        new TableRow({ children: [cell('\n\n\n', { colSpan: 4 })] }),
        new TableRow({ children: [cell('Resultados observados, evidencias y compromisos:', { colSpan: 4, bold: true, fill: YELLOW_SOFT })] }),
        new TableRow({ children: [cell('\n\n\n\n', { colSpan: 4 })] }),
      ],
    }),
    pText('', { before: 120 }),
    buildSignatureBlock('Responsable de ejecución', 'Gerente Frikaz S.A.S.'),
  ];
}

/**
 * 7. Formato de registro de evidencias COMPLETAMENTE EN BLANCO
 */
function buildRegistroEvidenciasBody(): (Paragraph | Table)[] {
  return [
    sectionTitle('Registro y Control de Evidencias (Formato en Blanco)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('#', { widthPct: 6, header: true, align: AlignmentType.CENTER }),
            cell('Actividad', { widthPct: 25, header: true }),
            cell('Tipo de evidencia / soporte', { widthPct: 27, header: true }),
            cell('Fecha soporte', { widthPct: 14, header: true, align: AlignmentType.CENTER }),
            cell('Archivo / Código', { widthPct: 16, header: true }),
            cell('Cumple', { widthPct: 12, header: true, align: AlignmentType.CENTER }),
          ],
        }),
        ...Array.from({ length: 12 }).map((_, idx) =>
          new TableRow({
            cantSplit: true,
            children: [
              cell(String(idx + 1), { widthPct: 6, align: AlignmentType.CENTER, bold: true }),
              cell('', { widthPct: 25 }),
              cell('', { widthPct: 27 }),
              cell('', { widthPct: 14 }),
              cell('', { widthPct: 16 }),
              cell('[  ] Sí  [  ] No', { widthPct: 12, align: AlignmentType.CENTER, size: 20 }),
            ],
          })
        ),
      ],
    }),
    pText('', { before: 120 }),
    buildSignatureBlock('Responsable del archivo documental', 'Verificado por Gerente'),
  ];
}

/**
 * 8. Formato de informe de resultados COMPLETAMENTE EN BLANCO
 */
function buildInformeResultadosBody(): (Paragraph | Table)[] {
  return [
    sectionTitle('Informe Consolidado de Resultados (Formato en Blanco)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({ children: [cell('Periodo / Vigencia evaluada:', { widthPct: 38, bold: true, fill: YELLOW_SOFT }), cell('', { widthPct: 62 })] }),
        new TableRow({ children: [cell('Número de actividades ejecutadas:', { widthPct: 38, bold: true, fill: ZEBRA }), cell('', { widthPct: 62 })] }),
        new TableRow({ children: [cell('Total de asistencias registradas:', { widthPct: 38, bold: true, fill: ZEBRA }), cell('', { widthPct: 62 })] }),
        new TableRow({ children: [cell('Promedio y % de satisfacción:', { widthPct: 38, bold: true, fill: ZEBRA }), cell('', { widthPct: 62 })] }),
        new TableRow({ children: [cell('Presupuesto programado vs. ejecutado:', { widthPct: 38, bold: true, fill: ZEBRA }), cell('', { widthPct: 62 })] }),
      ],
    }),
    sectionTitle('Detalle de Resultados por Actividad'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('Actividad', { widthPct: 26, header: true }),
            cell('Dimensión', { widthPct: 16, header: true }),
            cell('Fecha', { widthPct: 13, header: true, align: AlignmentType.CENTER }),
            cell('Asistentes', { widthPct: 11, header: true, align: AlignmentType.CENTER }),
            cell('Satisfacción', { widthPct: 12, header: true, align: AlignmentType.CENTER }),
            cell('% Cumpl.', { widthPct: 10, header: true, align: AlignmentType.CENTER }),
            cell('Ejecutado', { widthPct: 12, header: true, align: AlignmentType.RIGHT }),
          ],
        }),
        ...Array.from({ length: 10 }).map(() =>
          new TableRow({
            cantSplit: true,
            children: [
              cell('', { widthPct: 26 }),
              cell('', { widthPct: 16 }),
              cell('', { widthPct: 13 }),
              cell('', { widthPct: 11 }),
              cell('', { widthPct: 12 }),
              cell('', { widthPct: 10 }),
              cell('', { widthPct: 12 }),
            ],
          })
        ),
      ],
    }),
    sectionTitle('Conclusiones y Recomendaciones'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [new TableRow({ children: [cell('\n\n\n\n\n', { widthPct: 100 })] })],
    }),
    pText('', { before: 100 }),
    buildSignatureBlock(),
  ];
}

/**
 * 9. Formato de plan de mejora COMPLETAMENTE EN BLANCO
 */
function buildPlanMejoraBody(): (Paragraph | Table)[] {
  return [
    sectionTitle('Plan de Mejora Continua (Formato en Blanco)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('N.º', { widthPct: 6, header: true, align: AlignmentType.CENTER }),
            cell('Actividad / Fuente', { widthPct: 22, header: true }),
            cell('Oportunidad de mejora detectada', { widthPct: 26, header: true }),
            cell('Acción de mejora propuesta', { widthPct: 24, header: true }),
            cell('Responsable', { widthPct: 12, header: true }),
            cell('Plazo / Estado', { widthPct: 10, header: true }),
          ],
        }),
        ...Array.from({ length: 10 }).map((_, j) =>
          new TableRow({
            cantSplit: true,
            children: [
              cell(String(j + 1), { widthPct: 6, align: AlignmentType.CENTER, bold: true }),
              cell('', { widthPct: 22 }),
              cell('', { widthPct: 26 }),
              cell('', { widthPct: 24 }),
              cell('', { widthPct: 12 }),
              cell('', { widthPct: 10 }),
            ],
          })
        ),
      ],
    }),
    pText('', { before: 120 }),
    buildSignatureBlock(),
  ];
}

/**
 * 10. Formato de seguimiento de compromisos COMPLETAMENTE EN BLANCO
 */
function buildSeguimientoCompromisosBody(): (Paragraph | Table)[] {
  return [
    sectionTitle('Seguimiento de Compromisos (Formato en Blanco)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('N.º', { widthPct: 7, header: true, align: AlignmentType.CENTER }),
            cell('Compromiso adquirido', { widthPct: 33, header: true }),
            cell('Responsable', { widthPct: 20, header: true }),
            cell('Fecha pactada', { widthPct: 14, header: true, align: AlignmentType.CENTER }),
            cell('Estado', { widthPct: 13, header: true, align: AlignmentType.CENTER }),
            cell('Observaciones', { widthPct: 13, header: true }),
          ],
        }),
        ...Array.from({ length: 10 }).map((_, idx) =>
          new TableRow({
            cantSplit: true,
            children: [
              cell(String(idx + 1), { widthPct: 7, align: AlignmentType.CENTER, bold: true }),
              cell('', { widthPct: 33 }),
              cell('', { widthPct: 20 }),
              cell('', { widthPct: 14 }),
              cell('', { widthPct: 13 }),
              cell('', { widthPct: 13 }),
            ],
          })
        ),
      ],
    }),
    pText('', { before: 120 }),
    buildSignatureBlock(),
  ];
}

/**
 * 11. Formato de registro de entrega de bonos y reconocimientos COMPLETAMENTE EN BLANCO
 */
function buildEntregaBonosReconocimientosBody(): (Paragraph | Table)[] {
  return [
    sectionTitle('A. Control de Entrega de Bonos Familiares (Formato en Blanco)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('#', { widthPct: 6, header: true, align: AlignmentType.CENTER }),
            cell('Nombre del trabajador', { widthPct: 28, header: true }),
            cell('Documento / ID', { widthPct: 16, header: true }),
            cell('Entrega 1 (Fecha / Valor / Firma)', { widthPct: 25, header: true, align: AlignmentType.CENTER }),
            cell('Entrega 2 (Fecha / Valor / Firma)', { widthPct: 25, header: true, align: AlignmentType.CENTER }),
          ],
        }),
        ...Array.from({ length: 12 }).map((_, idx) =>
          new TableRow({
            cantSplit: true,
            children: [
              cell(String(idx + 1), { widthPct: 6, align: AlignmentType.CENTER, bold: true }),
              cell('', { widthPct: 28 }),
              cell('', { widthPct: 16 }),
              cell('', { widthPct: 25 }),
              cell('', { widthPct: 25 }),
            ],
          })
        ),
      ],
    }),
    sectionTitle('B. Registro de Reconocimientos: Trabajador del Mes (Formato en Blanco)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('Mes', { widthPct: 15, header: true }),
            cell('Colaborador reconocido', { widthPct: 29, header: true }),
            cell('Área', { widthPct: 16, header: true }),
            cell('Mérito / Criterio', { widthPct: 16, header: true }),
            cell('Valor (COP)', { widthPct: 11, header: true, align: AlignmentType.RIGHT }),
            cell('Firma recibido', { widthPct: 13, header: true }),
          ],
        }),
        ...Array.from({ length: 12 }).map(() =>
          new TableRow({
            cantSplit: true,
            children: [
              cell('', { widthPct: 15 }),
              cell('', { widthPct: 29 }),
              cell('', { widthPct: 16 }),
              cell('', { widthPct: 16 }),
              cell('', { widthPct: 11 }),
              cell('', { widthPct: 13 }),
            ],
          })
        ),
      ],
    }),
    pText('', { before: 100 }),
    buildSignatureBlock(),
  ];
}

/**
 * 12. Formato de registro de convenios COMPLETAMENTE EN BLANCO
 */
function buildRegistroConveniosBody(): (Paragraph | Table)[] {
  return [
    sectionTitle('Registro Institucional de Convenios y Alianzas (Formato en Blanco)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell('#', { widthPct: 6, header: true, align: AlignmentType.CENTER }),
            cell('Nombre del convenio', { widthPct: 21, header: true }),
            cell('Entidad aliada', { widthPct: 17, header: true }),
            cell('Beneficios para trabajadores', { widthPct: 24, header: true }),
            cell('Datos de contacto', { widthPct: 17, header: true }),
            cell('Vigencia y responsable', { widthPct: 15, header: true }),
          ],
        }),
        ...Array.from({ length: 10 }).map((_, idx) =>
          new TableRow({
            cantSplit: true,
            children: [
              cell(String(idx + 1), { widthPct: 6, align: AlignmentType.CENTER, bold: true }),
              cell('', { widthPct: 21 }),
              cell('', { widthPct: 17 }),
              cell('', { widthPct: 24 }),
              cell('', { widthPct: 17 }),
              cell('', { widthPct: 15 }),
            ],
          })
        ),
      ],
    }),
    pText('', { before: 120 }),
    buildSignatureBlock(),
  ];
}

export async function generateWordFormatBlob(
  key: FormatoWordKey,
  state: BienestarState,
  actividadId = 'act-1'
): Promise<{ blob: Blob; filename: string }> {
  const logoAsset = await loadInstitutionalQualityLogo();
  const act =
    state.planBienestar.find((a) => a.id === actividadId) ||
    state.planBienestar[0];
  const actSlug = (act?.actividad || 'actividad')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 26);

  let doc: Document;
  let filename: string;

  const empresa = state.planGeneral.empresa || 'Frikaz S.A.S.';

  switch (key) {
    case 'portada':
      doc = wrapInInstitutionalDocument(
        'Portada del Plan Anual de Bienestar Social Laboral 2027',
        'Diligencie los campos en blanco de aprobación, población, presupuesto aprobado y firmas institucionales antes de archivar.',
        logoAsset,
        buildPortadaBody(state),
        empresa
      );
      filename = '01_Portada_Plan_Bienestar_2027_Frikaz.docx';
      break;
    case 'planificacion':
      doc = wrapInInstitutionalDocument(
        'Documento de Planificación General del Programa 2027',
        'Use las casillas vacías de la matriz para registrar fechas reales de ejecución, asistentes y presupuesto ejecutado por cada actividad.',
        logoAsset,
        buildPlanificacionGeneralBody(state),
        empresa
      );
      filename = '02_Planificacion_General_Programa_2027_Frikaz.docx';
      break;
    case 'ficha':
      doc = wrapInInstitutionalDocument(
        `Ficha Técnica de Actividad: ${act.actividad}`,
        'Complete los espacios en blanco de fecha real, participantes, recursos utilizados y firmas al ejecutar la actividad.',
        logoAsset,
        buildFichaActividadBody(act),
        empresa
      );
      filename = `03_Ficha_Tecnica_${actSlug}_Frikaz.docx`;
      break;
    case 'encuesta':
      doc = wrapInInstitutionalDocument(
        `Encuesta de Satisfacción: ${act.actividad}`,
        'Diligencie la fecha, marque con X una sola opción de 1 a 5 por cada pregunta y complete las preguntas abiertas.',
        logoAsset,
        buildEncuestaWordBody(act.id),
        empresa
      );
      filename = `04_Encuesta_Satisfaccion_${actSlug}_Frikaz.docx`;
      break;
    case 'asistencia':
      doc = wrapInInstitutionalDocument(
        'Formato Oficial de Lista de Asistencia 2027',
        'Registre el nombre de la actividad, fecha, horario, lugar, responsable y los datos y firma de cada participante asistente.',
        logoAsset,
        buildListaAsistenciaWordBody(),
        empresa
      );
      filename = '05_Lista_Asistencia_En_Blanco_Frikaz.docx';
      break;
    case 'acta':
      doc = wrapInInstitutionalDocument(
        'Acta de Ejecución de Actividades de Bienestar',
        'Complete todos los campos del acta al finalizar la jornada e incluya las firmas de soporte.',
        logoAsset,
        buildActaEjecucionBody(),
        empresa
      );
      filename = '06_Acta_Ejecucion_Actividades_2027_Frikaz.docx';
      break;
    case 'evidencias':
      doc = wrapInInstitutionalDocument(
        'Formato de Registro de Evidencias 2027',
        'Registre cada soporte fotográfico o documental generado durante el plan indicando código, fecha y verificación.',
        logoAsset,
        buildRegistroEvidenciasBody(),
        empresa
      );
      filename = '07_Registro_Evidencias_2027_Frikaz.docx';
      break;
    case 'informe':
      doc = wrapInInstitutionalDocument(
        'Informe de Resultados del Plan Anual de Bienestar 2027',
        'Consolide los indicadores reales obtenidos al cierre del período, detalle por actividad, conclusiones y firmas.',
        logoAsset,
        buildInformeResultadosBody(),
        empresa
      );
      filename = '08_Informe_Resultados_2027_Frikaz.docx';
      break;
    case 'informe_final':
      return generateInformeFinalPlanWordBlob(
        state,
        createEmptyInformeFinalPlan(empresa)
      );
    case 'mejora':
      doc = wrapInInstitutionalDocument(
        'Plan de Mejora Continua del Bienestar Laboral',
        'Registre las oportunidades de mejora reales detectadas en encuestas o seguimiento, la acción definida, el responsable y el plazo.',
        logoAsset,
        buildPlanMejoraBody(),
        empresa
      );
      filename = '09_Plan_de_Mejora_2027_Frikaz.docx';
      break;
    case 'compromisos':
      doc = wrapInInstitutionalDocument(
        'Seguimiento de Compromisos de Bienestar Social Laboral',
        'Anote cada compromiso pactado en reuniones o actividades junto con su responsable, fecha límite y estado de cierre.',
        logoAsset,
        buildSeguimientoCompromisosBody(),
        empresa
      );
      filename = '10_Seguimiento_Compromisos_2027_Frikaz.docx';
      break;
    case 'bonos':
      doc = wrapInInstitutionalDocument(
        'Registro de Entrega de Bonos y Reconocimientos 2027',
        'Registre manualmente al trabajador beneficiario, documento, fecha, valor entregado y firma de recibido.',
        logoAsset,
        buildEntregaBonosReconocimientosBody(),
        empresa
      );
      filename = '11_Entrega_Bonos_y_Reconocimientos_2027_Frikaz.docx';
      break;
    case 'convenios':
      doc = wrapInInstitutionalDocument(
        'Registro Institucional de Convenios Vigentes 2027',
        'Diligencie los convenios vigentes, entidad aliada, beneficios acordados, contacto, vigencia y responsable.',
        logoAsset,
        buildRegistroConveniosBody(),
        empresa
      );
      filename = '12_Registro_Convenios_2027_Frikaz.docx';
      break;
  }

  const blob = await Packer.toBlob(doc);
  return { blob, filename };
}

function buildInformeActividadEspecificaBody(
  actividad: ProgramaBienestar,
  empresa: string,
  informe?: InformeResultadoActividad
): (Paragraph | Table)[] {
  const PENDING = 'Pendiente de diligenciamiento';
  const PENDING_LONG =
    'Pendiente de diligenciamiento.\n\n(Espacio editable para redactar de manera clara y detallada la información correspondiente a esta actividad).';

  const valOrPending = (val?: string | null, long = false) => {
    const clean = (val ?? '').trim();
    if (clean) return clean;
    return long ? PENDING_LONG : PENDING;
  };

  const numOrPending = (val?: number | null) => {
    if (val === null || val === undefined || Number.isNaN(val)) {
      return PENDING;
    }
    return String(val);
  };

  const horarioText = informe
    ? informe.horaInicio || informe.horaFin
      ? `Inicio: ${informe.horaInicio || 'Pendiente'}   |   Finalización: ${informe.horaFin || 'Pendiente'}`
      : PENDING
    : 'Inicio: ____:____   |   Finalización: ____:____   (Pendiente de diligenciamiento)';

  const aprobacionNombre = informe?.aprobacionGerenteNombre?.trim() || '';
  const aprobacionCargo = informe?.aprobacionGerenteCargo?.trim() || `Gerente — ${empresa}`;
  const aprobacionFecha = informe?.aprobacionFecha?.trim() || '____ / ____ / 2027';
  const firmaTexto = informe?.firmaGerente?.trim() || '';

  return [
    sectionTitle('1. Identificación institucional y datos de realización'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            cell('1. Nombre de la empresa', { widthPct: 36, bold: true, fill: ZEBRA, color: NAVY }),
            cell(empresa, { widthPct: 64, bold: true }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell('2. Programa o dimensión de bienestar', { widthPct: 36, bold: true, fill: ZEBRA, color: NAVY }),
            cell(
              `${informe?.nombrePrograma || actividad.nombrePrograma} — Dimensión ${informe?.dimension || actividad.dimension}`,
              { widthPct: 64 }
            ),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell('3. Nombre de la actividad', { widthPct: 36, bold: true, fill: ZEBRA, color: NAVY }),
            cell(informe?.actividadNombre || actividad.actividad, { widthPct: 64, bold: true }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell('4. Fecha de realización', { widthPct: 36, bold: true, fill: ZEBRA, color: NAVY }),
            cell(valOrPending(informe?.fechaRealizacion), { widthPct: 64 }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell('5. Hora de inicio y finalización', { widthPct: 36, bold: true, fill: ZEBRA, color: NAVY }),
            cell(horarioText, { widthPct: 64 }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell('6. Lugar de realización', { widthPct: 36, bold: true, fill: ZEBRA, color: NAVY }),
            cell(valOrPending(informe?.lugarRealizacion), { widthPct: 64 }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell('7. Responsable', { widthPct: 36, bold: true, fill: ZEBRA, color: NAVY }),
            cell(informe?.responsable || actividad.responsable || 'Gerente', { widthPct: 64, bold: true }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell('8. Objetivo de la actividad', { widthPct: 36, bold: true, fill: ZEBRA, color: NAVY }),
            cell(informe?.objetivoActividad || actividad.objetivo, { widthPct: 64 }),
          ],
        }),
      ],
    }),

    sectionTitle('2. Cobertura y desarrollo de la actividad'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            cell('10. Número de trabajadores convocados', { widthPct: 50, bold: true, fill: ZEBRA, color: NAVY }),
            cell(numOrPending(informe?.numeroConvocados), { widthPct: 50 }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell('11. Número de trabajadores participantes', { widthPct: 50, bold: true, fill: ZEBRA, color: NAVY }),
            cell(numOrPending(informe?.numeroParticipantes), { widthPct: 50 }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell('9. Descripción del desarrollo (cómo se llevó a cabo la actividad)', {
              colSpan: 2,
              widthPct: 100,
              header: true,
            }),
          ],
        }),
        new TableRow({
          children: [
            cell(valOrPending(informe?.descripcionDesarrollo, true), {
              colSpan: 2,
              widthPct: 100,
              size: 22,
            }),
          ],
        }),
      ],
    }),

    sectionTitle('3. Resultados, cumplimiento y análisis de mejora'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            cell('12. Resultados obtenidos', { colSpan: 2, widthPct: 100, header: true }),
          ],
        }),
        new TableRow({
          children: [
            cell(valOrPending(informe?.resultadosObtenidos, true), {
              colSpan: 2,
              widthPct: 100,
              size: 22,
            }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell('13. Nivel de cumplimiento del objetivo', { widthPct: 36, bold: true, fill: ZEBRA, color: NAVY }),
            cell(valOrPending(informe?.nivelCumplimientoObjetivo), { widthPct: 64 }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell('14. Dificultades o situaciones presentadas', { colSpan: 2, widthPct: 100, header: true }),
          ],
        }),
        new TableRow({
          children: [
            cell(valOrPending(informe?.dificultadesPresentadas, true), {
              colSpan: 2,
              widthPct: 100,
              size: 22,
            }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell('15. Observaciones y oportunidades de mejora', { colSpan: 2, widthPct: 100, header: true }),
          ],
        }),
        new TableRow({
          children: [
            cell(valOrPending(informe?.observacionesMejora, true), {
              colSpan: 2,
              widthPct: 100,
              size: 22,
            }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell('16. Conclusiones', { colSpan: 2, widthPct: 100, header: true }),
          ],
        }),
        new TableRow({
          children: [
            cell(valOrPending(informe?.conclusiones, true), {
              colSpan: 2,
              widthPct: 100,
              size: 22,
            }),
          ],
        }),
      ],
    }),

    sectionTitle('4. Firma y aprobación de la Gerente'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            cell(
              `17. Firma / Espacio de aprobación de la Gerente\n\n` +
                `Nombre de la Gerente: ${aprobacionNombre || '___________________________ (Pendiente de diligenciamiento)'}\n` +
                `Cargo: ${aprobacionCargo}\n` +
                `Fecha de aprobación: ${aprobacionFecha}\n` +
                `Firma / Constancia de aprobación: ${firmaTexto || '___________________________ (Pendiente de firma)'}`,
              { widthPct: 100, fill: ZEBRA, size: 22 }
            ),
          ],
        }),
      ],
    }),
  ];
}

/**
 * Genera el formato Word (.docx) editable del Informe de Resultados de una actividad específica.
 * Si no se pasa un informe registrado, genera la plantilla editable con los datos de ejecución
 * claramente marcados como "Pendiente de diligenciamiento" (sin inventar datos).
 */
export async function generateInformeActividadWordBlob(
  actividad: ProgramaBienestar,
  state: BienestarState,
  informeRegistrado?: InformeResultadoActividad
): Promise<{ blob: Blob; filename: string }> {
  const logoAsset = await loadInstitutionalQualityLogo();
  const empresa = state.planGeneral.empresa || 'Frikaz S.A.S.';
  const actSlug = (actividad.actividad || 'actividad')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 32);

  const docTitle = `Informe de Resultados de la Actividad: ${actividad.actividad}`;
  const instructions = informeRegistrado
    ? `Registro correspondiente a la Ejecución #${informeRegistrado.numeroEjecucion} (${informeRegistrado.fechaRealizacion || 'fecha pendiente'}). Verifique los datos registrados, complete cualquier campo pendiente y recabe la firma de aprobación de la Gerente.`
    : 'Formato editable institucional en blanco para la actividad seleccionada. Diligencie únicamente los hechos reales verificados tras su ejecución (fecha, horarios, lugar, desarrollo, asistentes reales, resultados, dificultades, oportunidades de mejora, conclusiones y aprobación de la Gerente).';

  const footerSubtitle = informeRegistrado
    ? `Informe de Resultados de Actividad · Ejecución #${informeRegistrado.numeroEjecucion}`
    : 'Formato Editable de Informe de Resultados de Actividad';

  const doc = wrapInInstitutionalDocument(
    docTitle,
    instructions,
    logoAsset,
    buildInformeActividadEspecificaBody(actividad, empresa, informeRegistrado),
    empresa,
    footerSubtitle
  );

  const dateSuffix = informeRegistrado?.fechaRealizacion
    ? `_${informeRegistrado.fechaRealizacion.replace(/[^0-9-]+/g, '')}`
    : '';
  const filename = `Informe_Resultados_${actSlug}${dateSuffix}_Frikaz.docx`;

  const blob = await Packer.toBlob(doc);
  return { blob, filename };
}

function formalCell12pt(
  text: string,
  opts?: {
    widthPct?: number;
    colSpan?: number;
    bold?: boolean;
    header?: boolean;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    multilinePreserve?: boolean;
  }
): TableCell {
  const lines = opts?.multilinePreserve ? text.split('\n') : [text];
  return new TableCell({
    columnSpan: opts?.colSpan,
    width: opts?.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
    verticalAlign: VerticalAlign.CENTER,
    shading: {
      type: ShadingType.CLEAR,
      color: 'auto',
      fill: opts?.header ? 'F8FAFC' : 'FFFFFF',
    },
    margins: { top: 90, bottom: 90, left: 120, right: 120 },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: '1E293B' },
      bottom: { style: BorderStyle.SINGLE, size: opts?.header ? 8 : 4, color: '1E293B' },
      left: { style: BorderStyle.SINGLE, size: 4, color: '1E293B' },
      right: { style: BorderStyle.SINGLE, size: 4, color: '1E293B' },
    },
    children: lines.map(
      (line) =>
        new Paragraph({
          alignment: opts?.align ?? AlignmentType.LEFT,
          spacing: { line: BODY_LINE_SPACING, before: 0, after: 0 },
          children: [
            new TextRun({
              text: line,
              font: FONT,
              size: 24, // 12pt Times New Roman
              bold: opts?.bold || opts?.header,
              color: TEXT,
            }),
          ],
        })
    ),
  });
}

function formalSectionHeading12pt(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    keepNext: true,
    spacing: { line: BODY_LINE_SPACING, before: 200, after: 80 },
    children: [
      new TextRun({
        text,
        font: FONT,
        size: 24, // 12pt Times New Roman negrita
        bold: true,
        color: TEXT,
      }),
    ],
  });
}

function formalSubHeading12pt(text: string): Paragraph {
  return new Paragraph({
    keepNext: true,
    spacing: { line: BODY_LINE_SPACING, before: 140, after: 60 },
    children: [
      new TextRun({
        text,
        font: FONT,
        size: 24,
        bold: true,
        color: TEXT,
      }),
    ],
  });
}

function buildWritableBox12pt(value: string, placeholderHint: string): Table {
  const clean = value.trim();
  const content = clean || `\n\n${placeholderHint}\n\n`;
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 100, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FFFFFF' },
            margins: { top: 100, bottom: 100, left: 130, right: 130 },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 4, color: '1E293B' },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: '1E293B' },
              left: { style: BorderStyle.SINGLE, size: 4, color: '1E293B' },
              right: { style: BorderStyle.SINGLE, size: 4, color: '1E293B' },
            },
            children: content.split('\n').map(
              (line) =>
                new Paragraph({
                  alignment: AlignmentType.LEFT,
                  spacing: { line: BODY_LINE_SPACING, before: 0, after: 40 },
                  children: [
                    new TextRun({
                      text: line,
                      font: FONT,
                      size: 24, // 12pt Times New Roman
                      italics: !clean && Boolean(line.trim()),
                      color: clean ? TEXT : '64748B',
                    }),
                  ],
                })
            ),
          }),
        ],
      }),
    ],
  });
}

/**
 * Genera en formato Word (.docx) tamaño carta, Times New Roman 12 pt, fondo blanco,
 * el Modelo de Informe Final del Plan de Bienestar Social Laboral de Frikaz S.A.S.
 * Conserva exactamente la Caja de Calidad institucional (CÓDIGO, VERSIÓN y FECHA sin número de página).
 */
export async function generateInformeFinalPlanWordBlob(
  state: BienestarState,
  dataOverride?: InformeFinalPlan
): Promise<{ blob: Blob; filename: string }> {
  const logoAsset = await loadInstitutionalQualityLogo();
  const data = dataOverride ?? state.informeFinalPlan ?? createEmptyInformeFinalPlan();
  const empresa = data.empresa?.trim() || state.planGeneral.empresa || 'Frikaz S.A.S.';
  const calc = computeInformeFinalIndicadores(data);

  const hasEficaciaPartial =
    Boolean(data.actividadesProgramadas.trim()) || Boolean(data.actividadesRealizadas.trim());
  const eficaciaCellText =
    calc.eficaciaValor !== null
      ? calc.eficaciaTexto
      : hasEficaciaPartial
        ? 'Pendiente'
        : '';

  const hasEficienciaPartial =
    Boolean(data.presupuestoAprobado.trim()) || Boolean(data.dineroUtilizado.trim());
  const eficienciaCellText =
    calc.eficienciaValor !== null
      ? calc.eficienciaTexto
      : hasEficienciaPartial
        ? 'Pendiente'
        : '';

  const hasEfectividadPartial =
    Boolean(data.totalRespuestasValidas.trim()) || Boolean(data.respuestasFavorables.trim());
  const efectividadCellText =
    calc.efectividadValor !== null
      ? calc.efectividadTexto
      : hasEfectividadPartial
        ? 'Pendiente'
        : '';

  const mejorasRows =
    Array.isArray(data.aspectosMejorar) && data.aspectosMejorar.length > 0
      ? data.aspectosMejorar
      : createEmptyInformeFinalPlan(empresa).aspectosMejorar;

  const doc = new Document({
    creator: empresa,
    title: 'MODELO DE INFORME FINAL DEL PLAN DE BIENESTAR SOCIAL LABORAL',
    description: `Modelo de Informe Final del Plan de Bienestar Social Laboral - ${empresa}`,
    styles: {
      default: {
        document: {
          run: {
            font: FONT,
            size: 24, // 12pt Times New Roman
            color: TEXT,
          },
          paragraph: {
            spacing: { line: BODY_LINE_SPACING, lineRule: 'auto' },
          },
        },
        heading1: {
          run: {
            font: FONT,
            size: 28,
            bold: true,
            color: TEXT,
          },
          paragraph: {
            spacing: { line: BODY_LINE_SPACING, before: 140, after: 100 },
          },
        },
        heading2: {
          run: {
            font: FONT,
            size: 24,
            bold: true,
            color: TEXT,
          },
          paragraph: {
            spacing: { line: BODY_LINE_SPACING, before: 180, after: 80 },
          },
        },
      },
      paragraphStyles: [
        {
          id: 'Normal',
          name: 'Normal',
          basedOn: 'Normal',
          next: 'Normal',
          run: {
            font: FONT,
            size: 24,
            color: TEXT,
          },
          paragraph: {
            spacing: { line: BODY_LINE_SPACING, lineRule: 'auto' },
          },
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840 }, // Tamaño carta (8.5 x 11 in)
            margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
          },
        },
        children: [
          buildUniformQualityBox(
            'MODELO DE INFORME FINAL DEL PLAN DE BIENESTAR SOCIAL LABORAL',
            logoAsset,
            {
              empresa,
              codigo: data.codigo || '',
              version: data.version || '',
              fecha: data.fechaDocumento || '',
            }
          ),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { line: BODY_LINE_SPACING, before: 200, after: 40 },
            children: [
              new TextRun({
                text: 'MODELO DE INFORME FINAL DEL PLAN DE BIENESTAR SOCIAL LABORAL',
                font: FONT,
                size: 26, // 13pt Times New Roman negrita
                bold: true,
                color: TEXT,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { line: BODY_LINE_SPACING, before: 0, after: 140 },
            children: [
              new TextRun({
                text: empresa.toUpperCase(),
                font: FONT,
                size: 24,
                bold: true,
                color: TEXT,
              }),
            ],
          }),

          // 1. DATOS GENERALES
          formalSectionHeading12pt('1. DATOS GENERALES'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            rows: [
              new TableRow({
                tableHeader: true,
                cantSplit: true,
                children: [
                  formalCell12pt('Información', { widthPct: 38, header: true }),
                  formalCell12pt('Registro', { widthPct: 62, header: true }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Empresa', { widthPct: 38, bold: true }),
                  formalCell12pt(empresa, { widthPct: 62 }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Nombre del informe', { widthPct: 38, bold: true }),
                  formalCell12pt(
                    data.nombreInforme?.trim() || 'Informe final del Plan de Bienestar',
                    { widthPct: 62 }
                  ),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Vigencia evaluada', { widthPct: 38, bold: true }),
                  formalCell12pt(data.vigenciaEvaluada || '', { widthPct: 62 }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Fecha de elaboración', { widthPct: 38, bold: true }),
                  formalCell12pt(data.fechaElaboracion || '', { widthPct: 62 }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Responsable', { widthPct: 38, bold: true }),
                  formalCell12pt(data.responsable?.trim() || 'Gerente', { widthPct: 62 }),
                ],
              }),
            ],
          }),

          // 2. INTRODUCCIÓN
          formalSectionHeading12pt('2. INTRODUCCIÓN'),
          buildWritableBox12pt(
            data.introduccion || '',
            'Espacio para explicar brevemente el propósito del informe y la importancia de evaluar el desarrollo del Plan de Bienestar.'
          ),

          // 3. RESUMEN DE LAS ACTIVIDADES
          formalSectionHeading12pt('3. RESUMEN DE LAS ACTIVIDADES'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            rows: [
              new TableRow({
                tableHeader: true,
                cantSplit: true,
                children: [
                  formalCell12pt('Concepto', { widthPct: 62, header: true }),
                  formalCell12pt('Cantidad', {
                    widthPct: 38,
                    header: true,
                    align: AlignmentType.CENTER,
                  }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Actividades programadas', { widthPct: 62, bold: true }),
                  formalCell12pt(data.actividadesProgramadas || '', {
                    widthPct: 38,
                    align: AlignmentType.CENTER,
                  }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Actividades realizadas', { widthPct: 62, bold: true }),
                  formalCell12pt(data.actividadesRealizadas || '', {
                    widthPct: 38,
                    align: AlignmentType.CENTER,
                  }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Actividades pendientes', { widthPct: 62, bold: true }),
                  formalCell12pt(data.actividadesPendientes || '', {
                    widthPct: 38,
                    align: AlignmentType.CENTER,
                  }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Trabajadores convocados', { widthPct: 62, bold: true }),
                  formalCell12pt(data.trabajadoresConvocados || '', {
                    widthPct: 38,
                    align: AlignmentType.CENTER,
                  }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Participaciones registradas', { widthPct: 62, bold: true }),
                  formalCell12pt(data.participacionesRegistradas || '', {
                    widthPct: 38,
                    align: AlignmentType.CENTER,
                  }),
                ],
              }),
            ],
          }),

          // 4. EVALUACIÓN DE LOS INDICADORES
          formalSectionHeading12pt('4. EVALUACIÓN DE LOS INDICADORES'),

          // 4.1 EFICACIA
          formalSubHeading12pt('4.1. EFICACIA – ¿Se realizaron las actividades planeadas?'),
          pText('Permite conocer qué porcentaje de las actividades programadas se llevó a cabo.'),
          pText('Fórmula: Eficacia (%) = (Actividades realizadas / Actividades programadas) × 100', {
            bold: true,
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            rows: [
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Actividades programadas', { widthPct: 42, bold: true }),
                  formalCell12pt(data.actividadesProgramadas || '', { widthPct: 58 }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Actividades realizadas', { widthPct: 42, bold: true }),
                  formalCell12pt(data.actividadesRealizadas || '', { widthPct: 58 }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Resultado', { widthPct: 42, bold: true }),
                  formalCell12pt(eficaciaCellText, { widthPct: 58, bold: Boolean(eficaciaCellText) }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Meta establecida', { widthPct: 42, bold: true }),
                  formalCell12pt(data.eficaciaMetaEstablecida || '', { widthPct: 58 }),
                ],
              }),
              new TableRow({
                children: [
                  formalCell12pt('Análisis del resultado', { widthPct: 42, bold: true }),
                  formalCell12pt(data.eficaciaAnalisisResultado || '\n\n', {
                    widthPct: 58,
                    multilinePreserve: true,
                  }),
                ],
              }),
            ],
          }),

          // 4.2 EFICIENCIA
          formalSubHeading12pt('4.2. EFICIENCIA – ¿Se utilizaron adecuadamente los recursos?'),
          pText('Permite revisar cómo se administró el presupuesto destinado a las actividades.'),
          pText(
            'Fórmula propuesta: Eficiencia presupuestal (%) = (Presupuesto aprobado / Dinero utilizado) × 100',
            { bold: true }
          ),
          pText(
            'Nota aclaratoria: El resultado debe interpretarse teniendo en cuenta las actividades realizadas y los recursos utilizados. Gastar menos no significa automáticamente ser más eficiente.',
            { italic: true }
          ),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            rows: [
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Presupuesto aprobado', { widthPct: 42, bold: true }),
                  formalCell12pt(data.presupuestoAprobado || '', { widthPct: 58 }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Dinero utilizado', { widthPct: 42, bold: true }),
                  formalCell12pt(data.dineroUtilizado || '', { widthPct: 58 }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Resultado', { widthPct: 42, bold: true }),
                  formalCell12pt(eficienciaCellText, {
                    widthPct: 58,
                    bold: Boolean(eficienciaCellText),
                  }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Meta establecida', { widthPct: 42, bold: true }),
                  formalCell12pt(data.eficienciaMetaEstablecida || '', { widthPct: 58 }),
                ],
              }),
              new TableRow({
                children: [
                  formalCell12pt('Análisis del resultado', { widthPct: 42, bold: true }),
                  formalCell12pt(data.eficienciaAnalisisResultado || '\n\n', {
                    widthPct: 58,
                    multilinePreserve: true,
                  }),
                ],
              }),
            ],
          }),

          // 4.3 EFECTIVIDAD
          formalSubHeading12pt(
            '4.3. EFECTIVIDAD – ¿Las actividades aportaron al bienestar de los trabajadores?'
          ),
          pText(
            'Permite conocer la satisfacción de los trabajadores y su percepción sobre las actividades realizadas.'
          ),
          pText(
            'Fórmula: Efectividad (%) = (Respuestas favorables / Total de respuestas válidas) × 100',
            { bold: true }
          ),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            rows: [
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Total de respuestas válidas', { widthPct: 42, bold: true }),
                  formalCell12pt(data.totalRespuestasValidas || '', { widthPct: 58 }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Respuestas favorables', { widthPct: 42, bold: true }),
                  formalCell12pt(data.respuestasFavorables || '', { widthPct: 58 }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Resultado', { widthPct: 42, bold: true }),
                  formalCell12pt(efectividadCellText, {
                    widthPct: 58,
                    bold: Boolean(efectividadCellText),
                  }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Meta establecida', { widthPct: 42, bold: true }),
                  formalCell12pt(data.efectividadMetaEstablecida || '', { widthPct: 58 }),
                ],
              }),
              new TableRow({
                children: [
                  formalCell12pt('Análisis del resultado', { widthPct: 42, bold: true }),
                  formalCell12pt(data.efectividadAnalisisResultado || '\n\n', {
                    widthPct: 58,
                    multilinePreserve: true,
                  }),
                ],
              }),
            ],
          }),

          // 5. CONSOLIDADO DE LOS INDICADORES
          formalSectionHeading12pt('5. CONSOLIDADO DE LOS INDICADORES'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            rows: [
              new TableRow({
                tableHeader: true,
                cantSplit: true,
                children: [
                  formalCell12pt('Indicador', { widthPct: 24, header: true }),
                  formalCell12pt('Aspecto evaluado', { widthPct: 48, header: true }),
                  formalCell12pt('Resultado', {
                    widthPct: 28,
                    header: true,
                    align: AlignmentType.CENTER,
                  }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Eficacia', { widthPct: 24, bold: true }),
                  formalCell12pt('Cumplimiento de las actividades.', { widthPct: 48 }),
                  formalCell12pt(eficaciaCellText, {
                    widthPct: 28,
                    align: AlignmentType.CENTER,
                    bold: Boolean(eficaciaCellText),
                  }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Eficiencia', { widthPct: 24, bold: true }),
                  formalCell12pt('Aprovechamiento de los recursos.', { widthPct: 48 }),
                  formalCell12pt(eficienciaCellText, {
                    widthPct: 28,
                    align: AlignmentType.CENTER,
                    bold: Boolean(eficienciaCellText),
                  }),
                ],
              }),
              new TableRow({
                cantSplit: true,
                children: [
                  formalCell12pt('Efectividad', { widthPct: 24, bold: true }),
                  formalCell12pt('Aporte al bienestar de los trabajadores.', { widthPct: 48 }),
                  formalCell12pt(efectividadCellText, {
                    widthPct: 28,
                    align: AlignmentType.CENTER,
                    bold: Boolean(efectividadCellText),
                  }),
                ],
              }),
            ],
          }),

          // 6. LOGROS ALCANZADOS
          formalSectionHeading12pt('6. LOGROS ALCANZADOS'),
          buildWritableBox12pt(
            data.logrosAlcanzados || '',
            'Espacio para describir los principales logros del Plan de Bienestar.'
          ),

          // 7. DIFICULTADES PRESENTADAS
          formalSectionHeading12pt('7. DIFICULTADES PRESENTADAS'),
          buildWritableBox12pt(
            data.dificultadesPresentadas || '',
            'Espacio para registrar las dificultades que se presentaron durante el desarrollo de las actividades.'
          ),

          // 8. ASPECTOS POR MEJORAR
          formalSectionHeading12pt('8. ASPECTOS POR MEJORAR'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            rows: [
              new TableRow({
                tableHeader: true,
                cantSplit: true,
                children: [
                  formalCell12pt('Aspecto por mejorar', { widthPct: 30, header: true }),
                  formalCell12pt('Acción propuesta', { widthPct: 34, header: true }),
                  formalCell12pt('Responsable', { widthPct: 18, header: true }),
                  formalCell12pt('Fecha prevista', {
                    widthPct: 18,
                    header: true,
                    align: AlignmentType.CENTER,
                  }),
                ],
              }),
              ...mejorasRows.map(
                (row) =>
                  new TableRow({
                    cantSplit: true,
                    children: [
                      formalCell12pt(row.aspectoPorMejorar || '', { widthPct: 30 }),
                      formalCell12pt(row.accionPropuesta || '', { widthPct: 34 }),
                      formalCell12pt(row.responsable?.trim() || 'Gerente', { widthPct: 18 }),
                      formalCell12pt(row.fechaPrevista || '', {
                        widthPct: 18,
                        align: AlignmentType.CENTER,
                      }),
                    ],
                  })
              ),
            ],
          }),

          // 9. CONCLUSIONES
          formalSectionHeading12pt('9. CONCLUSIONES'),
          buildWritableBox12pt(
            data.conclusiones || '',
            'Espacio para presentar la valoración general del desarrollo del Plan de Bienestar.'
          ),

          // 10. SOPORTES Y EVIDENCIAS
          formalSectionHeading12pt('10. SOPORTES Y EVIDENCIAS'),
          buildWritableBox12pt(
            data.soportesEvidencias || '',
            'Espacio para relacionar los informes de actividades, registros de asistencia, encuestas, fotografías y soportes presupuestales.'
          ),

          // 11. FIRMA DEL RESPONSABLE
          formalSectionHeading12pt('11. FIRMA DEL RESPONSABLE'),
          pText(
            `Nombre: ${data.firmaNombre?.trim() || '__________________________________'}`
          ),
          pText(`Cargo: ${data.firmaCargo?.trim() || 'Gerente'}`),
          pText(
            `Firma: ${data.firmaConstancia?.trim() || '___________________________________'}`
          ),
          pText(`Fecha: ${data.firmaFecha?.trim() || '___________________________________'}`),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  return {
    blob,
    filename: '13_Modelo_Informe_Final_Plan_Bienestar_Frikaz.docx',
  };
}
