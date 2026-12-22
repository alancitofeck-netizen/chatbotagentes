import type { MiniAppLeadDetail, MiniAppDetail } from "@/lib/miniApps/queries";
import type { DiagnosticoQuestion } from "@/lib/miniApps/diagnosticoDefaults";
import type { DiagnosticoRetiroQuestion } from "@/lib/miniApps/diagnosticoRetiroDefaults";
import { getDiagnosticoSolidezTier, DIAGNOSTICO_SOLIDEZ_DIMS } from "@/lib/miniApps/diagnosticoSolidezDefaults";
import { TEST_EMERGENCIA_DIMENSION_LABELS, type TestEmergenciaDimension } from "@/lib/miniApps/testEmergenciaDefaults";
import { DIAGNOSTICO_SALUD_PILLAR_LABELS, type DiagnosticoSaludPillar } from "@/lib/miniApps/diagnosticoSaludDefaults";
import type { ResponseViewModel } from "./types";

/** Mismos labels que LeadDetailDrawer.tsx (duplicados a propósito — ese
 * archivo es "use client" y este normalizador debe poder importarse desde un
 * Server Component sin arrastrar nada de cliente). Fallback genérico para
 * cualquier templateKey sin preguntas reales (Simulador, Calculadora, App
 * Vinculada — son calculadoras, no cuestionarios). */
const GENERIC_FIELD_LABELS: Record<string, string> = {
  // Resumen en una línea que mandan las apps vinculadas (p. ej. las de Patricia Luna): va primero.
  resultado: "Resultado de la simulación",
  edad: "Edad",
  edad_retiro: "Edad de retiro",
  ahorro_mensual: "Ahorro mensual",
  ingreso_actual: "Ingreso actual",
  fondo_estimado: "Fondo estimado",
  fondo_rango_bajo: "Fondo (rango bajo)",
  fondo_rango_alto: "Fondo (rango alto)",
  renta_mensual_estimada: "Renta mensual estimada",
  regimen: "Régimen",
  retiro_deseado: "Retiro deseado",
  sueldo_mensual: "Sueldo mensual",
  semanas_cotizadas: "Semanas cotizadas",
  pension_estimada: "Pensión estimada",
  meta: "Meta",
  brecha: "Brecha",
  email: "Correo electrónico",
  notas: "Notas",
  score: "Puntaje",
  level: "Nivel",
  perfil: "Perfil",
  theme: "Tema de interés",
  areas: "Desglose por área",
  answers: "Respuestas (índices)",
  recomendaciones: "Recomendaciones",
  edad_hijo: "Edad del hijo/a",
  edad_universidad: "Edad de inicio de universidad",
  anos_restantes: "Años restantes",
  duracion_carrera: "Duración de la carrera",
  tipo_universidad: "Tipo de universidad",
  costo_actual_estimado: "Costo actual estimado",
  costo_futuro_estimado: "Costo futuro proyectado",
  capital_proyectado: "Capital proyectado",
  brecha_estimada: "Brecha estimada",
  meta_mensual_estimada: "Meta mensual estimada",
  moneda: "Moneda",
  score_preparacion: "Puntaje de preparación",
  categorias_completadas: "Categorías completadas",
  conteos: "Cantidades por categoría",
  emergency_score: "Emergency Readiness Score",
  score_reserva: "Reserva",
  score_liquidez: "Liquidez",
  score_resiliencia: "Resiliencia",
  score_proteccion: "Protección",
  meses_respaldo_categoria: "Meses de respaldo",
  numero_dependientes: "Dependientes económicos",
  // Formulario de Referidos (Sujey): preguntas tipo Typeform, respuestas ya en texto.
  fecha_nacimiento: "Fecha de nacimiento",
  pareja_hijos: "Pareja e hijos",
  dependientes_economicos: "Dependen económicamente",
  prioridad_1: "Prioridad 1",
  prioridad_2: "Prioridad 2",
  prioridad_3: "Prioridad 3",
  forma_de_trabajo: "Cómo trabaja",
  edad_retiro_deseada: "Edad a la que quiere retirarse",
  productos_actuales: "Productos que tiene hoy",
  origen_seguro_vida: "Su seguro de vida",
  paga_a_credito: "Paga algo a crédito",
  que_paga_a_credito: "Qué está pagando",
  rango_ingreso_mensual: "Ingreso mensual aproximado",
  asesoria_aceptada: "Acepta la asesoría",
  financial_score: "Financial Score",
  score_ahorro: "Ahorro",
  score_deuda: "Deuda",
  score_retiro: "Retiro",
  score_patrimonio: "Patrimonio",
  // Calculadora de Ahorro Fiscal (ejercicioFiscal llega en camelCase tal cual lo manda la plantilla).
  ejercicioFiscal: "Ejercicio fiscal",
  situacion_fiscal: "Situación fiscal",
  ingreso_anual: "Ingreso anual",
  isr_retenido: "ISR retenido",
  deducciones_aplicadas: "Deducciones aplicadas",
  colegiaturas_nivel: "Nivel de colegiatura",
  ppr_estado: "Estado del PPR",
  ppr_aplicada: "Aportación PPR aplicada",
  efi_aplicada: "Aportación Art. 185 aplicada",
  base_gravable_estimada: "Base gravable estimada",
  isr_sin_estrategia: "ISR sin estrategia",
  isr_con_estrategia: "ISR con estrategia",
  ahorro_fiscal_estimado: "Ahorro fiscal estimado",
  saldo_estimado: "Saldo estimado",
  tasa_marginal: "Tasa marginal",
  opportunity_level: "Nivel de oportunidad",
  anos_aportacion: "Años de aportación",
  total_aportado: "Total aportado",
  rendimiento_anual: "Rendimiento anual estimado",
  objetivo: "Objetivo principal",
  interes_urgencia: "Urgencia declarada",
  // Simuladores de retiro vinculados (p. ej. "Simulador de Retiro - Luis Morelos").
  aportacion_mensual: "Aportación mensual",
  aportacion_hasta_edad: "Aporta hasta los (edad)",
  patrimonio_proyectado: "Patrimonio proyectado",
  ingreso_mensual_estimado: "Ingreso mensual estimado",
  escenario_aportar_1000_mas: "Escenario: aportar $1,000 más al mes",
  escenario_empezar_3_anos_despues: "Escenario: empezar 3 años después",
  escenario_retirarse_3_anos_despues: "Escenario: retirarse 3 años más tarde",
  diagnostico_lo_que_hace_bien: "Diagnóstico: lo que está haciendo bien",
  diagnostico_oportunidad: "Diagnóstico: oportunidad de mejora",
  recomendacion: "Recomendación del asesor",
  asesor: "Asesor",
  origen: "Origen",
  tipo_constructor: "Quién construye la meta",
  titular_1_edad: "Edad del titular 1",
  titular_1_sexo: "Sexo del titular 1",
  titular_2_edad: "Edad del titular 2",
  titular_2_sexo: "Sexo del titular 2",
  recomendado_por: "¿Le recomendaron la calculadora?",
  utm_source: "Fuente (UTM)",
  utm_medium: "Medio (UTM)",
  utm_campaign: "Campaña (UTM)",
  utm_content: "Contenido (UTM)",
  utm_term: "Término (UTM)",
  tipo_cobertura: "A quién quiere proteger",
  ubicacion: "Ubicación",
  objetivo_proteccion: "Qué busca principalmente",
  costo_esencial_mensual: "Protección Esencial (mensual)",
  costo_esencial_anual: "Protección Esencial (anual)",
  costo_equilibrada_mensual: "Protección Equilibrada (mensual)",
  costo_equilibrada_anual: "Protección Equilibrada (anual)",
  costo_mayor_mensual: "Mayor Protección (mensual)",
  costo_mayor_anual: "Mayor Protección (anual)",
  deducible_esencial: "Protección Esencial (deducible)",
  coaseguro_esencial: "Protección Esencial (coaseguro)",
  deducible_equilibrada: "Protección Equilibrada (deducible)",
  coaseguro_equilibrada: "Protección Equilibrada (coaseguro)",
  deducible_mayor: "Mayor Protección (deducible)",
  coaseguro_mayor: "Mayor Protección (coaseguro)",
  // App Vinculada — Simulador Vida Mujer (Luis Morelos)
  producto: "Producto",
  plazo: "Plazo",
  tasa_anual_hipotetica: "Tasa hipotética anual (ejemplo educativo)",
  valor_futuro_hipotetico: "Valor futuro hipotético",
  crecimiento_hipotetico: "Crecimiento hipotético",
  acepta_comunicaciones: "Acepta comunicaciones comerciales",
  // App Vinculada — Formulario Pre-Cita (agentes/asesores)
  estado: "Estado del guardado",
  fit: "Fit",
  equipo: "Equipo",
  experiencia: "Experiencia",
  aseguradora: "Aseguradora",
  producto_interes: "Producto de interés",
  produccion_mensual: "Producción mensual (pólizas)",
  origen_clientes: "Origen de clientes",
  problema_principal: "Principal reto",
  porcentaje_cierre: "% de citas que cierra",
  ya_intento: "Ya intentó",
  objetivo_6_12_meses: "Objetivo (6-12 meses)",
  urgencia: "Urgencia declarada",
  preguntas_sugeridas: "Preguntas sugeridas para la llamada",
  nota_prospecto: "Nota del prospecto",
  dia_preferido: "Día preferido",
  horario_preferido: "Horario preferido",
  referidoPor: "Referido por",
  // App Vinculada — herramientas de Patricia Luna. Reusan las claves de arriba (cotizador GMM, meta
  // universitaria, simulador de retiro, Vida Mujer); estas son solo las que no existían.
  beneficiario: "A quién quiere proteger",
  cobertura_interes: "Cobertura opcional de interés",
  crecimiento_estimado: "Crecimiento estimado",
  equivalente_mensual_universidad: "Equivale por mes de universidad",
  recommended: "¿Le recomendaron la calculadora?",
};

/** Claves técnicas que mandan las plantillas o el SDK (identificadores internos, sesión, página de
 * origen, la casilla del formulario). No le dicen nada al asesor, así que no se muestran. */
const SKIP_GENERIC_KEYS = new Set([
  "bundle_version",
  "answers",
  "recurso",
  "agenteID",
  "agente_id",
  "growthlink_session_id",
  "pagina_origen",
  "consent",
  "consentimiento",
  // La casilla de consentimiento de HTML subidos, tal como la lee la captura automática del SDK.
  "leadConsent",
  "lead-consent",
]);

/** Valores guardados como códigos que se muestran como texto. */
const VALUE_LABELS: Record<string, Record<string, string>> = {
  ppr_estado: { si: "Ya tiene PPR", no: "No tiene PPR", evaluando: "Lo está evaluando" },
  situacion_fiscal: {
    sueldos: "Sueldos y salarios",
    honorarios: "Servicios profesionales / honorarios",
    empresarial: "Actividad empresarial",
    arrendamiento: "Arrendamiento",
    mixtos: "Ingresos mixtos",
    otro: "Otro",
  },
  opportunity_level: { HIGH: "Alta", MEDIUM: "Media", LOW: "Baja" },
  colegiaturas_nivel: {
    preescolar: "Preescolar",
    primaria: "Primaria",
    secundaria: "Secundaria",
    profesionalTecnico: "Profesional técnico",
    bachillerato: "Bachillerato",
  },
};

/** Números que no llevan separador de miles (un año se lee "2026", no "2,026"). */
const PLAIN_NUMBER_KEYS = new Set(["ejercicioFiscal", "anio", "year"]);

/** Orden de presentación: el de GENERIC_FIELD_LABELS (agrupa cada plantilla en un orden lógico); lo que
 * no tiene etiqueta va al final. La base guarda `data` como jsonb, que no conserva el orden de llegada. */
const LABEL_ORDER = new Map(Object.keys(GENERIC_FIELD_LABELS).map((key, i) => [key, i]));

/** Campos monetarios (pesos) del fallback genérico — mismo concepto que ya
 * usan simulador_retiro/calculadora_brecha_retiro (también caen acá, sin
 * normalizador propio), así que formatearlos con signo de moneda mejora esas
 * lecturas también, no solo las de "App Vinculada". */
const MONEY_FIELD_KEYS = new Set([
  "ahorro_mensual",
  "fondo_estimado",
  "fondo_rango_bajo",
  "fondo_rango_alto",
  "renta_mensual_estimada",
  "total_aportado",
  "costo_esencial_mensual",
  "costo_esencial_anual",
  "costo_equilibrada_mensual",
  "costo_equilibrada_anual",
  "costo_mayor_mensual",
  "costo_mayor_anual",
  "deducible_esencial",
  "deducible_equilibrada",
  "deducible_mayor",
  "valor_futuro_hipotetico",
  "crecimiento_hipotetico",
  "aportacion_mensual",
  "patrimonio_proyectado",
  "ingreso_mensual_estimado",
  "escenario_aportar_1000_mas",
  "escenario_empezar_3_anos_despues",
  "escenario_retirarse_3_anos_despues",
  // Calculadora de Ahorro Fiscal
  "ingreso_anual",
  "isr_retenido",
  "deducciones_aplicadas",
  "ppr_aplicada",
  "efi_aplicada",
  "base_gravable_estimada",
  "isr_sin_estrategia",
  "isr_con_estrategia",
  "ahorro_fiscal_estimado",
  "saldo_estimado",
]);

/** Campos que llegan como fracción (0.07 = 7%), no como porcentaje entero
 * — a diferencia de `score`/`overall`/etc., que ya llegan en escala 0-100. */
const PERCENT_FIELD_KEYS = new Set(["rendimiento_anual", "tasa_marginal"]);

/** Etiquetas legibles para DiagnosticoRetiroThemeKey (diagnosticoRetiroDefaults.ts)
 * — la pregunta de "objetivo" (sin puntos, solo tema) guarda la clave interna
 * en data.theme, nunca un texto ya formateado para mostrar. */
const THEME_LABELS: Record<string, string> = {
  mantener: "Mantener nivel de vida",
  patrimonio: "Patrimonio protegido",
  fiscal: "Eficiencia fiscal",
  liquidez: "Liquidez",
};

function formatGenericValue(key: string, value: unknown): string {
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (typeof value === "number") {
    if (PLAIN_NUMBER_KEYS.has(key)) return String(value);
    if (PERCENT_FIELD_KEYS.has(key)) return `${new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 }).format(value * 100)}%`;
    if (MONEY_FIELD_KEYS.has(key)) return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(value);
    return new Intl.NumberFormat("es-MX").format(value);
  }
  if (typeof value === "string") {
    const mapped = VALUE_LABELS[key]?.[value];
    if (mapped) return mapped;
    const lower = value.trim().toLowerCase();
    if (lower === "si" || lower === "sí" || lower === "yes" || lower === "true") return "Sí";
    if (lower === "no" || lower === "false") return "No";
  }
  if (Array.isArray(value)) {
    return value.map((v) => (typeof v === "object" && v !== null ? Object.values(v).join(" ") : String(v))).join(", ");
  }
  return String(value);
}

function normalizeDiagnosticoFinanciero(lead: MiniAppLeadDetail, config: { questions: DiagnosticoQuestion[] }): ResponseViewModel[] {
  const out: ResponseViewModel[] = [];
  const answers = Array.isArray(lead.data.answers) ? (lead.data.answers as (number | null)[]) : [];

  config.questions.forEach((q, i) => {
    const answerIndex = answers[i];
    const option = answerIndex !== null && answerIndex !== undefined ? q.options[answerIndex] : undefined;
    if (!option) return;
    out.push({ key: `q${i}`, question: q.text, answer: option.t, answerType: "choice", section: q.area || "Respuestas del diagnóstico", order: i });
  });

  pushDiagnosticoResult(out, lead, config.questions.length);
  return out;
}

function normalizeDiagnosticoRetiro(lead: MiniAppLeadDetail, config: { questions: DiagnosticoRetiroQuestion[] }): ResponseViewModel[] {
  const out: ResponseViewModel[] = [];
  const answers = Array.isArray(lead.data.answers) ? (lead.data.answers as (number | null)[]) : [];

  config.questions.forEach((q, i) => {
    const answerIndex = answers[i];
    const option = answerIndex !== null && answerIndex !== undefined ? q.options[answerIndex] : undefined;
    if (!option) return;
    out.push({ key: `q${i}`, question: q.text, answer: option.label, answerType: "choice", section: "Respuestas del diagnóstico", order: i });
  });

  pushDiagnosticoResult(out, lead, config.questions.length);
  return out;
}

/** Filas de resultado comunes a ambos diagnósticos — siempre derivadas de
 * `lead.data`, calculado server-side de forma autoritativa al momento del
 * envío (ver ingest.ts), nunca recalculado acá. */
function pushDiagnosticoResult(out: ResponseViewModel[], lead: MiniAppLeadDetail, questionCount: number) {
  const baseOrder = questionCount + 1;
  if (typeof lead.data.score === "number") {
    out.push({ key: "score", question: "Puntaje del diagnóstico", answer: `${lead.data.score}/100`, answerType: "field", section: "Resultado", order: baseOrder });
  }
  const perfil = lead.data.level ?? lead.data.perfil;
  if (typeof perfil === "string" && perfil) {
    out.push({ key: "perfil", question: "Perfil detectado", answer: perfil, answerType: "field", section: "Resultado", order: baseOrder + 1 });
  }
  if (Array.isArray(lead.data.areas) && lead.data.areas.length > 0) {
    const areas = lead.data.areas as { name?: string; pct?: number }[];
    const formatted = areas.filter((a) => a.name).map((a) => `${a.name}: ${a.pct}%`);
    if (formatted.length > 0) {
      out.push({ key: "areas", question: "Desglose por área", answer: formatted, answerType: "multi_choice", section: "Resultado", order: baseOrder + 2 });
    }
  }
  if (typeof lead.data.theme === "string" && lead.data.theme) {
    out.push({ key: "theme", question: "Objetivo declarado", answer: THEME_LABELS[lead.data.theme] ?? lead.data.theme, answerType: "field", section: "Resultado", order: baseOrder + 3 });
  }
  if (Array.isArray(lead.data.recomendaciones) && lead.data.recomendaciones.length > 0) {
    const recos = (lead.data.recomendaciones as unknown[]).filter((r): r is string => typeof r === "string" && r.trim() !== "");
    if (recos.length > 0) {
      out.push({ key: "recomendaciones", question: "Recomendaciones", answer: recos, answerType: "multi_choice", section: "Resultado", order: baseOrder + 4 });
    }
  }
  if (Array.isArray(lead.data.answers) && lead.data.answers.length > 0) {
    out.push({ key: "answers", question: "Respuestas (índices)", answer: lead.data.answers, answerType: "multi_choice", section: "Resultado", order: baseOrder + 5 });
  }
}

/** "Diagnóstico de Solidez Financiera" — a diferencia de los otros dos
 * diagnósticos, no hay preguntas configuradas en `miniApp.config` (el
 * cuestionario es fijo, no editable por asesor — ver
 * diagnosticoSolidezDefaults.ts), así que acá alcanza con `lead.data`, ya
 * guardada con pregunta+respuesta real por ingest.ts (nunca el `scores`/
 * `resultado` crudo que mandó el navegador). */
function normalizeDiagnosticoSolidez(lead: MiniAppLeadDetail): ResponseViewModel[] {
  const out: ResponseViewModel[] = [];
  const answers = Array.isArray(lead.data.answers)
    ? (lead.data.answers as { question?: unknown; dim?: unknown; dimLabel?: unknown; respuesta?: unknown }[])
    : [];

  answers.forEach((a, i) => {
    if (typeof a.question !== "string" || typeof a.respuesta !== "string") return;
    out.push({
      key: `q${i}`,
      question: a.question,
      answer: a.respuesta,
      answerType: "choice",
      section: typeof a.dimLabel === "string" ? a.dimLabel : "Diagnóstico",
      order: i,
    });
  });

  const baseOrder = answers.length + 1;
  if (typeof lead.data.overall === "number") {
    const tier = getDiagnosticoSolidezTier(lead.data.overall);
    out.push({ key: "overall", question: "Puntaje general", answer: `${lead.data.overall}/100`, answerType: "field", section: "Resultado", order: baseOrder });
    out.push({ key: "tier", question: tier.name, answer: tier.desc, answerType: "field", section: "Resultado", order: baseOrder + 1 });
  }
  if (lead.data.scores && typeof lead.data.scores === "object") {
    const scores = lead.data.scores as Record<string, number>;
    const formatted = Object.entries(scores)
      .sort(([, a], [, b]) => b - a)
      .map(([dim, score]) => `${DIAGNOSTICO_SOLIDEZ_DIMS[dim] ?? dim}: ${score}%`);
    if (formatted.length > 0) {
      out.push({ key: "scoresPorArea", question: "Puntuación por área", answer: formatted, answerType: "multi_choice", section: "Resultado", order: baseOrder + 2 });
    }
  }
  if (Array.isArray(lead.data.areasAtencion) && lead.data.areasAtencion.length > 0) {
    const areas = lead.data.areasAtencion as { dimLabel?: string; score?: number }[];
    const formatted = areas.filter((a) => a.dimLabel).map((a) => `${a.dimLabel}: ${a.score}%`);
    if (formatted.length > 0) {
      out.push({ key: "areasAtencion", question: "Áreas de atención", answer: formatted, answerType: "multi_choice", section: "Resultado", order: baseOrder + 3 });
    }
  }
  const fortaleza = lead.data.fortalezaPrincipal as { dimLabel?: string; score?: number } | null | undefined;
  if (fortaleza?.dimLabel) {
    out.push({ key: "fortaleza", question: "Fortaleza principal", answer: `${fortaleza.dimLabel}: ${fortaleza.score}%`, answerType: "field", section: "Resultado", order: baseOrder + 4 });
  }

  return out;
}

const KIT_EMERGENCIA_CATEGORY_LABELS: Record<string, string> = {
  familia: "Familia",
  seguros: "Seguros",
  patrimonio: "Patrimonio",
  deudas: "Deudas",
  documentos: "Documentos",
  contactos: "Contactos",
};

const KIT_EMERGENCIA_COUNT_LABELS: Record<string, string> = {
  familiares: "Familiares",
  seguros: "Seguros",
  activos: "Activos",
  deudas: "Deudas",
  documentos: "Documentos localizados",
  contactos: "Contactos clave",
};

/** "Kit de Emergencia Financiera Familiar" — a diferencia de las
 * calculadoras (Solidez, Meta Universitaria), acá no hay preguntas/
 * respuestas individuales que mostrar: por diseño del propio archivo
 * (privacidad), el detalle financiero de la familia nunca sale del
 * navegador — solo llega un puntaje agregado, las categorías completadas y
 * conteos por categoría (ver kitEmergenciaDefaults.ts). `conteos` es un
 * objeto anidado — el fallback genérico (normalizeGeneric) lo mostraría
 * como "[object Object]" si cayera ahí, por eso tiene caso propio. */
function normalizeKitEmergencia(lead: MiniAppLeadDetail): ResponseViewModel[] {
  const out: ResponseViewModel[] = [];

  if (typeof lead.data.score_preparacion === "number") {
    out.push({ key: "score", question: "Puntaje de preparación", answer: `${lead.data.score_preparacion}/100`, answerType: "field", section: "Resultado", order: 0 });
  }

  if (Array.isArray(lead.data.categorias_completadas) && lead.data.categorias_completadas.length > 0) {
    const formatted = (lead.data.categorias_completadas as unknown[])
      .filter((c): c is string => typeof c === "string")
      .map((c) => KIT_EMERGENCIA_CATEGORY_LABELS[c] ?? c);
    if (formatted.length > 0) {
      out.push({ key: "categorias", question: "Categorías completadas", answer: formatted, answerType: "multi_choice", section: "Resultado", order: 1 });
    }
  }

  if (lead.data.conteos && typeof lead.data.conteos === "object") {
    const conteos = lead.data.conteos as Record<string, number>;
    const formatted = Object.entries(conteos)
      .filter(([, n]) => typeof n === "number")
      .map(([key, n]) => `${KIT_EMERGENCIA_COUNT_LABELS[key] ?? key}: ${n}`);
    if (formatted.length > 0) {
      out.push({ key: "conteos", question: "Cantidades por categoría", answer: formatted, answerType: "multi_choice", section: "Resultado", order: 2 });
    }
  }

  return out;
}

/** "Test de Preparación para Emergencias Financieras" — a diferencia de los
 * Diagnósticos, no hay preguntas/respuestas individuales que reconstruir
 * (ver testEmergenciaDefaults.ts: SEND_DETAILED_RESPONSES viene en `false`
 * por diseño del archivo original, así que `lead.data` nunca trae
 * respuesta por respuesta) — solo el score agregado, las 4 dimensiones y
 * las prioridades detectadas, ya saneados server-side. `prioridad_1/2/3`
 * guardan la clave interna de dimensión (reserva/liquidez/resiliencia/
 * proteccion), nunca un texto ya formateado, por eso necesitan mapearse acá
 * como THEME_LABELS ya hace para `theme`. */
function normalizeTestEmergencia(lead: MiniAppLeadDetail): ResponseViewModel[] {
  const out: ResponseViewModel[] = [];

  if (typeof lead.data.emergency_score === "number") {
    out.push({ key: "score", question: "Emergency Readiness Score", answer: `${lead.data.emergency_score}/100`, answerType: "field", section: "Resultado", order: 0 });
  }

  const dims: { key: TestEmergenciaDimension; field: string }[] = [
    { key: "reserva", field: "score_reserva" },
    { key: "liquidez", field: "score_liquidez" },
    { key: "resiliencia", field: "score_resiliencia" },
    { key: "proteccion", field: "score_proteccion" },
  ];
  const dimFormatted = dims
    .filter((d) => typeof lead.data[d.field] === "number")
    .map((d) => `${TEST_EMERGENCIA_DIMENSION_LABELS[d.key]}: ${lead.data[d.field]}/100`);
  if (dimFormatted.length > 0) {
    out.push({ key: "dims", question: "Tus 4 dimensiones", answer: dimFormatted, answerType: "multi_choice", section: "Resultado", order: 1 });
  }

  if (typeof lead.data.meses_respaldo_categoria === "string" && lead.data.meses_respaldo_categoria) {
    out.push({ key: "meses", question: "Meses de respaldo", answer: lead.data.meses_respaldo_categoria, answerType: "field", section: "Resultado", order: 2 });
  }

  if (typeof lead.data.numero_dependientes === "number") {
    out.push({ key: "dependientes", question: "Dependientes económicos", answer: String(lead.data.numero_dependientes), answerType: "field", section: "Resultado", order: 3 });
  }

  const prioridades = ["prioridad_1", "prioridad_2", "prioridad_3"]
    .map((f) => lead.data[f])
    .filter((v): v is TestEmergenciaDimension => typeof v === "string" && v in TEST_EMERGENCIA_DIMENSION_LABELS)
    .map((v) => TEST_EMERGENCIA_DIMENSION_LABELS[v]);
  if (prioridades.length > 0) {
    out.push({ key: "prioridades", question: "Tres puntos que conviene fortalecer", answer: prioridades, answerType: "multi_choice", section: "Resultado", order: 4 });
  }

  return out;
}

/** "Diagnóstico de Salud Financiera" — mismo caso que Test de Preparación:
 * sin preguntas/respuestas individuales que reconstruir (SEND_DETAILED_RESPONSES
 * en `false` por diseño, ver diagnosticoSaludDefaults.ts), solo el score
 * agregado, los 6 pilares y las prioridades, ya saneados server-side. A
 * diferencia de Test de Preparación, un pilar puede legítimamente venir en
 * `null` ("No aplica") — se omite del listado de dimensiones en vez de
 * mostrar un falso "0/100". */
function normalizeDiagnosticoSalud(lead: MiniAppLeadDetail): ResponseViewModel[] {
  const out: ResponseViewModel[] = [];

  if (typeof lead.data.financial_score === "number") {
    out.push({ key: "score", question: "Financial Score", answer: `${lead.data.financial_score}/100`, answerType: "field", section: "Resultado", order: 0 });
  }

  const pillars: { key: DiagnosticoSaludPillar; field: string }[] = [
    { key: "liquidez", field: "score_liquidez" },
    { key: "ahorro", field: "score_ahorro" },
    { key: "deuda", field: "score_deuda" },
    { key: "proteccion", field: "score_proteccion" },
    { key: "retiro", field: "score_retiro" },
    { key: "patrimonio", field: "score_patrimonio" },
  ];
  const pillarsFormatted = pillars
    .filter((p) => typeof lead.data[p.field] === "number")
    .map((p) => `${DIAGNOSTICO_SALUD_PILLAR_LABELS[p.key]}: ${lead.data[p.field]}/100`);
  if (pillarsFormatted.length > 0) {
    out.push({ key: "pillars", question: "Tus 6 pilares", answer: pillarsFormatted, answerType: "multi_choice", section: "Resultado", order: 1 });
  }

  const prioridades = ["prioridad_1", "prioridad_2", "prioridad_3"]
    .map((f) => lead.data[f])
    .filter((v): v is DiagnosticoSaludPillar => typeof v === "string" && v in DIAGNOSTICO_SALUD_PILLAR_LABELS)
    .map((v) => DIAGNOSTICO_SALUD_PILLAR_LABELS[v]);
  if (prioridades.length > 0) {
    out.push({ key: "prioridades", question: "Si mejoraras solamente 3 cosas…", answer: prioridades, answerType: "multi_choice", section: "Resultado", order: 2 });
  }

  return out;
}

function normalizeGeneric(lead: MiniAppLeadDetail): ResponseViewModel[] {
  return Object.entries(lead.data)
    .filter(([key, value]) => !SKIP_GENERIC_KEYS.has(key) && value !== null && value !== undefined && value !== "")
    .map(([key, value], i) => ({
      key,
      question: GENERIC_FIELD_LABELS[key] ?? key,
      answer: formatGenericValue(key, value),
      answerType: "field" as const,
      section: "Datos",
      order: LABEL_ORDER.get(key) ?? LABEL_ORDER.size + i,
    }))
    .sort((a, b) => a.order - b.order);
}

/** Reconstruye pregunta+respuesta real para los dos tipos de Diagnóstico
 * (cruzando `miniApp.config.questions` con `lead.data.answers`, mismo patrón
 * que responseExtraction.ts pero contra el shape de config de Mini Apps) —
 * para cualquier otro templateKey (calculadoras sin preguntas reales) cae al
 * listado genérico de `lead.data` ya existente en LeadDetailDrawer.tsx. */
export function normalizeMiniAppLeadResponses(lead: MiniAppLeadDetail, miniApp: MiniAppDetail | null): ResponseViewModel[] {
  if (miniApp?.templateKey === "diagnostico_financiero") {
    return normalizeDiagnosticoFinanciero(lead, miniApp.config);
  }
  if (miniApp?.templateKey === "diagnostico_financiero_retiro") {
    return normalizeDiagnosticoRetiro(lead, miniApp.config);
  }
  if (miniApp?.templateKey === "diagnostico_solidez_financiera") {
    return normalizeDiagnosticoSolidez(lead);
  }
  if (miniApp?.templateKey === "kit_emergencia_financiera_familiar") {
    return normalizeKitEmergencia(lead);
  }
  if (miniApp?.templateKey === "test_preparacion_emergencia_financiera") {
    return normalizeTestEmergencia(lead);
  }
  if (miniApp?.templateKey === "diagnostico_salud_financiera") {
    return normalizeDiagnosticoSalud(lead);
  }
  return normalizeGeneric(lead);
}
