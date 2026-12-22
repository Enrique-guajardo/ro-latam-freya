import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Shield,
  Swords,
  Sparkles,
  Clock,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Circle,
  Skull,
  UserPlus,
  Trash2,
  Download,
  Upload,
  Database,
  LogOut,
  LogIn,
  KeyRound,
  CalendarCheck,
  History,
  MapPin,
  Plus,
  Edit3,
  AlertTriangle,
  Sliders,
  X,
  RefreshCw,
  BookOpen,
  Backpack,
  Compass,
  CheckSquare,
  Square,
  ListChecks,
  Languages,
  Save,
  ArrowRight,
  ArrowLeft,
  Users,
  Crown,
  Home,
  Video,
  MessageSquare,
  Settings,
  FolderKanban,
} from 'lucide-react';

// ---------------------------------------------------------------------------
// Firebase SDK Dynamic Loader & Cloud Firestore Persistence Layer
// ---------------------------------------------------------------------------
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCNuOo-M5r0m0XSUHWUY6gn9eTAsGZ4A_E',
  authDomain: 'rola-tracking-rfl.firebaseapp.com',
  projectId: 'rola-tracking-rfl',
  storageBucket: 'rola-tracking-rfl.firebasestorage.app',
  messagingSenderId: '372341183165',
  appId: '1:372341183165:web:c64d1cffa6395593691dd4',
};

const FIREBASE_CONFIG_STORAGE_KEY = 'ro_latam_freya_firebase_config_v1';
const LOCAL_STATE_STORAGE_KEY = 'ro_latam_freya_local_state_v6';
const ADMIN_ACCOUNT_STORAGE_KEY = 'ro_latam_freya_admin_account_v1';
const LANG_STORAGE_KEY = 'ro_latam_freya_lang_v1';

const DEFAULT_ADMIN_HANDLES = ['ratafoxlimited'];

const MAX_BASE_LEVEL = 250;
const MAX_JOB_LEVEL = 70;

const JOB_TIERS = [
  { id: '1st-2nd', label: '1st / 2nd / Expanded / Doram', minLv: 1, maxLv: 99 },
  { id: '3rd', label: '3rd Class', minLv: 99, maxLv: 175 },
  { id: '4th', label: '4th Class', minLv: 200, maxLv: 250 },
];

const CLASSES_BY_TIER = {
  '1st-2nd': [
    'Knight',
    'Crusader',
    'Wizard',
    'Sage',
    'Priest',
    'Monk',
    'Hunter',
    'Bard',
    'Dancer',
    'Assassin',
    'Rogue',
    'Blacksmith',
    'Alchemist',
    'Super Novice',
    'Summoner (Doram)',
  ],
  '3rd': [
    'Rune Knight',
    'Royal Guard',
    'Warlock',
    'Sorcerer',
    'Arch Bishop',
    'Sura',
    'Ranger',
    'Minstrel',
    'Wanderer',
    'Guillotine Cross',
    'Shadow Chaser',
    'Mechanic',
    'Genetic',
  ],
  '4th': [
    'Dragon Knight',
    'Imperial Guard',
    'Arch Mage',
    'Elemental Master',
    'Cardinal',
    'Inquisitor',
    'Windhawk',
    'Troubadour',
    'Trouvere',
    'Shadow Cross',
    'Abyss Chaser',
    'Meister',
    'Biolo',
  ],
};

function getClassesForBaseLevel(baseLevel, isTranscendent = false) {
  const lv = Math.max(1, Math.min(MAX_BASE_LEVEL, Number(baseLevel) || 105));
  const baseList =
    lv >= 200
      ? [...CLASSES_BY_TIER['4th'], ...CLASSES_BY_TIER['3rd']]
      : lv >= 99
        ? [...CLASSES_BY_TIER['3rd'], ...CLASSES_BY_TIER['1st-2nd']]
        : [...CLASSES_BY_TIER['1st-2nd'], ...CLASSES_BY_TIER['3rd']];

  const unique = Array.from(new Set(baseList));
  return unique.map((cls) => ({
    value: cls,
    label: isTranscendent ? `${cls} (Transcendent)` : cls,
  }));
}

const ROLE_KEYS = [
  'tankPuller',
  'aoeDps',
  'ensembleSupport',
  'healerSupport',
  'escortGuard',
  'mvpHunter',
  'debuffUtility',
];

const GEAR_KEYS = [
  'edenSet',
  'ownGear',
  'boosterGear',
];

const isConfigValid = (cfg) =>
  Boolean(cfg && typeof cfg.apiKey === 'string' && cfg.apiKey.trim() && cfg.projectId && cfg.projectId.trim());

let firebaseModulePromise = null;
async function loadFirebaseModules() {
  if (typeof window !== 'undefined' && window.__RO_FIREBASE_SDK_OVERRIDE__) {
    return window.__RO_FIREBASE_SDK_OVERRIDE__;
  }
  if (!firebaseModulePromise) {
    firebaseModulePromise = Promise.all([
      import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js'),
    ]).then(([appMod, authMod, dbMod]) => ({
      initializeApp: appMod.initializeApp,
      getApps: appMod.getApps,
      getApp: appMod.getApp,
      getAuth: authMod.getAuth,
      signInWithEmailAndPassword: authMod.signInWithEmailAndPassword,
      createUserWithEmailAndPassword: authMod.createUserWithEmailAndPassword,
      signOut: authMod.signOut,
      onAuthStateChanged: authMod.onAuthStateChanged,
      getFirestore: dbMod.getFirestore,
      doc: dbMod.doc,
      getDoc: dbMod.getDoc,
      setDoc: dbMod.setDoc,
      collection: dbMod.collection,
      addDoc: dbMod.addDoc,
      getDocs: dbMod.getDocs,
      query: dbMod.query,
      orderBy: dbMod.orderBy,
      limit: dbMod.limit,
    }));
  }
  return firebaseModulePromise;
}

// ---------------------------------------------------------------------------
// Localized UI Copy (ES / PT-BR / EN) — Soft Pastel Palette
// ---------------------------------------------------------------------------
const UI_COPY = {
  es: {
    homeBtn: 'Inicio',
    routinesBtn: 'Rutinas',
    discordBtn: 'Discord',
    guidesBtn: 'Guías',
    fourthBtnDefault: 'A Definir',
    homeTitle: 'Centro de Operaciones RO LATAM',
    homeSubtitle: 'Accede a tu rutina paso a paso, al Discord del canal, a las guías de instancias y al 4.º módulo.',
    editHubTitleBtn: 'Editar Título',
    saveHubTitleBtn: 'Guardar Título',
    discordCardTitle: 'Discord del Canal',
    discordCardDesc: 'Coordina parties, horarios de booster, caza de MVPs y avisos de la comunidad.',
    openDiscordLink: 'Abrir Invitación de Discord',
    fourthCardTitle: 'Cuarto Botón (Por Definir)',
    fourthCardDesc: 'Espacio reservado para el próximo módulo que decidas sumar (calculadora, MVP tracker o clan).',
    guidesHeading: 'Guías de Instancias, Rutas y Videos',
    guidesSub: 'Colección de videos y guías de referencia para instancias, progresión y misiones.',
    watchGuideLink: 'Ver Video / Guía',
    adminPanelBtn: 'Panel Admin',
    adminPanelHeading: 'Panel de Administración Rápida (Solo Admin)',
    adminPanelSub: 'Gestiona título de portada, enlace de Discord, 4.º botón, videos de guías y Firebase Config.',
    hubTitleLabel: 'Nombre de la Página de Inicio',
    discordUrlLabel: 'URL de Discord del Canal',
    fourthLabelInput: 'Etiqueta del 4.º Botón',
    fourthDescInput: 'Descripción del 4.º Botón',
    fourthUrlInput: 'URL opcional del 4.º Botón',
    addGuideVideoTitle: 'Agregar Video / Guía a la Sección Guías',
    guideTitlePh: 'Título (ej. Guía Palacio de las Mágoas 120+)',
    guideCategoryPh: 'Categoría (ej. Instancia, Escolta, Booster)',
    guideUrlPh: 'URL de YouTube o guía',
    guideSummaryPh: 'Resumen breve del video o instancia',
    addGuideBtn: 'Publicar Guía',
    deleteGuideBtn: 'Quitar',
    roles: {
      tankPuller: 'Tank & Puller',
      aoeDps: 'DPS en Área (AoE)',
      ensembleSupport: 'Soporte Ensemble / Canciones',
      healerSupport: 'Healer & Soporte',
      escortGuard: 'Guardia de Escolta',
      mvpHunter: 'Cazador MVP / Burst',
      debuffUtility: 'Debuff / Strip & Utilidad',
    },
    gears: {
      edenSet: 'Equipo del Éden',
      ownGear: 'Equipo Propio',
      boosterGear: 'Equipo Booster / Alquiler',
    },
    transcendentLabel: '¿Es Trascendido?',
    yesTransc: 'Sí, Trascendido',
    noTransc: 'No Trascendido',
    savedRoutinesLabel: 'Rutinas Guardadas',
    selectSavedRoutinePh: 'Selecciona una rutina guardada...',
    routineNameLabel: 'Nombre de la Rutina',
    routineNamePh: 'Ej. Trío Freya 105/22 Fin de Semana',
    loadRoutineBtn: 'Cargar Rutina',
    deleteSavedRoutineBtn: 'Borrar Guardada',
    noSavedRoutinesMsg: 'Aún no hay rutinas guardadas. Genera o guarda una rutina para retomar luego.',
    trioBadge: 'Tope 250 / 70',
    subtitle: 'Asistente por pasos · EXP/Drop con VIP y Libros · Clases por Lv y Trascendencia · Rutinas guardadas',
    firebaseConfigAdmin: 'Config Firebase (Admin)',
    signOut: 'Salir',
    demoGuestMode: 'Modo Demo / Invitado',
    sessionScope: 'Sesión y Modo de Juego',
    serverLabel: 'Servidor',
    totalExpMultiplier: 'EXP Total Efectiva',
    totalDropPct: 'Drop Total Efectivo',
    partyAvg: 'Promedio Grupo',
    hoursLabel: 'Horas de juego',
    dailyQuestsShort: 'Quests Diarias',
    escortWipesShort: 'Wipes Escolta',
    ensembleCyclesShort: 'Ciclos Ensemble',
    emailPlaceholder: 'cuenta o correo (ej. ratafoxlimited)',
    passwordPlaceholder: 'contraseña',
    signIn: 'Entrar',
    signUp: 'Crear Cuenta',
    needAccount: '¿Sin cuenta?',
    haveAccount: '¿Ya tienes cuenta?',
    activeSession: 'Sesión activa',
    adminRole: 'Admin',
    memberRole: 'Jugador',
    setAdminBtn: 'Guardar Admin',
    adminInputPlaceholder: 'ratafoxlimited o correo admin',
    ensembleTitle: 'Timer Canción Ensemble (3 Minutos)',
    cyclesLabel: 'Ciclos',
    ensembleExpired: '¡Ventana de 3:00 completada! Renueva tu canción Ensemble ahora.',
    ensembleHint: 'Activo porque la rutina incluye rol/clase de Ensemble.',
    renew3m: 'Renovar 3:00',
    pause: 'Pausar',
    restart3m: 'Reiniciar 3:00',
    start3m: 'Iniciar 3m',
    reset: 'Reset',
    wipeCounterTitle: 'Contador de Wipes en Escolta',
    wipeBadge: 'Telemetría Escolta',
    wipeHint: 'Registra wipes del grupo o del escolta para ajustar ritmo y cierre del día.',
    addWipe: '+1 Wipe Escolta',
    tabRoutine: 'Rutina y Asistente',
    tabQuests: 'Quests Diarias',
    tabPrep: 'Buffs y Prep',
    tabRoster: 'Roster y Party',
    tabCatalog: 'Catálogo Spots/Quests',
    tabCheckin: 'Check-In Fin de Día',
    tabSources: 'Fuentes y Notas',
    openWizardBtn: 'Crear Rutina',
    wizardModalTitle: 'Asistente Paso a Paso para Crear Rutina',
    stepBadge: (s) => `Paso ${s} de 3`,
    nextStepBtn: 'Siguiente',
    prevStepBtn: 'Anterior',
    closeWizardBtn: 'Cerrar',
    step1Title: 'Paso 1: Servidor, EXP / Drop (Base, Evento y VIP) y Libros',
    chooseServer: 'Servidor RO LATAM',
    serverBaseExpPct: 'EXP Base Servidor (%)',
    serverEventExpPct: 'Bono Evento/Fin de Semana EXP (%)',
    serverBaseDropPct: 'Drop Base Servidor (%)',
    serverEventDropPct: 'Bono Evento/Fin de Semana Drop (%)',
    vipActive: '¿VIP Activo?',
    vipYes: 'Sí, VIP',
    vipNo: 'Sin VIP',
    vipExpPct: 'VIP EXP (%)',
    vipDropPct: 'VIP Drop (%)',
    bookActive: '¿Usa Libro Adicional?',
    bookYes: 'Sí, Libro',
    bookNo: 'Sin Libro',
    bookExpPct: 'Libro EXP (%)',
    bookDropPct: 'Libro Drop (%)',
    partyModeLabel: 'Modo de Juego',
    modeSolo: 'Solitario',
    modeDuo: 'Party Dúo',
    modeTrio: 'Trío Sincronizado',
    modeMvp: 'Caza MVP',
    focusModeLabel: 'Enfoque Principal',
    focusBalanced: 'Balanceado (Quests + Grind + Escolta)',
    focusQuests: 'Quests Diarias / Tablón',
    focusGrind: 'Grind / Instancias Pura',
    focusEscort: 'Misiones de Escolta',
    step2Title: 'Paso 2: Personajes, Clase por Nivel/Trascendencia, Nivel (Máx 250/70), Trabajo y Equipo',
    charCountLabel: 'Cantidad de personajes',
    useTrio105: 'Cargar Trío Base 105/22',
    charNameLabel: 'Nombre',
    charClassLabel: 'Clase',
    charBaseLabel: 'Lvl Base (máx 250)',
    charJobLabel: 'Lvl Job (máx 70)',
    charJobWorkLabel: 'Trabajo / Rol',
    charGearLabel: 'Equipo',
    step3Title: 'Paso 3: Nombre de Rutina, Horas Disponibles y Generar Rutina',
    hoursToPlayLabel: '¿Cuántas horas quieres jugar hoy?',
    hoursHint: (hrs, mins) => `${hrs} h (${mins} min) distribuidos en bloques de tiempo.`,
    generateAndSaveRoutine: 'Generar Rutina',
    saveRoutineBtn: 'Guardar Rutina',
    savedRoutineBanner: 'Rutina guardada y disponible para seleccionar luego.',
    mvpSuggestionHeading: 'Sugerencia de Caza MVP Según Cantidad de Integrantes',
    charGuidesHeading: 'Guía Sugerida por Personaje (Stats, Skills y Build)',
    statsLabel: 'Stats sugeridos',
    skillsLabel: 'Skills clave',
    buildLabel: 'Build sugerida',
    activeRoutineHeading: 'Bloques de Rutina Activos (Marca Completados para Descartar)',
    activeRoutineSub: (pending, total) =>
      `Quedan ${pending} bloques pendientes de ${total} generados. Al completar uno, se descarta de la lista activa.`,
    completedSectionHeading: 'Bloques Completados / Descartados Hoy',
    restoreBlock: 'Restaurar',
    markCompleted: 'Completado (Descartar)',
    finishAndAdvanceTitle: 'Cierre / Parada de Rutina: Actualiza Niveles (Máx 250/70) y Guarda para Nueva Rutina',
    finishAndAdvanceSub:
      'Cuando decidas detenerte, actualiza Lvl Base y Lvl Job y presiona "Guardar Avance y Generar Nueva Rutina". Quedará guardada para retomar.',
    saveAdvanceAndNewRoutine: 'Guardar Avance y Generar Nueva Rutina',
    advanceSavedMsg: 'Avance guardado y nueva rutina generada con niveles actualizados.',
    locationLabel: 'Mapa',
    naviLabel: 'Dirección / Navi',
    bracketLabel: 'Rango Lv',
    expLabel: 'EXP / Drop',
    ensembleTag: 'Ensemble 3m',
    escortTag: 'Riesgo Escolta',
    completed: 'Completado',
    questsHeading: 'Tracker de Quests Diarias y Tablón',
    questsSub: (done, total) => `Control de cuotas diarias y entregas (${done} de ${total} listas).`,
    resetQuests: 'Reiniciar Quests',
    zoneLabel: 'Zona',
    sourceLabel: 'Origen',
    focusLabel: 'Enfoque',
    doneBtn: 'Listo',
    completeBtn: 'Completar',
    addQuestTitle: 'Agregar Quest Diaria',
    questNamePh: 'Nombre de la quest',
    questZonePh: 'Zona o mapa',
    questBracketPh: 'Rango Lv (ej. 105-130)',
    addQuestBtn: 'Agregar Quest',
    prepHeading: 'Checklist de Buffs, Consumibles y Peso',
    prepSub: (ready, total) => `Verificación previa al pull para el grupo (${ready} de ${total} listos).`,
    ownerLabel: 'Responsable',
    addPrepTitle: 'Agregar Ítem de Preparación',
    prepLabelPh: 'Ítem de control (ej. Pergaminos / Peso < 50%)',
    prepOwnerPh: 'Personaje responsable',
    prepNotesPh: 'Nota opcional (cantidad o momento)',
    addPrepBtn: 'Agregar Ítem',
    rosterHeading: 'Roster de Personajes',
    rosterSub: 'Edita niveles (máx 250/70), clase, trascendencia, trabajo/rol, equipo y estado Booster.',
    baseLevel: 'Lvl Base (máx 250)',
    jobLevel: 'Lvl Job (máx 70)',
    baseExpPct: '% Base EXP',
    jobExpPct: '% Job EXP',
    baseProgress: 'Progreso Base EXP',
    jobProgress: 'Progreso Job EXP',
    boosterOn: 'Booster ACTIVO',
    boosterOff: 'Booster INACTIVO',
    addMemberTitle: 'Agregar Personaje',
    charNamePh: 'Nombre del personaje',
    addMemberBtn: 'Agregar',
    catalogHeading: 'Catálogo Editable de Spots, Instancias y Quests',
    catalogSub: 'Agrega o edita spots, dirección/Navi, rangos de nivel y misiones, o importa/exporta JSON.',
    exportJson: 'Exportar JSON',
    importJsonFile: 'Importar JSON',
    editBtn: 'Editar',
    deleteBtn: 'Eliminar',
    editSpotTitle: 'Editar Spot / Quest',
    addSpotTitle: 'Agregar Spot / Quest',
    cancelEdit: 'Cancelar',
    spotTitlePh: 'Título del spot o quest',
    spotMapPh: 'Nombre de mapa',
    spotNaviPh: 'Dirección / Navi (ej. /navi prontera 150/180)',
    minBaseShort: 'Min Base',
    maxBaseShort: 'Max Base',
    minsShort: 'Minutos',
    ensembleCheck: 'Ensemble 3m',
    escortCheck: 'Escolta',
    spotNotesPh: 'Notas de pull, elemento o entrega de quest...',
    saveChangesBtn: 'Guardar Cambios',
    addCatalogBtn: 'Agregar al Catálogo',
    jsonBufferTitle: 'Buffer de Importación / Exportación JSON',
    jsonBufferPh: 'Pega un arreglo JSON de spots o {"spots": [...]} y pulsa Aplicar JSON',
    applyJsonBtn: 'Aplicar JSON Pegado',
    checkinTitle: 'Check-In de Fin de Día',
    checkinSub: 'Guarda un registro de niveles, bloques completados, ciclos Ensemble y wipes en el historial.',
    blocksDoneRow: 'Bloques Completados',
    questsDoneRow: 'Quests Diarias Listas',
    ensembleCyclesRow: 'Ciclos Ensemble 3m',
    wipesRow: 'Wipes de Escolta',
    avgLevelRow: 'Promedio del Grupo',
    checkinNotePh: 'Notas de sesión, drops, tiempo restante o prioridad de mañana...',
    recordCheckinBtn: 'Registrar Check-In de Fin de Día',
    checkinSavedMsg: 'Check-in guardado en el historial.',
    historyTitle: 'Historial de Sesiones',
    entriesCount: (n) => `${n} registros`,
    sourcesHeading: 'Fuentes de Información y Notas de Referencia',
    sourcesSub: 'Separa avisos oficiales, wikis/bases comunitarias y datos editables del usuario.',
    editableInApp: 'Editable en Asistente / Catálogo / Roster / Quests / Prep',
  },
  pt: {
    homeBtn: 'Início',
    routinesBtn: 'Rotinas',
    discordBtn: 'Discord',
    guidesBtn: 'Guias',
    fourthBtnDefault: 'A Definir',
    homeTitle: 'Central de Operações RO LATAM',
    homeSubtitle: 'Acesse sua rotina passo a passo, o Discord do canal, os guias de instâncias e o 4.º módulo.',
    editHubTitleBtn: 'Editar Título',
    saveHubTitleBtn: 'Salvar Título',
    discordCardTitle: 'Discord do Canal',
    discordCardDesc: 'Combine grupos, horários de booster, caça de MVPs e avisos da comunidade.',
    openDiscordLink: 'Abrir Convite do Discord',
    fourthCardTitle: 'Quarto Botão (A Definir)',
    fourthCardDesc: 'Espaço reservado para o próximo recurso que você decidir adicionar (calculadora, MVP tracker ou clã).',
    guidesHeading: 'Guias de Instâncias, Rotas e Vídeos',
    guidesSub: 'Coleção de vídeos e guias de referência para instâncias, progressão e missões.',
    watchGuideLink: 'Ver Vídeo / Guia',
    adminPanelBtn: 'Painel Admin',
    adminPanelHeading: 'Painel de Administração Rápida (Só Admin)',
    adminPanelSub: 'Gerencie título da capa, link do Discord, 4.º botão, vídeos de guias e Config Firebase.',
    hubTitleLabel: 'Nome da Página Inicial',
    discordUrlLabel: 'URL do Discord do Canal',
    fourthLabelInput: 'Rótulo do 4.º Botão',
    fourthDescInput: 'Descrição do 4.º Botão',
    fourthUrlInput: 'URL opcional do 4.º Botão',
    addGuideVideoTitle: 'Adicionar Vídeo / Guia na Seção Guias',
    guideTitlePh: 'Título (ex. Guia Palácio das Mágoas 120+)',
    guideCategoryPh: 'Categoria (ex. Instância, Escolta, Booster)',
    guideUrlPh: 'URL do YouTube ou guia',
    guideSummaryPh: 'Resumo curto do vídeo ou instância',
    addGuideBtn: 'Publicar Guia',
    deleteGuideBtn: 'Remover',
    roles: {
      tankPuller: 'Tank & Puller',
      aoeDps: 'DPS em Área (AoE)',
      ensembleSupport: 'Suporte Ensemble / Músicas',
      healerSupport: 'Healer & Suporte',
      escortGuard: 'Guarda de Escolta',
      mvpHunter: 'Caçador MVP / Burst',
      debuffUtility: 'Debuff / Strip & Utilidade',
    },
    gears: {
      edenSet: 'Equipamento do Éden',
      ownGear: 'Equipamento Próprio',
      boosterGear: 'Equipamento Booster / Aluguel',
    },
    transcendentLabel: 'É Transcendente?',
    yesTransc: 'Sim, Transcendente',
    noTransc: 'Não Transcendente',
    savedRoutinesLabel: 'Rotinas Salvas',
    selectSavedRoutinePh: 'Selecione uma rotina salva...',
    routineNameLabel: 'Nome da Rotina',
    routineNamePh: 'Ex. Trio Freya 105/22 Fim de Semana',
    loadRoutineBtn: 'Carregar Rotina',
    deleteSavedRoutineBtn: 'Excluir Salva',
    noSavedRoutinesMsg: 'Ainda não há rotinas salvas. Gere ou salve uma rotina para retomar depois.',
    trioBadge: 'Limite 250 / 70',
    subtitle: 'Assistente por etapas · EXP/Drop com VIP e Livros · Classes por Lv e Transcendência · Rotinas salvas',
    firebaseConfigAdmin: 'Config Firebase (Admin)',
    signOut: 'Sair',
    demoGuestMode: 'Modo Demo / Convidado',
    sessionScope: 'Sessão e Modo de Jogo',
    serverLabel: 'Servidor',
    totalExpMultiplier: 'EXP Total Efetiva',
    totalDropPct: 'Drop Total Efetivo',
    partyAvg: 'Média do Grupo',
    hoursLabel: 'Horas de jogo',
    dailyQuestsShort: 'Quests Diárias',
    escortWipesShort: 'Wipes Escolta',
    ensembleCyclesShort: 'Ciclos Ensemble',
    emailPlaceholder: 'conta ou e-mail (ex. ratafoxlimited)',
    passwordPlaceholder: 'senha',
    signIn: 'Entrar',
    signUp: 'Criar Conta',
    needAccount: 'Sem conta?',
    haveAccount: 'Já tem conta?',
    activeSession: 'Sessão ativa',
    adminRole: 'Admin',
    memberRole: 'Jogador',
    setAdminBtn: 'Salvar Admin',
    adminInputPlaceholder: 'ratafoxlimited ou e-mail admin',
    ensembleTitle: 'Timer Música Ensemble (3 Minutos)',
    cyclesLabel: 'Ciclos',
    ensembleExpired: 'Janela de 3:00 encerrada! Renove sua música Ensemble agora.',
    ensembleHint: 'Ativo porque a rotina possui papel/classe de Ensemble.',
    renew3m: 'Renovar 3:00',
    pause: 'Pausar',
    restart3m: 'Reiniciar 3:00',
    start3m: 'Iniciar 3m',
    reset: 'Reset',
    wipeCounterTitle: 'Contador de Wipes em Escolta',
    wipeBadge: 'Telemetria Escolta',
    wipeHint: 'Registre wipes do grupo ou da escolta para ajustar ritmo e fechamento do dia.',
    addWipe: '+1 Wipe Escolta',
    tabRoutine: 'Rotina e Assistente',
    tabQuests: 'Quests Diárias',
    tabPrep: 'Buffs e Prep',
    tabRoster: 'Roster e Grupo',
    tabCatalog: 'Catálogo Spots/Quests',
    tabCheckin: 'Check-In Fim do Dia',
    tabSources: 'Fontes e Notas',
    openWizardBtn: 'Criar Rotina',
    wizardModalTitle: 'Assistente Passo a Passo para Criar Rotina',
    stepBadge: (s) => `Etapa ${s} de 3`,
    nextStepBtn: 'Próximo',
    prevStepBtn: 'Anterior',
    closeWizardBtn: 'Fechar',
    step1Title: 'Etapa 1: Servidor, EXP / Drop (Base, Evento e VIP) e Livros',
    chooseServer: 'Servidor RO LATAM',
    serverBaseExpPct: 'EXP Base Servidor (%)',
    serverEventExpPct: 'Bônus Evento/Fim de Semana EXP (%)',
    serverBaseDropPct: 'Drop Base Servidor (%)',
    serverEventDropPct: 'Bônus Evento/Fim de Semana Drop (%)',
    vipActive: 'VIP Ativo?',
    vipYes: 'Sim, VIP',
    vipNo: 'Sem VIP',
    vipExpPct: 'VIP EXP (%)',
    vipDropPct: 'VIP Drop (%)',
    bookActive: 'Usa Livro Extra?',
    bookYes: 'Sim, Livro',
    bookNo: 'Sem Livro',
    bookExpPct: 'Livro EXP (%)',
    bookDropPct: 'Livro Drop (%)',
    partyModeLabel: 'Modo de Jogo',
    modeSolo: 'Solitário',
    modeDuo: 'Party Dupla',
    modeTrio: 'Trio Sincronizado',
    modeMvp: 'Caça MVP',
    focusModeLabel: 'Foco Principal',
    focusBalanced: 'Balanceado (Quests + Grind + Escolta)',
    focusQuests: 'Quests Diárias / Mural',
    focusGrind: 'Grind / Instâncias Puro',
    focusEscort: 'Missões de Escolta',
    step2Title: 'Etapa 2: Personagens, Classe por Nível/Transcendência, Nível (Máx 250/70), Função e Equipamento',
    charCountLabel: 'Quantidade de personagens',
    useTrio105: 'Carregar Trio Base 105/22',
    charNameLabel: 'Nome',
    charClassLabel: 'Classe',
    charBaseLabel: 'Lvl Base (máx 250)',
    charJobLabel: 'Lvl Job (máx 70)',
    charJobWorkLabel: 'Trabalho / Função',
    charGearLabel: 'Equipamento',
    step3Title: 'Etapa 3: Nome da Rotina, Horas Disponíveis e Gerar Rotina',
    hoursToPlayLabel: 'Quantas horas quer jogar hoje?',
    hoursHint: (hrs, mins) => `${hrs} h (${mins} min) distribuídos em blocos de tempo.`,
    generateAndSaveRoutine: 'Gerar Rotina',
    saveRoutineBtn: 'Salvar Rotina',
    savedRoutineBanner: 'Rotina salva e disponível para selecionar depois.',
    mvpSuggestionHeading: 'Sugerencia de Caça MVP por Quantidade de Integrantes',
    charGuidesHeading: 'Guia Sugerido por Personagem (Stats, Skills e Build)',
    statsLabel: 'Stats sugeridos',
    skillsLabel: 'Skills principais',
    buildLabel: 'Build sugerida',
    activeRoutineHeading: 'Blocos da Rotina Ativos (Marque Concluído para Descartar)',
    activeRoutineSub: (pending, total) =>
      `Restam ${pending} blocos pendentes de ${total} gerados. Ao concluir, o bloco sai da fila ativa.`,
    completedSectionHeading: 'Blocos Concluídos / Descartados Hoje',
    restoreBlock: 'Restaurar',
    markCompleted: 'Concluído (Descartar)',
    finishAndAdvanceTitle: 'Encerramento / Parada: Atualize Níveis (Máx 250/70) e Salve para Nova Rotina',
    finishAndAdvanceSub:
      'Ao parar ou fechar o trecho, atualize Lvl Base e Lvl Job e clique em "Salvar Avanço e Gerar Nova Rotina". Fica salvo para retomar.',
    saveAdvanceAndNewRoutine: 'Salvar Avanço e Gerar Nova Rotina',
    advanceSavedMsg: 'Avanço salvo e nova rotina gerada com os níveis atualizados.',
    locationLabel: 'Mapa',
    naviLabel: 'Localização / Navi',
    bracketLabel: 'Faixa Lv',
    expLabel: 'EXP / Drop',
    ensembleTag: 'Ensemble 3m',
    escortTag: 'Risco Escolta',
    completed: 'Concluído',
    questsHeading: 'Tracker de Quests Diárias e Mural',
    questsSub: (done, total) => `Acompanhe cotas diárias e entregas (${done} de ${total} concluídas).`,
    resetQuests: 'Resetar Quests',
    zoneLabel: 'Zona',
    sourceLabel: 'Origem',
    focusLabel: 'Foco',
    doneBtn: 'Feito',
    completeBtn: 'Concluir',
    addQuestTitle: 'Adicionar Quest Diária',
    questNamePh: 'Nome da quest',
    questZonePh: 'Zona ou mapa',
    questBracketPh: 'Faixa Lv (ex. 105-130)',
    addQuestBtn: 'Adicionar Quest',
    prepHeading: 'Checklist de Buffs, Consumíveis e Peso',
    prepSub: (ready, total) => `Conferência antes do pull para o grupo (${ready} de ${total} prontos).`,
    ownerLabel: 'Responsável',
    addPrepTitle: 'Adicionar Item de Preparação',
    prepLabelPh: 'Item de conferência (ex. Pergaminhos / Peso < 50%)',
    prepOwnerPh: 'Personagem responsável',
    prepNotesPh: 'Observação opcional (quantidade ou hora)',
    addPrepBtn: 'Adicionar Item',
    rosterHeading: 'Roster de Personagens',
    rosterSub: 'Edite níveis (máx 250/70), classe, transcendência, trabalho/função, equipamento e status Booster.',
    baseLevel: 'Lvl Base (máx 250)',
    jobLevel: 'Lvl Job (máx 70)',
    baseExpPct: '% Base EXP',
    jobExpPct: '% Job EXP',
    baseProgress: 'Progresso Base EXP',
    jobProgress: 'Progresso Job EXP',
    boosterOn: 'Booster ATIVO',
    boosterOff: 'Booster INATIVO',
    addMemberTitle: 'Adicionar Personagem',
    charNamePh: 'Nome do personagem',
    addMemberBtn: 'Adicionar',
    catalogHeading: 'Catálogo Editável de Spots, Instâncias e Quests',
    catalogSub: 'Adicione ou edita spots, direção/Navi, faixas de nível e missões, ou importa/exporte JSON.',
    exportJson: 'Exportar JSON',
    importJsonFile: 'Importar JSON',
    editBtn: 'Editar',
    deleteBtn: 'Excluir',
    editSpotTitle: 'Editar Spot / Quest',
    addSpotTitle: 'Adicionar Spot / Quest',
    cancelEdit: 'Cancelar',
    spotTitlePh: 'Título do spot ou quest',
    spotMapPh: 'Nome do mapa',
    spotNaviPh: 'Localização / Navi (ex. /navi prontera 150/180)',
    minBaseShort: 'Mín Base',
    maxBaseShort: 'Máx Base',
    minsShort: 'Minutos',
    ensembleCheck: 'Ensemble 3m',
    escortCheck: 'Escolta',
    spotNotesPh: 'Dicas de pull, elemento ou entrega de quest...',
    saveChangesBtn: 'Salvar Alterações',
    addCatalogBtn: 'Adicionar ao Catálogo',
    jsonBufferTitle: 'Buffer de Importação / Exportação JSON',
    jsonBufferPh: 'Cole um array JSON de spots ou {"spots": [...]} e clique em Aplicar JSON',
    applyJsonBtn: 'Aplicar JSON Colado',
    checkinTitle: 'Check-In de Fim do Dia',
    checkinSub: 'Salve um resumo de níveis, blocos concluídos, ciclos Ensemble e wipes no histórico.',
    blocksDoneRow: 'Blocos Concluídos',
    questsDoneRow: 'Quests Diárias Feitas',
    ensembleCyclesRow: 'Ciclos Ensemble 3m',
    wipesRow: 'Wipes de Escolta',
    avgLevelRow: 'Média do Grupo',
    checkinNotePh: 'Notas da sessão, drops, tempo restante ou prioridade de amanhã...',
    recordCheckinBtn: 'Registrar Check-In de Fim do Dia',
    checkinSavedMsg: 'Check-in salvo no histórico.',
    historyTitle: 'Histórico de Sessões',
    entriesCount: (n) => `${n} registros`,
    sourcesHeading: 'Fontes de Informação e Notas de Referência',
    sourcesSub: 'Separa avisos oficiais, wikis/bases comunitárias e dados editáveis pelo usuário.',
    editableInApp: 'Editable no Assistente / Catálogo / Roster / Quests / Prep',
  },
  en: {
    homeBtn: 'Home',
    routinesBtn: 'Routines',
    discordBtn: 'Discord',
    guidesBtn: 'Guides',
    fourthBtnDefault: 'To Be Defined',
    homeTitle: 'RO LATAM Operations Hub',
    homeSubtitle: 'Jump into your step-by-step routine, channel Discord, instance guides, and 4th custom button.',
    editHubTitleBtn: 'Edit Title',
    saveHubTitleBtn: 'Save Title',
    discordCardTitle: 'Channel Discord',
    discordCardDesc: 'Coordinate parties, booster schedules, MVP hunts, and community announcements.',
    openDiscordLink: 'Open Discord Invite',
    fourthCardTitle: 'Fourth Button (To Be Defined)',
    fourthCardDesc: 'Reserved slot for your next feature (calculator, MVP tracker, or clan hub).',
    guidesHeading: 'Instance, Route & Video Guides',
    guidesSub: 'Curated video and guide links for instances, progression, and quests.',
    watchGuideLink: 'Open Video / Guide',
    adminPanelBtn: 'Admin Panel',
    adminPanelHeading: 'Quick Admin Controls (Admin Only)',
    adminPanelSub: 'Manage home title, Discord URL, 4th button, guide videos, and Firebase Config.',
    hubTitleLabel: 'Home Page Title',
    discordUrlLabel: 'Channel Discord URL',
    fourthLabelInput: '4th Button Label',
    fourthDescInput: '4th Button Description',
    fourthUrlInput: '4th Button Optional URL',
    addGuideVideoTitle: 'Add Video / Guide to Guides Section',
    guideTitlePh: 'Title (e.g. Palace of Elegy 120+ Guide)',
    guideCategoryPh: 'Category (e.g. Instance, Escort, Booster)',
    guideUrlPh: 'YouTube or guide URL',
    guideSummaryPh: 'Short summary of the video or instance',
    addGuideBtn: 'Publish Guide',
    deleteGuideBtn: 'Remove',
    roles: {
      tankPuller: 'Tank & Puller',
      aoeDps: 'AoE Burst DPS',
      ensembleSupport: 'Ensemble / Song Support',
      healerSupport: 'Healer & Support',
      escortGuard: 'Escort Guard',
      mvpHunter: 'MVP Hunter / Burst',
      debuffUtility: 'Debuff / Strip & Utility',
    },
    gears: {
      edenSet: 'Eden Group Set',
      ownGear: 'Own Gear',
      boosterGear: 'Booster / Rental Gear',
    },
    transcendentLabel: 'Transcendent?',
    yesTransc: 'Yes, Transcendent',
    noTransc: 'Non-Transcendent',
    savedRoutinesLabel: 'Saved Routines',
    selectSavedRoutinePh: 'Select a saved routine...',
    routineNameLabel: 'Routine Name',
    routineNamePh: 'e.g. Freya Trio 105/22 Weekend',
    loadRoutineBtn: 'Load Routine',
    deleteSavedRoutineBtn: 'Delete Saved',
    noSavedRoutinesMsg: 'No saved routines yet. Generate or save a routine to resume later.',
    trioBadge: 'Cap 250 / 70',
    subtitle: 'Step-by-step wizard · EXP/Drop with VIP & Books · Classes by Lv & Transcendence · Saved routines',
    firebaseConfigAdmin: 'Firebase Config (Admin)',
    signOut: 'Sign Out',
    demoGuestMode: 'Demo / Guest Mode',
    sessionScope: 'Session & Play Mode',
    serverLabel: 'Server',
    totalExpMultiplier: 'Effective Total EXP',
    totalDropPct: 'Effective Total Drop',
    partyAvg: 'Party Avg',
    hoursLabel: 'Play hours',
    dailyQuestsShort: 'Daily Quests',
    escortWipesShort: 'Escort Wipes',
    ensembleCyclesShort: 'Ensemble Cycles',
    emailPlaceholder: 'account or email (e.g. ratafoxlimited)',
    passwordPlaceholder: 'password',
    signIn: 'Sign In',
    signUp: 'Create Account',
    needAccount: 'Need account?',
    haveAccount: 'Have account?',
    activeSession: 'Active session',
    adminRole: 'Admin',
    memberRole: 'Player',
    setAdminBtn: 'Save Admin',
    adminInputPlaceholder: 'ratafoxlimited or admin email',
    ensembleTitle: '3-Minute Ensemble Song Timer',
    cyclesLabel: 'Cycles',
    ensembleExpired: '3:00 window completed! Refresh your Ensemble song now.',
    ensembleHint: 'Active because the routine includes an Ensemble role/class.',
    renew3m: 'Renew 3:00',
    pause: 'Pause',
    restart3m: 'Restart 3:00',
    start3m: 'Start 3m',
    reset: 'Reset',
    wipeCounterTitle: 'Escort Wipe Counter',
    wipeBadge: 'Escort Telemetry',
    wipeHint: 'Log party or escort wipes to tune pacing and end-of-day wrap-up.',
    addWipe: '+1 Escort Wipe',
    tabRoutine: 'Routine & Wizard',
    tabQuests: 'Daily Quests',
    tabPrep: 'Buffs & Prep',
    tabRoster: 'Roster & Party',
    tabCatalog: 'Spots/Quests Catalog',
    tabCheckin: 'End-of-Day Check-In',
    tabSources: 'Sources & Notes',
    openWizardBtn: 'Create Routine',
    wizardModalTitle: 'Step-by-Step Routine Creation Wizard',
    stepBadge: (s) => `Step ${s} of 3`,
    nextStepBtn: 'Next',
    prevStepBtn: 'Previous',
    closeWizardBtn: 'Close',
    step1Title: 'Step 1: Server, EXP / Drop (Base, Event & VIP) & Books',
    chooseServer: 'RO LATAM Server',
    serverBaseExpPct: 'Server Base EXP (%)',
    serverEventExpPct: 'Event / Weekend EXP Bonus (%)',
    serverBaseDropPct: 'Server Base Drop (%)',
    serverEventDropPct: 'Event / Weekend Drop Bonus (%)',
    vipActive: 'Active VIP?',
    vipYes: 'Yes, VIP',
    vipNo: 'No VIP',
    vipExpPct: 'VIP EXP (%)',
    vipDropPct: 'VIP Drop (%)',
    bookActive: 'Extra EXP/Drop Book?',
    bookYes: 'Yes, Book',
    bookNo: 'No Book',
    bookExpPct: 'Book EXP (%)',
    bookDropPct: 'Book Drop (%)',
    partyModeLabel: 'Play Mode',
    modeSolo: 'Solo',
    modeDuo: 'Duo Party',
    modeTrio: 'Synced Trio',
    modeMvp: 'MVP Hunt',
    focusModeLabel: 'Primary Focus',
    focusBalanced: 'Balanced (Quests + Grind + Escort)',
    focusQuests: 'Daily Quests / Board',
    focusGrind: 'Pure Grind / Instances',
    focusEscort: 'Escort Missions',
    step2Title: 'Step 2: Characters, Class by Lv/Transcendence, Level (Max 250/70), Role & Gear',
    charCountLabel: 'Character count',
    useTrio105: 'Load Base Trio 105/22',
    charNameLabel: 'Name',
    charClassLabel: 'Class',
    charBaseLabel: 'Base Lv (max 250)',
    charJobLabel: 'Job Lv (max 70)',
    charJobWorkLabel: 'Work / Role',
    charGearLabel: 'Gear',
    step3Title: 'Step 3: Routine Name, Play Hours & Generate Routine',
    hoursToPlayLabel: 'How many hours do you want to play today?',
    hoursHint: (hrs, mins) => `${hrs} h (${mins} min) allocated across time-boxed blocks.`,
    generateAndSaveRoutine: 'Generate Routine',
    saveRoutineBtn: 'Save Routine',
    savedRoutineBanner: 'Routine saved and available to select later.',
    mvpSuggestionHeading: 'MVP Hunt Suggestion by Party Size',
    charGuidesHeading: 'Suggested Character Guide (Stats, Skills & Build)',
    statsLabel: 'Suggested stats',
    skillsLabel: 'Key skills',
    buildLabel: 'Suggested build',
    activeRoutineHeading: 'Active Routine Blocks (Mark Completed to Discard)',
    activeRoutineSub: (pending, total) =>
      `${pending} pending blocks remaining out of ${total} generated. Completed blocks move out of the active queue.`,
    completedSectionHeading: 'Completed / Discarded Blocks Today',
    restoreBlock: 'Restore',
    markCompleted: 'Complete (Discard)',
    finishAndAdvanceTitle: 'Wrap-Up / Stop Point: Update Levels (Max 250/70) & Save for Next Routine',
    finishAndAdvanceSub:
      'When you stop or close a segment, update Base Lv and Job Lv and click "Save Progress & Generate Next Routine". Saved for later resume.',
    saveAdvanceAndNewRoutine: 'Save Progress & Generate Next Routine',
    advanceSavedMsg: 'Progress saved and new routine generated with updated levels.',
    locationLabel: 'Map',
    naviLabel: 'Location / Navi',
    bracketLabel: 'Lv Range',
    expLabel: 'EXP / Drop',
    ensembleTag: 'Ensemble 3m',
    escortTag: 'Escort Risk',
    completed: 'Completed',
    questsHeading: 'Daily Quests & Bounty Board Tracker',
    questsSub: (done, total) => `Track daily quotas and turn-ins (${done} of ${total} completed).`,
    resetQuests: 'Reset Quests',
    zoneLabel: 'Zone',
    sourceLabel: 'Source',
    focusLabel: 'Focus',
    doneBtn: 'Done',
    completeBtn: 'Complete',
    addQuestTitle: 'Add Daily Quest',
    questNamePh: 'Quest name',
    questZonePh: 'Zone or map',
    questBracketPh: 'Lv range (e.g. 105-130)',
    addQuestBtn: 'Add Quest',
    prepHeading: 'Buffs, Consumables & Weight Checklist',
    prepSub: (ready, total) => `Pre-pull readiness check for your party (${ready} of ${total} ready).`,
    ownerLabel: 'Owner',
    addPrepTitle: 'Add Readiness Item',
    prepLabelPh: 'Checklist item (e.g. Scrolls / Weight < 50%)',
    prepOwnerPh: 'Assigned character',
    prepNotesPh: 'Optional note (count or timing)',
    addPrepBtn: 'Add Item',
    rosterHeading: 'Character Roster',
    rosterSub: 'Edit levels (max 250/70), class, transcendence, work/role, gear, and Booster status.',
    baseLevel: 'Base Lv (max 250)',
    jobLevel: 'Job Lv (max 70)',
    baseExpPct: 'Base EXP %',
    jobExpPct: 'Job EXP %',
    baseProgress: 'Base EXP Progress',
    jobProgress: 'Job EXP Progress',
    boosterOn: 'Booster ACTIVE',
    boosterOff: 'Booster INACTIVE',
    addMemberTitle: 'Add Character',
    charNamePh: 'Character name',
    addMemberBtn: 'Add',
    catalogHeading: 'Editable Spots, Instances & Quests Catalog',
    catalogSub: 'Add or edit spots, location/Navi, level ranges, and quests, or import/export JSON.',
    exportJson: 'Export JSON',
    importJsonFile: 'Import JSON',
    editBtn: 'Edit',
    deleteBtn: 'Delete',
    editSpotTitle: 'Edit Spot / Quest',
    addSpotTitle: 'Add Spot / Quest',
    cancelEdit: 'Cancel',
    spotTitlePh: 'Spot or quest title',
    spotMapPh: 'Map name',
    spotNaviPh: 'Location / Navi (e.g. /navi prontera 150/180)',
    minBaseShort: 'Min Base',
    maxBaseShort: 'Max Base',
    minsShort: 'Minutes',
    ensembleCheck: 'Ensemble 3m',
    escortCheck: 'Escort',
    spotNotesPh: 'Pull notes, element tips, or turn-in reminders...',
    saveChangesBtn: 'Save Changes',
    addCatalogBtn: 'Add to Catalog',
    jsonBufferTitle: 'JSON Import / Export Buffer',
    jsonBufferPh: 'Paste a JSON array of spots or {"spots": [...]} and click Apply JSON',
    applyJsonBtn: 'Apply Pasted JSON',
    checkinTitle: 'End-of-Day Check-In',
    checkinSub: 'Save a snapshot of levels, completed blocks, Ensemble cycles, and wipes to session history.',
    blocksDoneRow: 'Completed Blocks',
    questsDoneRow: 'Completed Daily Quests',
    ensembleCyclesRow: '3m Ensemble Cycles',
    wipesRow: 'Escort Wipes',
    avgLevelRow: 'Party Average',
    checkinNotePh: 'Session notes, drops, remaining booster time, or tomorrow priority...',
    recordCheckinBtn: 'Record End-of-Day Check-In',
    checkinSavedMsg: 'Check-in saved to history.',
    historyTitle: 'Session History',
    entriesCount: (n) => `${n} entries`,
    sourcesHeading: 'Information Sources & Reference Notes',
    sourcesSub: 'Separates official notices, community wikis/databases, and editable user data.',
    editableInApp: 'Editable in Wizard / Catalog / Roster / Quests / Prep',
  },
};

// ---------------------------------------------------------------------------
// Seeded Data
// ---------------------------------------------------------------------------
const INITIAL_ROSTER = [
  {
    id: 'char-freya-tank',
    name: 'AegisOfFreya',
    className: 'Royal Guard',
    isTranscendent: true,
    roleKey: 'tankPuller',
    gearKey: 'edenSet',
    baseLevel: 105,
    jobLevel: 22,
    baseExpPct: 38,
    jobExpPct: 44,
    boosterActive: true,
    notes: '',
  },
  {
    id: 'char-freya-dps',
    name: 'ValhallaEdge',
    className: 'Rune Knight',
    isTranscendent: true,
    roleKey: 'aoeDps',
    gearKey: 'ownGear',
    baseLevel: 105,
    jobLevel: 22,
    baseExpPct: 52,
    jobExpPct: 61,
    boosterActive: true,
    notes: '',
  },
  {
    id: 'char-freya-bard',
    name: 'LullabyFreya',
    className: 'Minstrel',
    isTranscendent: true,
    roleKey: 'ensembleSupport',
    gearKey: 'edenSet',
    baseLevel: 105,
    jobLevel: 22,
    baseExpPct: 47,
    jobExpPct: 55,
    boosterActive: true,
    notes: '',
  },
];

const INITIAL_SPOTS = [
  {
    id: 'spot-early-1-55',
    title: 'Early Training & Payon Dungeon F1–F2 (Lv 1–55)',
    category: 'Grind Spot',
    minBaseLv: 1,
    maxBaseLv: 55,
    suggestedMinutes: 25,
    location: 'Payon Cave / Early Fields',
    naviLocation: 'Payon -> Cave Entrance (/navi payon 158/232)',
    expRating: 'Steady',
    requiresEnsemble: false,
    isEscort: false,
    recommendedParty: 'Solo / Duo',
    notes: 'Early leveling and basic Paradise/Eden starter gear setup.',
  },
  {
    id: 'spot-mid-55-99',
    title: 'Mid-Level Class & Glast Heim Churchyard / Rachel (Lv 55–99)',
    category: 'Daily Quest',
    minBaseLv: 55,
    maxBaseLv: 99,
    suggestedMinutes: 30,
    location: 'Glast Heim / Rachel Fields',
    naviLocation: 'Glast Heim Outskirts (/navi prt_fild08 170/360)',
    expRating: 'High',
    requiresEnsemble: false,
    isEscort: false,
    recommendedParty: 'Solo / Duo / Trio',
    notes: 'Push toward job/base milestones and prepare transition gear.',
  },
  {
    id: 'spot-eden-100-120',
    title: 'Eden Group 100–120 Daily Board & Bounty',
    category: 'Daily Quest',
    minBaseLv: 100,
    maxBaseLv: 120,
    suggestedMinutes: 25,
    location: 'Eden Group HQ',
    naviLocation: 'Prontera / Alberta -> Eden Teleport NPC (/navi prontera 121/68)',
    expRating: 'High',
    requiresEnsemble: false,
    isEscort: false,
    recommendedParty: 'Solo / Duo / Trio',
    notes: 'Pick up bracketed daily hunting boards before rotating into field packs.',
  },
  {
    id: 'spot-illusion-moonlight',
    title: 'Illusion of Moonlight (Payon)',
    category: 'Grind Spot',
    minBaseLv: 100,
    maxBaseLv: 125,
    suggestedMinutes: 35,
    location: 'Illusion Dungeon — Payon',
    naviLocation: 'Payon Dungeon Entrance -> Illusion NPC (/navi pay_dun00 135/120)',
    expRating: 'Very High',
    requiresEnsemble: true,
    isEscort: false,
    recommendedParty: 'Trio (Tank + AoE DPS + Ensemble)',
    notes: 'Refresh Ensemble every 3 minutes while tank groups packs.',
  },
  {
    id: 'spot-freya-escort-run',
    title: 'Freya Border Escort & Relay Route',
    category: 'Escort Mission',
    minBaseLv: 105,
    maxBaseLv: 140,
    suggestedMinutes: 30,
    location: 'Rachel / Freya Outskirts Relay',
    naviLocation: 'Rachel Outskirts -> Relay Dispatcher (/navi rachel 130/140)',
    expRating: 'High',
    requiresEnsemble: true,
    isEscort: true,
    recommendedParty: 'Trio / Party',
    notes: 'High wipe risk on ambush waves; keep Ensemble tempo up.',
  },
  {
    id: 'spot-cor-special-security',
    title: 'Special Security Area Cor — South Sector',
    category: 'Grind Spot',
    minBaseLv: 115,
    maxBaseLv: 145,
    suggestedMinutes: 30,
    location: 'Cor — 1 Map South',
    naviLocation: 'Special Security Area Cor -> South Exit (/navi sp_cor 100/20)',
    expRating: 'High',
    requiresEnsemble: true,
    isEscort: false,
    recommendedParty: 'Duo / Trio',
    notes: 'Strong transition grind spot with valuable drops.',
  },
  {
    id: 'spot-high-145-250',
    title: 'High-Tier & 4th Job Progression Route (Lv 145–250)',
    category: 'Grind Spot',
    minBaseLv: 145,
    maxBaseLv: 250,
    suggestedMinutes: 35,
    location: 'High-Level Dungeons / 4th Job Zones',
    naviLocation: 'Prontera -> High-Tier Warp / Guild Hub (/navi prontera 150/180)',
    expRating: 'Very High',
    requiresEnsemble: true,
    isEscort: false,
    recommendedParty: 'Duo / Trio / Party',
    notes: 'High-level leveling and 4th job progression rotation.',
  },
  {
    id: 'spot-booster-milestone-check',
    title: 'Booster Milestone & Consumable Stock Audit',
    category: 'Booster Prep',
    minBaseLv: 1,
    maxBaseLv: 250,
    suggestedMinutes: 15,
    location: 'Prontera Bazaar',
    naviLocation: 'Prontera Central Plaza -> Kafra / Bazaar (/navi prontera 156/191)',
    expRating: 'Utility',
    requiresEnsemble: false,
    isEscort: false,
    recommendedParty: 'All Party Members',
    notes: 'Check weight (<50%), SP/HP consumables, and booster timers.',
  },
];

const INITIAL_GUIDES = [
  {
    id: 'guide-1',
    title: 'Guia de UP LatamRO: Rotas, Mapas e Equipamentos',
    category: 'Leveling / Routes',
    url: 'https://www.meurag.com/guias/up',
    summary: 'Rotas por faixa de nível, missões diárias e dicas de progressão no servidor LATAM.',
  },
  {
    id: 'guide-2',
    title: 'RO LATAM — Booster Event Notice',
    category: 'Booster / Server',
    url: 'https://ro.gnjoylatam.com/en/news/notice/298',
    summary: 'Avisos oficiais de eventos Booster e funcionamento no servidor Freya.',
  },
];

const INITIAL_DAILY_QUESTS = [
  {
    id: 'dq-eden-100-120',
    name: 'Eden Board 100–120 Hunting Rotation',
    npcOrBoard: 'Eden Group Mission Board',
    zone: 'Eden HQ / Field Bracket',
    levelBracket: '100–120',
    rewardFocus: 'Base EXP + Job EXP + Eden Medals',
    targetCount: 1,
    currentCount: 0,
    completed: false,
  },
  {
    id: 'dq-illusion-moon-daily',
    name: 'Illusion of Moonlight Daily Request',
    npcOrBoard: 'Illusion Outpost NPC',
    zone: 'Payon Illusion',
    levelBracket: '100–125',
    rewardFocus: 'High Base/Job EXP + Illusion Stones',
    targetCount: 1,
    currentCount: 0,
    completed: false,
  },
  {
    id: 'dq-freya-escort-quota',
    name: 'Freya Escort Checkpoint Clear',
    npcOrBoard: 'Border Relay Dispatcher',
    zone: 'Freya Outskirts',
    levelBracket: '105–140',
    rewardFocus: 'Party Synergy + Escort EXP Bonus',
    targetCount: 2,
    currentCount: 0,
    completed: false,
  },
];

const INITIAL_PREP_ITEMS = [
  {
    id: 'prep-ensemble-3m',
    label: '3-Minute Ensemble Song Cadence Ready',
    category: 'Party Buff',
    owner: 'LullabyFreya',
    ready: true,
    notes: 'Sync song refresh before pulling dense packs or escort relays.',
  },
  {
    id: 'prep-aegis-pull',
    label: 'Tank Aggro & Damage Reduction Gear Equipped',
    category: 'Party Buff',
    owner: 'AegisOfFreya',
    ready: true,
    notes: 'Confirm shield, elemental/neutral reduction, and emergency recovery items.',
  },
  {
    id: 'prep-dps-aoe',
    label: 'AoE Clear Skill & SP Recovery Stocked',
    category: 'Consumable',
    owner: 'ValhallaEdge',
    ready: true,
    notes: 'Carry SP restoration consumables and verify weight stays below 50%.',
  },
];

const REFERENCE_SOURCES = [
  {
    id: 'ref-gnjoy-booster',
    title: 'Ragnarok Online LATAM — Booster Event Notice',
    sourceType: 'Official Server Notice',
    url: 'https://ro.gnjoylatam.com/en/news/notice/298',
    summary: 'Official LATAM news notice detailing Booster Event rollout schedule and Freya availability.',
  },
  {
    id: 'ref-meurag-up',
    title: 'Guia de UP LatamRO (MeuRag)',
    sourceType: 'Community Leveling Guide',
    url: 'https://www.meurag.com/guias/up',
    summary: 'Community progression guide covering daily boards and bracketed leveling routes.',
  },
  {
    id: 'ref-browiki',
    title: 'bRO Wiki — Página Principal',
    sourceType: 'Community Wiki (bRO)',
    url: 'https://browiki.org/wiki/P%C3%A1gina_principal',
    summary: 'Community wiki for mechanics, quests, Eden equipment, and class references.',
  },
  {
    id: 'ref-divine-pride',
    title: 'Divine Pride — Multiserver Database (LATAM)',
    sourceType: 'Database Reference (LATAM)',
    url: 'https://www.divine-pride.net/',
    summary: 'Item, monster, map, and quest database with LATAM server filter.',
  },
];

const INITIAL_CHECKINS = [
  {
    id: 'log-seed-1',
    dateLabel: 'Baseline — Session #1',
    sessionMinutes: 120,
    completedBlocks: 3,
    totalBlocks: 4,
    escortWipes: 1,
    ensembleCycles: 18,
    summaryNote: 'Clean 105/22 trio baseline run.',
    characterSnapshots: [
      { id: 'char-freya-tank', name: 'AegisOfFreya', baseLevel: 105, jobLevel: 22, baseExpPct: 38, jobExpPct: 44 },
      { id: 'char-freya-dps', name: 'ValhallaEdge', baseLevel: 105, jobLevel: 22, baseExpPct: 52, jobExpPct: 61 },
      { id: 'char-freya-bard', name: 'LullabyFreya', baseLevel: 105, jobLevel: 22, baseExpPct: 47, jobExpPct: 55 },
    ],
  },
];

// ---------------------------------------------------------------------------
// Guidance, MVP Suggestion & Routine Generator
// ---------------------------------------------------------------------------
function getCharacterGuidance(char, lang = 'es') {
  const lv = Math.min(MAX_BASE_LEVEL, Number(char.baseLevel) || 105);
  const cls = String(char.className || '');
  const roleKey = String(char.roleKey || '');
  const isTransc = Boolean(char.isTranscendent);
  const gearKey = String(char.gearKey || 'edenSet');

  const transcTag = isTransc ? ' (Transc)' : '';

  if (roleKey === 'tankPuller' || cls.includes('Guard') || cls.includes('Crusader')) {
    return {
      stats: lv >= 200 ? 'VIT 120 · STR 95 · DEX 80' : lv >= 100 ? 'VIT 95 · STR 80 · DEX 65' : 'VIT 75 · STR 65 · DEX 50',
      skills: lv >= 200 ? 'Grand Judgment / Shield Mastery / Defender' : 'Pinpoint Attack / Reflect Shield / Defender',
      build: `${cls}${transcTag} · ${gearKey === 'edenSet' ? 'Tank Éden / Aggro' : 'Tank Off-DPS'}`,
    };
  }
  if (roleKey === 'aoeDps' || cls.includes('Knight') || cls.includes('Cross') || cls.includes('Mage') || cls.includes('Ranger')) {
    return {
      stats: lv >= 200 ? 'STR/INT/DEX 120 · AGI 90' : lv >= 100 ? 'STR/INT/DEX 95 · AGI 80' : 'STR/INT/DEX 75 · AGI 70',
      skills: lv >= 200 ? '4th Job Core AoE + Mastery' : '3rd Job AoE Clear + Buffs',
      build: `${cls}${transcTag} · ${gearKey === 'edenSet' ? 'AoE Económico' : 'AoE Burst'}`,
    };
  }
  if (roleKey === 'ensembleSupport' || cls.includes('Minstrel') || cls.includes('Wanderer') || cls.includes('Bard') || cls.includes('Dancer')) {
    return {
      stats: lv >= 200 ? 'DEX 115 · INT 100 · VIT 85' : 'DEX 95 · INT 85 · VIT 75',
      skills: 'Bragi / Idun / Service for You / 3m Ensemble',
      build: `${cls}${transcTag} · Ensemble & Tempo`,
    };
  }
  return {
    stats: lv >= 200 ? 'INT 115 · VIT 95 · DEX 85' : 'INT 95 · VIT 80 · DEX 70',
    skills: 'Heal / Blessing / Increase Agility / Party Support',
    build: `${cls}${transcTag} · ${lang === 'pt' ? 'Suporte de Grupo' : lang === 'en' ? 'Party Support' : 'Soporte de Grupo'}`,
  };
}

function getMvpSuggestion(partySize, avgBaseLv, lang = 'es') {
  const size = Math.max(1, Number(partySize) || 1);
  const lv = Number(avgBaseLv) || 105;
  if (lang === 'pt') {
    if (size === 1) return `Solo (1 jogador, Lv ~${lv}): MVPs acessíveis com cura/esquiva (ex. Mistress, Eddga ou Maya).`;
    if (size === 2) return `Dupla (2 jogadores, Lv ~${lv}): 1 tanque/suporte + 1 DPS para MVPs clássicos (ex. Osiris, Doppelganger).`;
    if (size === 3) return `Trio (3 jogadores, Lv ~${lv}): Tank + DPS + Ensemble/Suporte para MVPs médios (ex. Orc Lord, Stormy Knight).`;
    return `Grupo (${size} jogadores, Lv ~${lv}): cobertura completa para MVPs mais exigentes do servidor.`;
  }
  if (lang === 'en') {
    if (size === 1) return `Solo (1 player, Lv ~${lv}): entry/mid MVPs with sustain or kiting (e.g., Mistress, Eddga, Maya).`;
    if (size === 2) return `Duo (2 players, Lv ~${lv}): 1 tank/support + 1 DPS for classic MVPs (e.g., Osiris, Doppelganger).`;
    if (size === 3) return `Trio (3 players, Lv ~${lv}): Tank + DPS + Ensemble/Support for mid-tier MVPs (e.g., Orc Lord, Stormy Knight).`;
    return `Party (${size} players, Lv ~${lv}): full role coverage for higher-tier MVPs.`;
  }
  if (size === 1) return `Solitario (1 jugador, Lv ~${lv}): MVPs accesibles con buen sustento o kiteo (ej. Mistress, Eddga o Maya).`;
  if (size === 2) return `Dúo (2 jugadores, Lv ~${lv}): 1 tanque/soporte + 1 DPS para MVPs clásicos (ej. Osiris, Doppelganger).`;
  if (size === 3) return `Trío (3 jugadores, Lv ~${lv}): Tank + DPS + Ensemble/Soporte para MVPs medios (ej. Orc Lord, Stormy Knight).`;
  return `Grupo (${size} jugadores, Lv ~${lv}): cobertura completa para MVPs exigentes.`;
}

function buildDynamicRoutine(roster, spots, totalMinutes = 120, options = {}) {
  const safeMinutes = Math.max(15, Math.min(720, Number(totalMinutes) || 120));
  const focusMode = options.focusMode || 'balanced';
  const totalExpPct = Number(options.totalExpPct) || 100;
  const totalDropPct = Number(options.totalDropPct) || 100;
  const pendingQuests = Array.isArray(options.dailyQuests)
    ? options.dailyQuests.filter((q) => !q.completed)
    : [];
  const pendingPrep = Array.isArray(options.prepItems)
    ? options.prepItems.filter((p) => !p.ready)
    : [];

  const safeRoster = Array.isArray(roster) && roster.length > 0 ? roster : INITIAL_ROSTER;
  const avgBaseLv = Math.round(
    safeRoster.reduce((acc, c) => acc + Math.min(MAX_BASE_LEVEL, Number(c.baseLevel) || 105), 0) / safeRoster.length
  );
  const transcCount = safeRoster.filter((c) => Boolean(c.isTranscendent)).length;
  const hasTranscParty = transcCount > 0;
  const profileSignature = safeRoster
    .map(
      (c) =>
        `${c.name}:${Math.min(MAX_BASE_LEVEL, Number(c.baseLevel) || 105)}/${Math.min(MAX_JOB_LEVEL, Number(c.jobLevel) || 22)}:${c.isTranscendent ? 'T' : 'N'}:${c.roleKey || ''}`
    )
    .join('|');

  const allScored = [...spots].map((spot) => {
    const minLv = Math.max(1, Number(spot.minBaseLv) || 1);
    const maxLv = Math.min(MAX_BASE_LEVEL, Number(spot.maxBaseLv) || MAX_BASE_LEVEL);
    const inBracket = avgBaseLv >= minLv && avgBaseLv <= maxLv;
    const distance = inBracket ? 0 : Math.min(Math.abs(avgBaseLv - minLv), Math.abs(avgBaseLv - maxLv));
    let score = (inBracket ? 200 : Math.max(1, 50 - distance * 3)) + (spot.category === 'Daily Quest' ? 10 : 0);

    const matchesPendingQuest = pendingQuests.some((q) => {
      const qWords = String(q.name || '').toLowerCase().split(/\s+/).filter((w) => w.length > 3);
      const spotText = `${spot.title || ''} ${spot.location || ''}`.toLowerCase();
      return qWords.some((w) => spotText.includes(w));
    });
    if (matchesPendingQuest) score += 20;
    if (pendingPrep.length > 0 && spot.category === 'Booster Prep') score += 12;

    if (hasTranscParty && avgBaseLv >= 100 && spot.category === 'Grind Spot') score += 18;
    if (!hasTranscParty && avgBaseLv < 110 && spot.category === 'Daily Quest') score += 15;
    if (focusMode === 'quests' && spot.category === 'Daily Quest') score += 35;
    if (focusMode === 'grind' && spot.category === 'Grind Spot') score += 35;
    if (focusMode === 'escort' && spot.isEscort) score += 40;

    return { ...spot, inBracket, priorityScore: score };
  });

  const matchingBracketSpots = allScored.filter((s) => s.inBracket);
  const scored = matchingBracketSpots.length > 0 ? matchingBracketSpots : allScored;

  scored.sort((a, b) => b.priorityScore - a.priorityScore);

  const blocks = [];
  let allocated = 0;
  let index = 0;
  const sigHash = profileSignature
    .split('')
    .reduce((acc, ch) => ((acc << 5) - acc + ch.charCodeAt(0)) | 0, 0);

  while (allocated < safeMinutes && scored.length > 0) {
    const template = scored[index % scored.length];
    const remaining = safeMinutes - allocated;
    const baseDuration = Math.max(10, Number(template.suggestedMinutes) || 25);
    const duration = remaining <= baseDuration + 5 ? remaining : Math.min(baseDuration, remaining);
    const cycleCount = Math.floor(index / scored.length) + 1;
    const partyTag = safeRoster
      .map(
        (c) =>
          `${c.name} [${Math.min(MAX_BASE_LEVEL, Number(c.baseLevel) || 105)}/${Math.min(MAX_JOB_LEVEL, Number(c.jobLevel) || 22)} ${c.isTranscendent ? 'Transc' : 'Normal'}]`
      )
      .join(' · ');
    const questHint = pendingQuests.length > 0 ? ` · Quests pendientes: ${pendingQuests.length}` : '';

    blocks.push({
      blockId: `block-${template.id}-${cycleCount}-${blocks.length + 1}-${Math.abs(sigHash) % 10000}`,
      spotId: template.id,
      title: cycleCount > 1 ? `${template.title} (Rotation ${cycleCount})` : template.title,
      category: template.category,
      location: template.location,
      naviLocation: template.naviLocation || template.location,
      expRating: `${totalExpPct}% EXP · ${totalDropPct}% Drop`,
      durationMinutes: duration,
      startMinute: allocated,
      endMinute: allocated + duration,
      requiresEnsemble: Boolean(template.requiresEnsemble),
      isEscort: Boolean(template.isEscort),
      inBracket: template.inBracket,
      levelRange: `${template.minBaseLv}–${template.maxBaseLv}`,
      notes: `${template.notes ? `${template.notes} — ` : ''}${partyTag}${questHint}`,
      completed: false,
    });

    allocated += duration;
    index += 1;
    if (blocks.length >= 24) break;
  }

  return blocks;
}

function formatClock(totalSeconds) {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function readStoredState() {
  try {
    const raw = localStorage.getItem(LOCAL_STATE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function matchesAdminIdentity(identifier, adminList) {
  if (!identifier) return false;
  const norm = String(identifier).trim().toLowerCase();
  const localPart = norm.includes('@') ? norm.split('@')[0] : norm;
  return adminList.some((entry) => {
    const target = String(entry).trim().toLowerCase();
    if (!target) return false;
    const targetLocal = target.includes('@') ? target.split('@')[0] : target;
    return norm === target || localPart === target || localPart === targetLocal;
  });
}

// ---------------------------------------------------------------------------
// Main Application Component
// ---------------------------------------------------------------------------
export default function App() {
  const storedSnapshot = useMemo(() => readStoredState(), []);

  // Top-level portal section: 'home' | 'routines' | 'guides'
  const [portalSection, setPortalSection] = useState('home');
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  // Editable Hub & Navigation settings
  const [hubTitle, setHubTitle] = useState(storedSnapshot?.hubTitle || 'RO LATAM — Freya & Nidhogg Hub');
  const [editingHubTitle, setEditingHubTitle] = useState(false);
  const [hubTitleDraft, setHubTitleDraft] = useState(hubTitle);
  const [discordUrl, setDiscordUrl] = useState(storedSnapshot?.discordUrl || 'https://discord.com');
  const [fourthBtnLabel, setFourthBtnLabel] = useState(storedSnapshot?.fourthBtnLabel || '');
  const [fourthBtnDesc, setFourthBtnDesc] = useState(storedSnapshot?.fourthBtnDesc || '');
  const [fourthBtnUrl, setFourthBtnUrl] = useState(storedSnapshot?.fourthBtnUrl || '');

  const [guidesList, setGuidesList] = useState(() =>
    Array.isArray(storedSnapshot?.guidesList) && storedSnapshot.guidesList.length > 0
      ? storedSnapshot.guidesList
      : INITIAL_GUIDES
  );
  const [newGuideForm, setNewGuideForm] = useState({
    title: '',
    category: 'Instance / Guide',
    url: '',
    summary: '',
  });

  // Language State: 'es' | 'pt' | 'en'
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'pt' || saved === 'en' ? saved : 'es';
    } catch {
      return 'es';
    }
  });
  const t = UI_COPY[lang] || UI_COPY.es;

  const handleChangeLang = (nextLang) => {
    const valid = nextLang === 'pt' || nextLang === 'en' ? nextLang : 'es';
    setLang(valid);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, valid);
    } catch {
      // ignore
    }
  };

  // Routine Name & Saved Routines Library (for selecting & resuming multiple routines)
  const [routineName, setRoutineName] = useState(storedSnapshot?.routineName || 'Freya Trio 105/22');
  const [savedRoutines, setSavedRoutines] = useState(() =>
    Array.isArray(storedSnapshot?.savedRoutines) ? storedSnapshot.savedRoutines : []
  );
  const [selectedSavedRoutineId, setSelectedSavedRoutineId] = useState('');

  // Server, EXP, Drop, VIP, Extra Book, Play Mode, Focus & Hours
  const [serverName, setServerName] = useState(storedSnapshot?.serverName || 'Freya');
  const [serverBaseExpPct, setServerBaseExpPct] = useState(
    typeof storedSnapshot?.serverBaseExpPct === 'number' ? storedSnapshot.serverBaseExpPct : 100
  );
  const [serverEventExpPct, setServerEventExpPct] = useState(
    typeof storedSnapshot?.serverEventExpPct === 'number' ? storedSnapshot.serverEventExpPct : 0
  );
  const [serverBaseDropPct, setServerBaseDropPct] = useState(
    typeof storedSnapshot?.serverBaseDropPct === 'number' ? storedSnapshot.serverBaseDropPct : 100
  );
  const [serverEventDropPct, setServerEventDropPct] = useState(
    typeof storedSnapshot?.serverEventDropPct === 'number' ? storedSnapshot.serverEventDropPct : 0
  );
  const [hasVip, setHasVip] = useState(Boolean(storedSnapshot?.hasVip));
  const [vipExpPct, setVipExpPct] = useState(
    typeof storedSnapshot?.vipExpPct === 'number' ? storedSnapshot.vipExpPct : 50
  );
  const [vipDropPct, setVipDropPct] = useState(
    typeof storedSnapshot?.vipDropPct === 'number' ? storedSnapshot.vipDropPct : 25
  );
  const [hasBook, setHasBook] = useState(Boolean(storedSnapshot?.hasBook));
  const [bookExpPct, setBookExpPct] = useState(
    typeof storedSnapshot?.bookExpPct === 'number' ? storedSnapshot.bookExpPct : 50
  );
  const [bookDropPct, setBookDropPct] = useState(
    typeof storedSnapshot?.bookDropPct === 'number' ? storedSnapshot.bookDropPct : 0
  );
  const [playHours, setPlayHours] = useState(
    typeof storedSnapshot?.playHours === 'number' ? storedSnapshot.playHours : 2
  );
  const [partyMode, setPartyMode] = useState(storedSnapshot?.partyMode || 'trio');
  const [focusMode, setFocusMode] = useState(storedSnapshot?.focusMode || 'balanced');

  const totalEffectiveExpPct = useMemo(() => {
    const base = Number(serverBaseExpPct) || 0;
    const evt = Number(serverEventExpPct) || 0;
    const vip = hasVip ? Number(vipExpPct) || 0 : 0;
    const book = hasBook ? Number(bookExpPct) || 0 : 0;
    return Math.max(0, base + evt + vip + book);
  }, [serverBaseExpPct, serverEventExpPct, hasVip, vipExpPct, hasBook, bookExpPct]);

  const totalEffectiveDropPct = useMemo(() => {
    const base = Number(serverBaseDropPct) || 0;
    const evt = Number(serverEventDropPct) || 0;
    const vip = hasVip ? Number(vipDropPct) || 0 : 0;
    const book = hasBook ? Number(bookDropPct) || 0 : 0;
    return Math.max(0, base + evt + vip + book);
  }, [serverBaseDropPct, serverEventDropPct, hasVip, vipDropPct, hasBook, bookDropPct]);

  const budgetMinutes = useMemo(() => Math.max(15, Math.round((Number(playHours) || 2) * 60)), [playHours]);

  // Step-by-step Wizard Modal State (opens on "Crear Rutina")
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);

  // Firebase config & authentication state
  const [firebaseConfig, setFirebaseConfig] = useState(() => {
    try {
      const saved = localStorage.getItem(FIREBASE_CONFIG_STORAGE_KEY);
      return saved ? { ...DEFAULT_FIREBASE_CONFIG, ...JSON.parse(saved) } : DEFAULT_FIREBASE_CONFIG;
    } catch {
      return DEFAULT_FIREBASE_CONFIG;
    }
  });

  const [adminAccounts, setAdminAccounts] = useState(() => {
    try {
      const saved = localStorage.getItem(ADMIN_ACCOUNT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_ADMIN_HANDLES;
  });

  const [adminAccountInput, setAdminAccountInput] = useState('');
  const [authUser, setAuthUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [guestSessionActive, setGuestSessionActive] = useState(true);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [configDraft, setConfigDraft] = useState(firebaseConfig);
  const [toastMessage, setToastMessage] = useState('');
  const [routineSavedBanner, setRoutineSavedBanner] = useState(false);

  const [roster, setRoster] = useState(() =>
    Array.isArray(storedSnapshot?.roster) && storedSnapshot.roster.length > 0 ? storedSnapshot.roster : INITIAL_ROSTER
  );

  const [spots, setSpots] = useState(() =>
    Array.isArray(storedSnapshot?.spots) && storedSnapshot.spots.length > 0 ? storedSnapshot.spots : INITIAL_SPOTS
  );

  const [routineBlocks, setRoutineBlocks] = useState(() =>
    Array.isArray(storedSnapshot?.routineBlocks) ? storedSnapshot.routineBlocks : []
  );

  const [checkIns, setCheckIns] = useState(() =>
    Array.isArray(storedSnapshot?.checkIns) && storedSnapshot.checkIns.length > 0
      ? storedSnapshot.checkIns
      : INITIAL_CHECKINS
  );

  const [dailyQuests, setDailyQuests] = useState(() =>
    Array.isArray(storedSnapshot?.dailyQuests) && storedSnapshot.dailyQuests.length > 0
      ? storedSnapshot.dailyQuests
      : INITIAL_DAILY_QUESTS
  );

  const [prepItems, setPrepItems] = useState(() =>
    Array.isArray(storedSnapshot?.prepItems) && storedSnapshot.prepItems.length > 0
      ? storedSnapshot.prepItems
      : INITIAL_PREP_ITEMS
  );

  // Ensemble Timer (shown only when routine/roster has Ensemble role or class)
  const ENSEMBLE_DURATION_SECONDS = 180;
  const [ensembleSecondsLeft, setEnsembleSecondsLeft] = useState(ENSEMBLE_DURATION_SECONDS);
  const [ensembleRunning, setEnsembleRunning] = useState(false);
  const [ensembleCyclesCompleted, setEnsembleCyclesCompleted] = useState(0);
  const [ensembleAlertActive, setEnsembleAlertActive] = useState(false);
  const [escortWipes, setEscortWipes] = useState(0);

  const [activeTab, setActiveTab] = useState('routine');
  const [newCharName, setNewCharName] = useState('');
  const [newCharClass, setNewCharClass] = useState('Rune Knight');
  const [newCharTransc, setNewCharTransc] = useState(true);
  const [newCharRoleKey, setNewCharRoleKey] = useState('aoeDps');
  const [newCharGearKey, setNewCharGearKey] = useState('edenSet');
  const [newCharBaseLv, setNewCharBaseLv] = useState(105);
  const [newCharJobLv, setNewCharJobLv] = useState(22);

  const [newQuestName, setNewQuestName] = useState('');
  const [newQuestZone, setNewQuestZone] = useState('Freya Field');
  const [newQuestBracket, setNewQuestBracket] = useState('105–130');
  const [newQuestTarget, setNewQuestTarget] = useState(1);

  const [newPrepLabel, setNewPrepLabel] = useState('');
  const [newPrepOwner, setNewPrepOwner] = useState('Trio Party');
  const [newPrepNotes, setNewPrepNotes] = useState('');

  const [editingSpotId, setEditingSpotId] = useState(null);
  const [spotForm, setSpotForm] = useState({
    title: '',
    category: 'Grind Spot',
    minBaseLv: 105,
    maxBaseLv: 130,
    suggestedMinutes: 25,
    location: '',
    naviLocation: '',
    expRating: 'High',
    requiresEnsemble: true,
    isEscort: false,
    recommendedParty: 'Trio (Tank + DPS + Minstrel)',
    notes: '',
  });
  const [jsonBuffer, setJsonBuffer] = useState('');
  const [jsonFeedback, setJsonFeedback] = useState('');
  const fileInputRef = useRef(null);

  const [checkinNote, setCheckinNote] = useState('');
  const [checkinSubmitted, setCheckinSubmitted] = useState(false);

  const notify = useCallback((msg) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(''), 3400);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    if (!ensembleRunning) return;
    const interval = setInterval(() => {
      setEnsembleSecondsLeft((prev) => {
        if (prev <= 1) {
          setEnsembleRunning(false);
          setEnsembleAlertActive(true);
          setEnsembleCyclesCompleted((c) => c + 1);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [ensembleRunning]);

  const handleToggleEnsemble = () => {
    if (ensembleSecondsLeft === 0) {
      setEnsembleSecondsLeft(ENSEMBLE_DURATION_SECONDS);
      setEnsembleAlertActive(false);
      setEnsembleRunning(true);
      return;
    }
    setEnsembleAlertActive(false);
    setEnsembleRunning((r) => !r);
  };

  const handleResetEnsemble = () => {
    setEnsembleRunning(false);
    setEnsembleAlertActive(false);
    setEnsembleSecondsLeft(ENSEMBLE_DURATION_SECONDS);
  };

  const handleRenewEnsembleCycle = () => {
    setEnsembleAlertActive(false);
    setEnsembleSecondsLeft(ENSEMBLE_DURATION_SECONDS);
    setEnsembleRunning(true);
    notify(t.renew3m);
  };

  const persistLocalSnapshot = useCallback(
    (
      nextRoster = roster,
      nextSpots = spots,
      nextRoutine = routineBlocks,
      nextBudget = budgetMinutes,
      nextCheckIns = checkIns,
      nextQuests = dailyQuests,
      nextPrep = prepItems,
      nextSavedRoutines = savedRoutines,
      nextGuides = guidesList
    ) => {
      try {
        localStorage.setItem(
          LOCAL_STATE_STORAGE_KEY,
          JSON.stringify({
            hubTitle,
            discordUrl,
            fourthBtnLabel,
            fourthBtnDesc,
            fourthBtnUrl,
            routineName,
            serverName,
            serverBaseExpPct,
            serverEventExpPct,
            serverBaseDropPct,
            serverEventDropPct,
            hasVip,
            vipExpPct,
            vipDropPct,
            hasBook,
            bookExpPct,
            bookDropPct,
            playHours,
            partyMode,
            focusMode,
            roster: nextRoster,
            spots: nextSpots,
            routineBlocks: nextRoutine,
            budgetMinutes: nextBudget,
            checkIns: nextCheckIns,
            dailyQuests: nextQuests,
            prepItems: nextPrep,
            savedRoutines: nextSavedRoutines,
            guidesList: nextGuides,
          })
        );
      } catch {
        // ignore
      }
    },
    [
      hubTitle,
      discordUrl,
      fourthBtnLabel,
      fourthBtnDesc,
      fourthBtnUrl,
      routineName,
      serverName,
      serverBaseExpPct,
      serverEventExpPct,
      serverBaseDropPct,
      serverEventDropPct,
      hasVip,
      vipExpPct,
      vipDropPct,
      hasBook,
      bookExpPct,
      bookDropPct,
      playHours,
      partyMode,
      focusMode,
      roster,
      spots,
      routineBlocks,
      budgetMinutes,
      checkIns,
      dailyQuests,
      prepItems,
      savedRoutines,
      guidesList,
    ]
  );

  const syncToFirestoreUserScope = useCallback(
    async (uid, payload) => {
      if (!isConfigValid(firebaseConfig) || !uid) return;
      try {
        const sdk = await loadFirebaseModules();
        const app = sdk.getApps().length ? sdk.getApp() : sdk.initializeApp(firebaseConfig);
        const db = sdk.getFirestore(app);
        const userDocRef = sdk.doc(db, 'users', uid, 'freyaBooster', 'state');
        await sdk.setDoc(
          userDocRef,
          {
            hubTitle: payload.hubTitle ?? hubTitle,
            discordUrl: payload.discordUrl ?? discordUrl,
            fourthBtnLabel: payload.fourthBtnLabel ?? fourthBtnLabel,
            fourthBtnDesc: payload.fourthBtnDesc ?? fourthBtnDesc,
            fourthBtnUrl: payload.fourthBtnUrl ?? fourthBtnUrl,
            routineName: payload.routineName ?? routineName,
            serverName: payload.serverName ?? serverName,
            serverBaseExpPct: payload.serverBaseExpPct ?? serverBaseExpPct,
            serverEventExpPct: payload.serverEventExpPct ?? serverEventExpPct,
            serverBaseDropPct: payload.serverBaseDropPct ?? serverBaseDropPct,
            serverEventDropPct: payload.serverEventDropPct ?? serverEventDropPct,
            hasVip: payload.hasVip ?? hasVip,
            vipExpPct: payload.vipExpPct ?? vipExpPct,
            vipDropPct: payload.vipDropPct ?? vipDropPct,
            hasBook: payload.hasBook ?? hasBook,
            bookExpPct: payload.bookExpPct ?? bookExpPct,
            bookDropPct: payload.bookDropPct ?? bookDropPct,
            playHours: payload.playHours ?? playHours,
            partyMode: payload.partyMode ?? partyMode,
            focusMode: payload.focusMode ?? focusMode,
            roster: payload.roster ?? roster,
            spots: payload.spots ?? spots,
            routineBlocks: payload.routineBlocks ?? routineBlocks,
            budgetMinutes: payload.budgetMinutes ?? budgetMinutes,
            escortWipes: payload.escortWipes ?? escortWipes,
            ensembleCyclesCompleted: payload.ensembleCyclesCompleted ?? ensembleCyclesCompleted,
            dailyQuests: payload.dailyQuests ?? dailyQuests,
            prepItems: payload.prepItems ?? prepItems,
            savedRoutines: payload.savedRoutines ?? savedRoutines,
            guidesList: payload.guidesList ?? guidesList,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      } catch {
        // ignore
      }
    },
    [
      firebaseConfig,
      hubTitle,
      discordUrl,
      fourthBtnLabel,
      fourthBtnDesc,
      fourthBtnUrl,
      routineName,
      serverName,
      serverBaseExpPct,
      serverEventExpPct,
      serverBaseDropPct,
      serverEventDropPct,
      hasVip,
      vipExpPct,
      vipDropPct,
      hasBook,
      bookExpPct,
      bookDropPct,
      playHours,
      partyMode,
      focusMode,
      roster,
      spots,
      routineBlocks,
      budgetMinutes,
      escortWipes,
      ensembleCyclesCompleted,
      dailyQuests,
      prepItems,
      savedRoutines,
      guidesList,
    ]
  );

  const saveCheckInToFirestore = useCallback(
    async (uid, entry) => {
      if (!isConfigValid(firebaseConfig) || !uid) return;
      try {
        const sdk = await loadFirebaseModules();
        const app = sdk.getApps().length ? sdk.getApp() : sdk.initializeApp(firebaseConfig);
        const db = sdk.getFirestore(app);
        const logsCol = sdk.collection(db, 'users', uid, 'freyaBoosterLogs');
        await sdk.addDoc(logsCol, {
          ...entry,
          createdAt: new Date().toISOString(),
        });
      } catch {
        // ignore
      }
    },
    [firebaseConfig]
  );

  useEffect(() => {
    if (!isConfigValid(firebaseConfig)) return;
    let active = true;
    loadFirebaseModules()
      .then((sdk) => {
        if (!active) return;
        const app = sdk.getApps().length ? sdk.getApp() : sdk.initializeApp(firebaseConfig);
        const auth = sdk.getAuth(app);
        const unsub = sdk.onAuthStateChanged(auth, async (user) => {
          if (!active) return;
          if (user) {
            setAuthUser({ uid: user.uid, email: user.email || 'ratafoxlimited' });
            setGuestSessionActive(false);
            try {
              const db = sdk.getFirestore(app);
              const userDocRef = sdk.doc(db, 'users', user.uid, 'freyaBooster', 'state');
              const snap = await sdk.getDoc(userDocRef);
              if (snap.exists() && active) {
                const data = snap.data();
                if (data.hubTitle) {
                  setHubTitle(data.hubTitle);
                  setHubTitleDraft(data.hubTitle);
                }
                if (data.discordUrl) setDiscordUrl(data.discordUrl);
                if (typeof data.fourthBtnLabel === 'string') setFourthBtnLabel(data.fourthBtnLabel);
                if (typeof data.fourthBtnDesc === 'string') setFourthBtnDesc(data.fourthBtnDesc);
                if (typeof data.fourthBtnUrl === 'string') setFourthBtnUrl(data.fourthBtnUrl);
                if (data.routineName) setRoutineName(data.routineName);
                if (data.serverName) setServerName(data.serverName);
                if (typeof data.serverBaseExpPct === 'number') setServerBaseExpPct(data.serverBaseExpPct);
                if (typeof data.serverEventExpPct === 'number') setServerEventExpPct(data.serverEventExpPct);
                if (typeof data.serverBaseDropPct === 'number') setServerBaseDropPct(data.serverBaseDropPct);
                if (typeof data.serverEventDropPct === 'number') setServerEventDropPct(data.serverEventDropPct);
                if (typeof data.hasVip === 'boolean') setHasVip(data.hasVip);
                if (typeof data.vipExpPct === 'number') setVipExpPct(data.vipExpPct);
                if (typeof data.vipDropPct === 'number') setVipDropPct(data.vipDropPct);
                if (typeof data.hasBook === 'boolean') setHasBook(data.hasBook);
                if (typeof data.bookExpPct === 'number') setBookExpPct(data.bookExpPct);
                if (typeof data.bookDropPct === 'number') setBookDropPct(data.bookDropPct);
                if (typeof data.playHours === 'number') setPlayHours(data.playHours);
                if (data.partyMode) setPartyMode(data.partyMode);
                if (data.focusMode) setFocusMode(data.focusMode);
                if (Array.isArray(data.roster) && data.roster.length) setRoster(data.roster);
                if (Array.isArray(data.spots) && data.spots.length) setSpots(data.spots);
                if (Array.isArray(data.routineBlocks)) setRoutineBlocks(data.routineBlocks);
                if (typeof data.escortWipes === 'number') setEscortWipes(data.escortWipes);
                if (typeof data.ensembleCyclesCompleted === 'number') {
                  setEnsembleCyclesCompleted(data.ensembleCyclesCompleted);
                }
                if (Array.isArray(data.dailyQuests) && data.dailyQuests.length) setDailyQuests(data.dailyQuests);
                if (Array.isArray(data.prepItems) && data.prepItems.length) setPrepItems(data.prepItems);
                if (Array.isArray(data.savedRoutines)) setSavedRoutines(data.savedRoutines);
                if (Array.isArray(data.guidesList) && data.guidesList.length) setGuidesList(data.guidesList);
              }
              const logsCol = sdk.collection(db, 'users', user.uid, 'freyaBoosterLogs');
              const logsSnap = await sdk.getDocs(sdk.query(logsCol, sdk.orderBy('createdAt', 'desc'), sdk.limit(20)));
              if (!logsSnap.empty && active) {
                const loadedLogs = logsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
                setCheckIns(loadedLogs);
              }
            } catch {
              // ignore
            }
          } else {
            setAuthUser(null);
          }
        });
        return () => unsub && unsub();
      })
      .catch(() => {
        // ignore
      });
    return () => {
      active = false;
    };
  }, [firebaseConfig, guestSessionActive]);

  useEffect(() => {
    persistLocalSnapshot(roster, spots, routineBlocks, budgetMinutes, checkIns, dailyQuests, prepItems, savedRoutines, guidesList);
  }, [roster, spots, routineBlocks, budgetMinutes, checkIns, dailyQuests, prepItems, savedRoutines, guidesList, persistLocalSnapshot]);

  const resolveLoginEmail = (rawId) => {
    const trimmed = rawId.trim();
    if (trimmed.includes('@')) return trimmed;
    return `${trimmed.toLowerCase()}@freya-admin.local`;
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    const rawId = emailInput.trim();
    if (!rawId || !passwordInput.trim()) {
      setAuthError('Enter account/email and password.');
      return;
    }

    const isAdminHandle = matchesAdminIdentity(rawId, adminAccounts);

    if (isConfigValid(firebaseConfig)) {
      setAuthLoading(true);
      try {
        const sdk = await loadFirebaseModules();
        const app = sdk.getApps().length ? sdk.getApp() : sdk.initializeApp(firebaseConfig);
        const auth = sdk.getAuth(app);
        const targetEmail = resolveLoginEmail(rawId);
        const cred =
          authMode === 'register'
            ? await sdk.createUserWithEmailAndPassword(auth, targetEmail, passwordInput)
            : await sdk.signInWithEmailAndPassword(auth, targetEmail, passwordInput);
        setAuthUser({
          uid: cred.user.uid,
          email: cred.user.email || rawId,
          isAdmin: isAdminHandle || matchesAdminIdentity(cred.user.email, adminAccounts),
        });
        setGuestSessionActive(false);
        setPasswordInput('');
        await syncToFirestoreUserScope(cred.user.uid, { roster, spots, routineBlocks, budgetMinutes });
        notify(authMode === 'register' ? 'Account created.' : `Signed in as ${cred.user.email || rawId}.`);
        setAuthLoading(false);
        return;
      } catch (err) {
        if (!isAdminHandle) {
          setAuthError(err?.message || 'Authentication failed.');
          setAuthLoading(false);
          return;
        }
      }
      setAuthLoading(false);
    }

    if (isAdminHandle) {
      setAuthUser({
        uid: `admin-${rawId.toLowerCase()}`,
        email: rawId,
        isAdmin: true,
      });
      setGuestSessionActive(false);
      setPasswordInput('');
      notify(`Admin access unlocked for ${rawId}.`);
      return;
    }

    setAuthError('Use an admin account (e.g. ratafoxlimited) or configure Firebase Authentication.');
  };

  const handleEnterGuestDemo = () => {
    setAuthError('');
    setGuestSessionActive(true);
    setAuthUser({ uid: 'demo-freya-guest', email: 'guest@freya-latam.local', isAdmin: false });
    notify(t.demoGuestMode);
  };

  const handleSignOut = async () => {
    setAuthError('');
    if (
      isConfigValid(firebaseConfig) &&
      authUser &&
      !String(authUser.uid).startsWith('demo-') &&
      !String(authUser.uid).startsWith('admin-')
    ) {
      try {
        const sdk = await loadFirebaseModules();
        const app = sdk.getApps().length ? sdk.getApp() : sdk.initializeApp(firebaseConfig);
        const auth = sdk.getAuth(app);
        await sdk.signOut(auth);
      } catch {
        // ignore
      }
    }
    setAuthUser(null);
    setGuestSessionActive(false);
    setShowConfigModal(false);
    setShowAdminPanel(false);
    notify(t.signOut);
  };

  const handleAddAdminAccount = (e) => {
    e.preventDefault();
    const cleaned = (adminAccountInput || '').trim().toLowerCase();
    if (!cleaned) return;
    setAdminAccounts((prev) => {
      const next = prev.includes(cleaned) ? prev : [...prev, cleaned];
      try {
        localStorage.setItem(ADMIN_ACCOUNT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setAdminAccountInput('');
    notify(`Admin "${cleaned}" saved.`);
  };

  const handleSaveFirebaseConfig = (e) => {
    e.preventDefault();
    const cleaned = {
      apiKey: (configDraft.apiKey || '').trim(),
      authDomain: (configDraft.authDomain || '').trim(),
      projectId: (configDraft.projectId || '').trim(),
      storageBucket: (configDraft.storageBucket || '').trim(),
      messagingSenderId: (configDraft.messagingSenderId || '').trim(),
      appId: (configDraft.appId || '').trim(),
    };
    setFirebaseConfig(cleaned);
    try {
      localStorage.setItem(FIREBASE_CONFIG_STORAGE_KEY, JSON.stringify(cleaned));
    } catch {
      // ignore
    }
    setShowConfigModal(false);
    notify('Firebase configuration saved.');
  };

  // Save/Snapshot Routine into Saved Routines List so user can select & resume any routine later
  const upsertSavedRoutineSnapshot = useCallback(
    (customName, customRoster, customBlocks) => {
      const cleanName = (customName || routineName || `${serverName} Routine`).trim();
      const summaryChars = customRoster
        .map((c) => `${c.name} (${Math.min(MAX_BASE_LEVEL, Number(c.baseLevel) || 105)}/${Math.min(MAX_JOB_LEVEL, Number(c.jobLevel) || 22)})`)
        .join(', ');
      const snapshot = {
        id: `saved-routine-${Date.now()}`,
        name: cleanName,
        serverName,
        totalExpPct: totalEffectiveExpPct,
        totalDropPct: totalEffectiveDropPct,
        playHours,
        partyMode,
        focusMode,
        summaryChars,
        updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        roster: customRoster,
        routineBlocks: customBlocks,
      };
      setSavedRoutines((prev) => {
        const next = [snapshot, ...prev.filter((r) => r.name !== cleanName)].slice(0, 20);
        setSelectedSavedRoutineId(snapshot.id);
        if (authUser && authUser.uid !== 'demo-freya-guest') {
          syncToFirestoreUserScope(authUser.uid, { savedRoutines: next, routineName: cleanName });
        }
        return next;
      });
    },
    [routineName, serverName, totalEffectiveExpPct, totalEffectiveDropPct, playHours, partyMode, focusMode, authUser, syncToFirestoreUserScope]
  );

  const handleLoadSavedRoutine = (idToLoad) => {
    const targetId = idToLoad || selectedSavedRoutineId;
    const found = savedRoutines.find((r) => r.id === targetId);
    if (!found) return;
    setSelectedSavedRoutineId(found.id);
    setRoutineName(found.name);
    if (found.serverName) setServerName(found.serverName);
    if (typeof found.playHours === 'number') setPlayHours(found.playHours);
    if (found.partyMode) setPartyMode(found.partyMode);
    if (found.focusMode) setFocusMode(found.focusMode);
    if (Array.isArray(found.roster) && found.roster.length > 0) setRoster(found.roster);
    if (Array.isArray(found.routineBlocks) && found.routineBlocks.length > 0) setRoutineBlocks(found.routineBlocks);
    setPortalSection('routines');
    setActiveTab('routine');
    notify(`${t.loadRoutineBtn}: ${found.name}`);
  };

  const handleDeleteSavedRoutine = (idToDelete) => {
    const targetId = idToDelete || selectedSavedRoutineId;
    if (!targetId) return;
    setSavedRoutines((prev) => {
      const next = prev.filter((r) => r.id !== targetId);
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { savedRoutines: next });
      }
      return next;
    });
    if (selectedSavedRoutineId === targetId) setSelectedSavedRoutineId('');
  };

  const handleSetPartySize = (targetSize) => {
    const clamped = Math.max(1, Math.min(6, Number(targetSize) || 3));
    setRoster((prev) => {
      if (prev.length === clamped) return prev;
      if (prev.length > clamped) return prev.slice(0, clamped);
      const next = [...prev];
      const presets = [
        { className: 'Arch Bishop', isTranscendent: true, roleKey: 'healerSupport', gearKey: 'edenSet' },
        { className: 'Shadow Chaser', isTranscendent: true, roleKey: 'debuffUtility', gearKey: 'ownGear' },
        { className: 'Sura', isTranscendent: true, roleKey: 'mvpHunter', gearKey: 'ownGear' },
      ];
      while (next.length < clamped) {
        const idx = next.length;
        const tpl = presets[idx % presets.length];
        next.push({
          id: `char-${Date.now()}-${idx}`,
          name: `Member${idx + 1}`,
          className: tpl.className,
          isTranscendent: tpl.isTransc,
          roleKey: tpl.roleKey,
          gearKey: tpl.gearKey,
          baseLevel: 105,
          jobLevel: 22,
          baseExpPct: 0,
          jobExpPct: 0,
          boosterActive: true,
          notes: '',
        });
      }
      return next;
    });
  };

  const handleLoadSeededTrio = () => {
    setRoster(INITIAL_ROSTER);
    notify(t.useTrio105);
  };

  const handleUpdateCharacter = (id, patch) => {
    const normalizedPatch = { ...patch };
    if (typeof normalizedPatch.baseLevel === 'number') {
      normalizedPatch.baseLevel = Math.max(1, Math.min(MAX_BASE_LEVEL, normalizedPatch.baseLevel));
    }
    if (typeof normalizedPatch.jobLevel === 'number') {
      normalizedPatch.jobLevel = Math.max(1, Math.min(MAX_JOB_LEVEL, normalizedPatch.jobLevel));
    }
    setRoster((prev) => {
      const next = prev.map((c) => {
        if (c.id !== id) return c;
        const updated = { ...c, ...normalizedPatch };
        if (typeof normalizedPatch.baseLevel === 'number' || typeof normalizedPatch.isTranscendent === 'boolean') {
          const allowedClasses = getClassesForBaseLevel(updated.baseLevel, updated.isTranscendent);
          if (!allowedClasses.some((item) => item.value === updated.className) && allowedClasses.length > 0) {
            updated.className = allowedClasses[0].value;
          }
        }
        return updated;
      });
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { roster: next });
      }
      return next;
    });
  };

  const handleAddCharacter = (e) => {
    e.preventDefault();
    if (!newCharName.trim()) return;
    const safeBase = Math.max(1, Math.min(MAX_BASE_LEVEL, Number(newCharBaseLv) || 105));
    const safeJob = Math.max(1, Math.min(MAX_JOB_LEVEL, Number(newCharJobLv) || 22));
    const entry = {
      id: `char-${Date.now()}`,
      name: newCharName.trim(),
      className: newCharClass,
      isTranscendent: Boolean(newCharTransc),
      roleKey: newCharRoleKey,
      gearKey: newCharGearKey,
      baseLevel: safeBase,
      jobLevel: safeJob,
      baseExpPct: 0,
      jobExpPct: 0,
      boosterActive: true,
      notes: '',
    };
    setRoster((prev) => {
      const next = [...prev, entry];
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { roster: next });
      }
      return next;
    });
    setNewCharName('');
    notify(`${entry.name} (${safeBase}/${safeJob})`);
  };

  const handleRemoveCharacter = (id) => {
    setRoster((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { roster: next });
      }
      return next;
    });
  };

  const handleGenerateRoutine = (customRoster = roster) => {
    const generated = buildDynamicRoutine(customRoster, spots, budgetMinutes, {
      totalExpPct: totalEffectiveExpPct,
      totalDropPct: totalEffectiveDropPct,
      focusMode,
      dailyQuests,
      prepItems,
    });
    setRoutineBlocks(generated);
    setRoutineSavedBanner(true);
    setWizardOpen(false);
    upsertSavedRoutineSnapshot(routineName, customRoster, generated);
    persistLocalSnapshot(customRoster, spots, generated, budgetMinutes, checkIns, dailyQuests, prepItems);
    if (authUser && authUser.uid !== 'demo-freya-guest') {
      syncToFirestoreUserScope(authUser.uid, {
        roster: customRoster,
        routineBlocks: generated,
        routineName,
        budgetMinutes,
      });
    }
    notify(`${t.generateAndSaveRoutine}: ${routineName}`);
  };

  const handleSaveCurrentRoutine = () => {
    upsertSavedRoutineSnapshot(routineName, roster, routineBlocks);
    persistLocalSnapshot(roster, spots, routineBlocks, budgetMinutes, checkIns, dailyQuests, prepItems);
    if (authUser && authUser.uid !== 'demo-freya-guest') {
      syncToFirestoreUserScope(authUser.uid, {
        roster,
        spots,
        routineBlocks,
        budgetMinutes,
        escortWipes,
        ensembleCyclesCompleted,
      });
    }
    setRoutineSavedBanner(true);
    notify(t.savedRoutineBanner);
  };

  const handleToggleBlockComplete = (blockId) => {
    setRoutineBlocks((prev) => {
      const next = prev.map((b) => (b.blockId === blockId ? { ...b, completed: !b.completed } : b));
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { routineBlocks: next });
      }
      return next;
    });
  };

  const handleSaveAdvanceAndRegenerate = (e) => {
    e.preventDefault();
    const regenerated = buildDynamicRoutine(roster, spots, budgetMinutes, {
      totalExpPct: totalEffectiveExpPct,
      totalDropPct: totalEffectiveDropPct,
      focusMode,
      dailyQuests,
      prepItems,
    });
    setRoutineBlocks(regenerated);
    setRoutineSavedBanner(true);
    upsertSavedRoutineSnapshot(routineName, roster, regenerated);
    persistLocalSnapshot(roster, spots, regenerated, budgetMinutes, checkIns, dailyQuests, prepItems);
    if (authUser && authUser.uid !== 'demo-freya-guest') {
      syncToFirestoreUserScope(authUser.uid, {
        roster,
        routineBlocks: regenerated,
        budgetMinutes,
      });
    }
    notify(t.advanceSavedMsg);
  };

  const handleRecordEscortWipe = (delta) => {
    setEscortWipes((prev) => {
      const next = Math.max(0, prev + delta);
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { escortWipes: next });
      }
      return next;
    });
    if (delta > 0) {
      notify(t.addWipe);
    }
  };

  const handleStepDailyQuest = (questId, delta) => {
    setDailyQuests((prev) => {
      const next = prev.map((q) => {
        if (q.id !== questId) return q;
        const target = Math.max(1, Number(q.targetCount) || 1);
        const count = Math.max(0, Math.min(target, (Number(q.currentCount) || 0) + delta));
        return { ...q, currentCount: count, completed: count >= target };
      });
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { dailyQuests: next });
      }
      return next;
    });
  };

  const handleToggleDailyQuestDone = (questId) => {
    setDailyQuests((prev) => {
      const next = prev.map((q) => {
        if (q.id !== questId) return q;
        const target = Math.max(1, Number(q.targetCount) || 1);
        const nextDone = !q.completed;
        return { ...q, completed: nextDone, currentCount: nextDone ? target : 0 };
      });
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { dailyQuests: next });
      }
      return next;
    });
  };

  const handleAddDailyQuest = (e) => {
    e.preventDefault();
    if (!newQuestName.trim()) return;
    const target = Math.max(1, Math.min(20, Number(newQuestTarget) || 1));
    const entry = {
      id: `dq-${Date.now()}`,
      name: newQuestName.trim(),
      npcOrBoard: 'Custom Daily Board',
      zone: newQuestZone.trim() || `${serverName} Field`,
      levelBracket: newQuestBracket.trim() || '105–130',
      rewardFocus: 'Base / Job EXP',
      targetCount: target,
      currentCount: 0,
      completed: false,
    };
    setDailyQuests((prev) => {
      const next = [...prev, entry];
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { dailyQuests: next });
      }
      return next;
    });
    setNewQuestName('');
    notify(entry.name);
  };

  const handleResetDailyQuests = () => {
    setDailyQuests((prev) => {
      const next = prev.map((q) => ({ ...q, currentCount: 0, completed: false }));
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { dailyQuests: next });
      }
      return next;
    });
    notify(t.resetQuests);
  };

  const handleTogglePrepItem = (prepId) => {
    setPrepItems((prev) => {
      const next = prev.map((p) => (p.id === prepId ? { ...p, ready: !p.ready } : p));
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { prepItems: next });
      }
      return next;
    });
  };

  const handleAddPrepItem = (e) => {
    e.preventDefault();
    if (!newPrepLabel.trim()) return;
    const item = {
      id: `prep-${Date.now()}`,
      label: newPrepLabel.trim(),
      category: 'Consumable',
      owner: newPrepOwner.trim() || 'Party',
      ready: false,
      notes: newPrepNotes.trim() || '',
    };
    setPrepItems((prev) => {
      const next = [...prev, item];
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { prepItems: next });
      }
      return next;
    });
    setNewPrepLabel('');
    setNewPrepNotes('');
    notify(item.label);
  };

  const resetSpotForm = () => {
    setEditingSpotId(null);
    setSpotForm({
      title: '',
      category: 'Grind Spot',
      minBaseLv: 105,
      maxBaseLv: 130,
      suggestedMinutes: 25,
      location: '',
      naviLocation: '',
      expRating: 'High',
      requiresEnsemble: true,
      isEscort: false,
      recommendedParty: 'Trio (Tank + DPS + Minstrel)',
      notes: '',
    });
  };

  const handleStartEditSpot = (spot) => {
    setEditingSpotId(spot.id);
    setSpotForm({
      title: spot.title,
      category: spot.category || 'Grind Spot',
      minBaseLv: spot.minBaseLv ?? 100,
      maxBaseLv: spot.maxBaseLv ?? 130,
      suggestedMinutes: spot.suggestedMinutes ?? 25,
      location: spot.location || '',
      naviLocation: spot.naviLocation || '',
      expRating: spot.expRating || 'High',
      requiresEnsemble: Boolean(spot.requiresEnsemble),
      isEscort: Boolean(spot.isEscort),
      recommendedParty: spot.recommendedParty || 'Trio',
      notes: spot.notes || '',
    });
  };

  const handleSaveSpotForm = (e) => {
    e.preventDefault();
    if (!spotForm.title.trim()) return;
    const normalized = {
      id: editingSpotId || `spot-${Date.now()}`,
      title: spotForm.title.trim(),
      category: spotForm.category,
      minBaseLv: Math.max(1, Math.min(MAX_BASE_LEVEL, Number(spotForm.minBaseLv) || 105)),
      maxBaseLv: Math.max(1, Math.min(MAX_BASE_LEVEL, Number(spotForm.maxBaseLv) || 130)),
      suggestedMinutes: Math.max(5, Math.min(180, Number(spotForm.suggestedMinutes) || 25)),
      location: spotForm.location.trim() || `${serverName} Field`,
      naviLocation: spotForm.naviLocation.trim() || spotForm.location.trim() || `${serverName} Field`,
      expRating: spotForm.expRating,
      requiresEnsemble: Boolean(spotForm.requiresEnsemble),
      isEscort: Boolean(spotForm.isEscort),
      recommendedParty: spotForm.recommendedParty.trim() || 'Trio',
      notes: spotForm.notes.trim(),
    };

    setSpots((prev) => {
      const next = editingSpotId
        ? prev.map((s) => (s.id === editingSpotId ? normalized : s))
        : [...prev, normalized];
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { spots: next });
      }
      return next;
    });
    resetSpotForm();
    notify(normalized.title);
  };

  const handleDeleteSpot = (spotId) => {
    setSpots((prev) => {
      const next = prev.filter((s) => s.id !== spotId);
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { spots: next });
      }
      return next;
    });
    if (editingSpotId === spotId) resetSpotForm();
    notify(t.deleteBtn);
  };

  const handleExportJson = () => {
    const payload = JSON.stringify({ version: 'freya-105-22-v6', spots, dailyQuests, prepItems, guidesList }, null, 2);
    setJsonBuffer(payload);
    setJsonFeedback(t.exportJson);
    try {
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ro-latam-freya-spots-catalog.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
    notify(t.exportJson);
  };

  const applyImportedJsonText = (rawText) => {
    try {
      const parsed = JSON.parse(rawText);
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.spots) ? parsed.spots : null;
      if (!list || list.length === 0) {
        setJsonFeedback('JSON must contain a non-empty array or "spots" array.');
        return;
      }
      const sanitized = list.map((item, idx) => ({
        id: String(item.id || `imported-spot-${Date.now()}-${idx}`),
        title: String(item.title || `Custom Spot #${idx + 1}`).trim(),
        category: String(item.category || 'Grind Spot'),
        minBaseLv: Math.max(1, Math.min(MAX_BASE_LEVEL, Number(item.minBaseLv) || 105)),
        maxBaseLv: Math.max(1, Math.min(MAX_BASE_LEVEL, Number(item.maxBaseLv) || 130)),
        suggestedMinutes: Math.max(5, Math.min(180, Number(item.suggestedMinutes) || 25)),
        location: String(item.location || `${serverName} Map`),
        naviLocation: String(item.naviLocation || item.location || `${serverName} Map`),
        expRating: String(item.expRating || 'High'),
        requiresEnsemble: Boolean(item.requiresEnsemble),
        isEscort: Boolean(item.isEscort),
        recommendedParty: String(item.recommendedParty || 'Trio'),
        notes: String(item.notes || ''),
      }));
      setSpots(sanitized);
      const updatedRoutine = buildDynamicRoutine(roster, sanitized, budgetMinutes, {
        totalExpPct: totalEffectiveExpPct,
        totalDropPct: totalEffectiveDropPct,
        focusMode,
      });
      setRoutineBlocks(updatedRoutine);
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { spots: sanitized, routineBlocks: updatedRoutine });
      }
      setJsonFeedback(`${sanitized.length} spots`);
      notify(`${sanitized.length} spots`);
    } catch (err) {
      setJsonFeedback(err?.message || 'JSON error');
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      setJsonBuffer(text);
      applyImportedJsonText(text);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddGuideVideo = (e) => {
    e.preventDefault();
    if (!newGuideForm.title.trim()) return;
    const entry = {
      id: `guide-${Date.now()}`,
      title: newGuideForm.title.trim(),
      category: newGuideForm.category.trim() || 'Guide',
      url: newGuideForm.url.trim(),
      summary: newGuideForm.summary.trim(),
    };
    setGuidesList((prev) => {
      const next = [entry, ...prev];
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { guidesList: next });
      }
      return next;
    });
    setNewGuideForm({ title: '', category: 'Instance / Guide', url: '', summary: '' });
    notify(entry.title);
  };

  const handleDeleteGuide = (id) => {
    setGuidesList((prev) => {
      const next = prev.filter((g) => g.id !== id);
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { guidesList: next });
      }
      return next;
    });
  };

  const pendingBlocks = useMemo(() => routineBlocks.filter((b) => !b.completed), [routineBlocks]);
  const completedBlocks = useMemo(() => routineBlocks.filter((b) => b.completed), [routineBlocks]);
  const completedBlocksCount = completedBlocks.length;
  const completedQuestsCount = useMemo(() => dailyQuests.filter((q) => q.completed).length, [dailyQuests]);
  const readyPrepCount = useMemo(() => prepItems.filter((p) => p.ready).length, [prepItems]);

  // Show 3-minute Ensemble timer only when active routine or roster includes an Ensemble role/class
  const showEnsembleTimer = useMemo(() => {
    const hasEnsembleBlock = pendingBlocks.some((b) => Boolean(b.requiresEnsemble));
    const hasEnsembleChar = roster.some(
      (c) =>
        c.roleKey === 'ensembleSupport' ||
        /minstrel|wanderer|bard|dancer|ensemble/i.test(String(c.className || ''))
    );
    return hasEnsembleBlock || hasEnsembleChar;
  }, [pendingBlocks, roster]);

  const handleSubmitEndOfDayCheckIn = (e) => {
    e.preventDefault();
    const now = new Date();
    const dateStr = now.toLocaleDateString(lang === 'pt' ? 'pt-BR' : lang === 'en' ? 'en-US' : 'es-CL', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    });
    const entry = {
      id: `checkin-${Date.now()}`,
      dateLabel: `${dateStr} · ${routineName} (${serverName})`,
      sessionMinutes: budgetMinutes,
      completedBlocks: completedBlocksCount,
      totalBlocks: routineBlocks.length,
      escortWipes,
      ensembleCycles: ensembleCyclesCompleted,
      summaryNote:
        checkinNote.trim() ||
        `${routineName} · ${serverName} (${totalEffectiveExpPct}% EXP / ${totalEffectiveDropPct}% Drop, ${playHours}h) · Blocks ${completedBlocksCount}/${routineBlocks.length} · Wipes ${escortWipes}`,
      characterSnapshots: roster.map((c) => ({
        id: c.id,
        name: c.name,
        baseLevel: c.baseLevel,
        jobLevel: c.jobLevel,
        baseExpPct: c.baseExpPct,
        jobExpPct: c.jobExpPct,
      })),
    };

    setCheckIns((prev) => {
      const next = [entry, ...prev];
      if (authUser && authUser.uid !== 'demo-freya-guest') {
        syncToFirestoreUserScope(authUser.uid, { roster, spots, routineBlocks, budgetMinutes, escortWipes, ensembleCyclesCompleted });
        saveCheckInToFirestore(authUser.uid, entry);
      }
      return next;
    });
    setCheckinNote('');
    setCheckinSubmitted(true);
    notify(t.checkinSavedMsg);
  };

  const avgPartyBase = useMemo(() => {
    if (!roster.length) return 105;
    return (
      roster.reduce((sum, c) => sum + Math.min(MAX_BASE_LEVEL, Number(c.baseLevel) || 0), 0) / roster.length
    ).toFixed(1);
  }, [roster]);

  const avgPartyJob = useMemo(() => {
    if (!roster.length) return 22;
    return (
      roster.reduce((sum, c) => sum + Math.min(MAX_JOB_LEVEL, Number(c.jobLevel) || 0), 0) / roster.length
    ).toFixed(1);
  }, [roster]);

  const isRealSignedIn = Boolean(authUser && authUser.uid && authUser.uid !== 'demo-freya-guest');
  const isAdminUser = Boolean(
    isRealSignedIn && (authUser.isAdmin || matchesAdminIdentity(authUser.email, adminAccounts))
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col">
      {/* Pastel Top Navigation Bar */}
      <header className="border-b border-rose-100 bg-white/95 backdrop-blur sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPortalSection('home')}
              className="h-10 w-10 rounded-2xl bg-rose-100 hover:bg-rose-200 border border-rose-200 flex items-center justify-center text-rose-600 transition"
              title={t.homeBtn}
            >
              <Home className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
                  {hubTitle}
                </h1>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 font-semibold">
                  {serverName} · {t.trioBadge}
                </span>
              </div>
              <p className="text-xs text-slate-500">{t.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* 4 Primary Portal Buttons: Rutinas, Discord, Guías, y 4.º botón */}
            <button
              type="button"
              onClick={() => setPortalSection('routines')}
              className={`text-xs px-3 py-1.5 rounded-xl font-semibold border transition ${
                portalSection === 'routines'
                  ? 'bg-indigo-500 text-white border-indigo-600'
                  : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200'
              }`}
            >
              {t.routinesBtn}
            </button>

            <a
              href={discordUrl || 'https://discord.com'}
              target="_blank"
              rel="noreferrer"
              className="text-xs px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 font-semibold transition"
            >
              {t.discordBtn}
            </a>

            <button
              type="button"
              onClick={() => setPortalSection('guides')}
              className={`text-xs px-3 py-1.5 rounded-xl font-semibold border transition ${
                portalSection === 'guides'
                  ? 'bg-sky-500 text-white border-sky-600'
                  : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-200'
              }`}
            >
              {t.guidesBtn}
            </button>

            {fourthBtnUrl ? (
              <a
                href={fourthBtnUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-semibold transition"
              >
                {fourthBtnLabel || t.fourthBtnDefault}
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setPortalSection('home')}
                className="text-xs px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-semibold transition"
              >
                {fourthBtnLabel || t.fourthBtnDefault}
              </button>
            )}

            {/* Language Switcher ES / PT-BR / EN */}
            <div className="flex items-center rounded-xl bg-slate-100 border border-slate-200 p-0.5 text-xs">
              <span className="px-1.5 text-slate-500 flex items-center">
                <Languages className="w-3.5 h-3.5" />
              </span>
              {['es', 'pt', 'en'].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleChangeLang(code)}
                  className={`px-2 py-1 rounded-lg font-semibold transition ${
                    lang === code ? 'bg-indigo-500 text-white' : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {code === 'pt' ? 'PT-BR' : code.toUpperCase()}
                </button>
              ))}
            </div>

            {isAdminUser && (
              <button
                type="button"
                onClick={() => setShowAdminPanel((v) => !v)}
                className="text-xs px-3 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 text-emerald-900 font-semibold flex items-center gap-1.5 transition"
              >
                <FolderKanban className="w-3.5 h-3.5" />
                <span>{t.adminPanelBtn}</span>
              </button>
            )}

            {isAdminUser && (
              <button
                type="button"
                onClick={() => {
                  setConfigDraft(firebaseConfig);
                  setShowConfigModal(true);
                }}
                className="text-xs px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 font-semibold flex items-center gap-1.5 transition"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{t.firebaseConfigAdmin}</span>
              </button>
            )}

            {isRealSignedIn ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="text-xs px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-medium flex items-center gap-1.5 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.signOut}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleEnterGuestDemo}
                className="text-xs px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-medium flex items-center gap-1.5 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{t.demoGuestMode}</span>
              </button>
            )}
          </div>
        </div>

        {/* Sub-tabs when inside Routines workspace */}
        {portalSection === 'routines' && (
          <div className="max-w-7xl mx-auto px-4 border-t border-slate-100 flex items-center gap-1 overflow-x-auto bg-slate-50/70">
            {[
              { id: 'routine', label: t.tabRoutine, icon: Clock, badge: `${pendingBlocks.length}/${routineBlocks.length}` },
              { id: 'quests', label: t.tabQuests, icon: ListChecks, badge: `${completedQuestsCount}/${dailyQuests.length}` },
              { id: 'prep', label: t.tabPrep, icon: Backpack, badge: `${readyPrepCount}/${prepItems.length}` },
              { id: 'roster', label: t.tabRoster, icon: Users, badge: `${roster.length}` },
              { id: 'catalog', label: t.tabCatalog, icon: MapPin, badge: `${spots.length}` },
              { id: 'checkin', label: t.tabCheckin, icon: CalendarCheck, badge: `${checkIns.length}` },
              { id: 'sources', label: t.tabSources, icon: BookOpen, badge: `${REFERENCE_SOURCES.length}` },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-2.5 text-xs sm:text-sm font-medium flex items-center gap-2 border-b-2 whitespace-nowrap transition ${
                    active
                      ? 'border-indigo-400 text-indigo-700 bg-indigo-50/80'
                      : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/70'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-white text-slate-600 border border-slate-200">
                    {tab.badge}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </header>

      {toastMessage && (
        <div className="fixed bottom-4 right-4 z-50 bg-white border border-indigo-200 text-indigo-900 px-4 py-2.5 rounded-2xl shadow-lg text-xs sm:text-sm flex items-center gap-2 font-medium">
          <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 space-y-6">
        {/* Session & Admin Sign-In Strip (Zero Cloud Firestore / Config leak to public) */}
        <section className="rounded-2xl bg-white border border-sky-100 p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 shadow-sm">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-700">{t.sessionScope}</span>
              {isAdminUser && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                  <Database className="w-3 h-3 inline mr-1" />
                  users/{authUser.uid.slice(0, 8)}.../freyaBooster
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600">
              {t.serverLabel}: <strong className="text-slate-900">{serverName}</strong> · {t.totalExpMultiplier}:{' '}
              <strong className="text-indigo-700">{totalEffectiveExpPct}%</strong> · {t.totalDropPct}:{' '}
              <strong className="text-emerald-700">{totalEffectiveDropPct}%</strong> · {t.partyAvg}:{' '}
              <strong className="text-slate-900">{avgPartyBase} / {avgPartyJob}</strong> · {t.hoursLabel}:{' '}
              <strong className="text-slate-900">{playHours}h</strong> · {t.escortWipesShort}:{' '}
              <strong className="text-rose-600">{escortWipes}</strong>
            </p>
          </div>

          {!isRealSignedIn ? (
            <form onSubmit={handleEmailAuth} className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder={t.emailPlaceholder}
                aria-label="Account or Email"
                className="px-3 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-400"
              />
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder={t.passwordPlaceholder}
                aria-label="Password"
                className="px-3 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-400"
              />
              <button
                type="submit"
                disabled={authLoading}
                className="px-3 py-1.5 text-xs rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-semibold transition disabled:opacity-50"
              >
                {authLoading ? '...' : authMode === 'login' ? t.signIn : t.signUp}
              </button>
              <button
                type="button"
                onClick={() => setAuthMode((m) => (m === 'login' ? 'register' : 'login'))}
                className="px-2.5 py-1.5 text-xs rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition"
              >
                {authMode === 'login' ? t.needAccount : t.haveAccount}
              </button>
              {authError && <p className="w-full text-xs text-rose-600">{authError}</p>}
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {t.activeSession}: {authUser.email} ({isAdminUser ? t.adminRole : t.memberRole})
                </span>
              </div>
              {isAdminUser && (
                <form onSubmit={handleAddAdminAccount} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={adminAccountInput}
                    onChange={(e) => setAdminAccountInput(e.target.value)}
                    placeholder={t.adminInputPlaceholder}
                    aria-label="Admin Account"
                    className="px-2.5 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1.5 text-xs rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-200 font-semibold"
                  >
                    {t.setAdminBtn}
                  </button>
                </form>
              )}
            </div>
          )}
        </section>

        {/* Admin Quick Management Menu (Only Visible When Signed In as Admin) */}
        {isAdminUser && showAdminPanel && (
          <section className="rounded-3xl bg-amber-50/70 border border-amber-200 p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-amber-950 flex items-center gap-2">
                  <Settings className="w-4 h-4 text-amber-700" />
                  <span>{t.adminPanelHeading}</span>
                </h2>
                <p className="text-xs text-amber-800">{t.adminPanelSub}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdminPanel(false)}
                className="p-1.5 rounded-lg text-amber-900 hover:bg-amber-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="text-xs text-slate-700 space-y-1">
                <span>{t.hubTitleLabel}</span>
                <input
                  type="text"
                  value={hubTitle}
                  onChange={(e) => {
                    setHubTitle(e.target.value);
                    setHubTitleDraft(e.target.value);
                  }}
                  className="w-full px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-xs text-slate-900"
                />
              </label>
              <label className="text-xs text-slate-700 space-y-1">
                <span>{t.discordUrlLabel}</span>
                <input
                  type="text"
                  value={discordUrl}
                  onChange={(e) => setDiscordUrl(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-xs text-slate-900"
                />
              </label>
              <label className="text-xs text-slate-700 space-y-1">
                <span>{t.fourthLabelInput}</span>
                <input
                  type="text"
                  value={fourthBtnLabel}
                  onChange={(e) => setFourthBtnLabel(e.target.value)}
                  placeholder={t.fourthBtnDefault}
                  className="w-full px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-xs text-slate-900"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="text-xs text-slate-700 space-y-1">
                <span>{t.fourthDescInput}</span>
                <input
                  type="text"
                  value={fourthBtnDesc}
                  onChange={(e) => setFourthBtnDesc(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-xs text-slate-900"
                />
              </label>
              <label className="text-xs text-slate-700 space-y-1">
                <span>{t.fourthUrlInput}</span>
                <input
                  type="text"
                  value={fourthBtnUrl}
                  onChange={(e) => setFourthBtnUrl(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-xs text-slate-900"
                />
              </label>
            </div>

            {/* Quick Add Guide Video Directly from Admin Panel */}
            <form onSubmit={handleAddGuideVideo} className="rounded-2xl bg-white border border-amber-200 p-3.5 space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Video className="w-4 h-4 text-indigo-500" />
                <span>{t.addGuideVideoTitle}</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                <input
                  type="text"
                  value={newGuideForm.title}
                  onChange={(e) => setNewGuideForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder={t.guideTitlePh}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                />
                <input
                  type="text"
                  value={newGuideForm.category}
                  onChange={(e) => setNewGuideForm((f) => ({ ...f, category: e.target.value }))}
                  placeholder={t.guideCategoryPh}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                />
                <input
                  type="text"
                  value={newGuideForm.url}
                  onChange={(e) => setNewGuideForm((f) => ({ ...f, url: e.target.value }))}
                  placeholder={t.guideUrlPh}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                />
                <input
                  type="text"
                  value={newGuideForm.summary}
                  onChange={(e) => setNewGuideForm((f) => ({ ...f, summary: e.target.value }))}
                  placeholder={t.guideSummaryPh}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-xs flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.addGuideBtn}</span>
                </button>
              </div>
            </form>
          </section>
        )}

        {/* HOME PORTAL VIEW */}
        {portalSection === 'home' && (
          <section className="space-y-6">
            <div className="rounded-3xl bg-gradient-to-r from-rose-50 via-purple-50 to-sky-50 border border-rose-100 p-6 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {editingHubTitle ? (
                  <div className="flex items-center gap-2 flex-wrap flex-1">
                    <input
                      type="text"
                      value={hubTitleDraft}
                      onChange={(e) => setHubTitleDraft(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-base font-bold text-slate-900 flex-1 min-w-[220px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setHubTitle((hubTitleDraft || '').trim() || t.homeTitle);
                        setEditingHubTitle(false);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-indigo-500 text-white text-xs font-semibold"
                    >
                      {t.saveHubTitleBtn}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">{hubTitle}</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setHubTitleDraft(hubTitle);
                        setEditingHubTitle(true);
                      }}
                      className="px-2.5 py-1 rounded-xl bg-white/80 hover:bg-white border border-slate-200 text-xs text-slate-600 flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>{t.editHubTitleBtn}</span>
                    </button>
                  </div>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-600">{t.homeSubtitle}</p>
            </div>

            {/* 4 Redirect / Action Cards with Reference Artwork replacing bold headings */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* 1. Rutinas */}
              <div className="rounded-2xl bg-white border border-indigo-200 p-4 flex flex-col justify-between gap-4 shadow-sm">
                <div className="space-y-2.5">
                  <img
                    src="/card-routine.jpg"
                    alt={t.routinesBtn}
                    className="w-full h-36 object-cover rounded-xl border border-indigo-100"
                  />
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold inline-block">
                    01 · {t.routinesBtn}
                  </span>
                  <p className="text-xs text-slate-600">{t.wizardSub}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPortalSection('routines');
                    setActiveTab('routine');
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <span>{t.routinesBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* 2. Discord */}
              <div className="rounded-2xl bg-white border border-purple-200 p-4 flex flex-col justify-between gap-4 shadow-sm">
                <div className="space-y-2.5">
                  <img
                    src="/card-discord.jpg"
                    alt={t.discordBtn}
                    className="w-full h-36 object-cover rounded-xl border border-purple-100"
                  />
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-semibold inline-block">
                    02 · {t.discordBtn}
                  </span>
                  <p className="text-xs text-slate-600">{t.discordCardDesc}</p>
                </div>
                <a
                  href={discordUrl || 'https://discord.com'}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>{t.openDiscordLink}</span>
                </a>
              </div>

              {/* 3. Guías */}
              <div className="rounded-2xl bg-white border border-sky-200 p-4 flex flex-col justify-between gap-4 shadow-sm">
                <div className="space-y-2.5">
                  <img
                    src="/card-guides.jpg"
                    alt={t.guidesBtn}
                    className="w-full h-36 object-cover rounded-xl border border-sky-100"
                  />
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 font-semibold inline-block">
                    03 · {t.guidesBtn}
                  </span>
                  <p className="text-xs text-slate-600">{t.guidesSub}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPortalSection('guides')}
                  className="w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Video className="w-4 h-4" />
                  <span>{t.guidesBtn}</span>
                </button>
              </div>

              {/* 4. Cuarto Botón (A Definir) */}
              <div className="rounded-2xl bg-white border border-amber-200 p-4 flex flex-col justify-between gap-4 shadow-sm">
                <div className="space-y-2.5">
                  <img
                    src="/card-fourth.jpg"
                    alt={fourthBtnLabel || t.fourthBtnDefault}
                    className="w-full h-36 object-cover rounded-xl border border-amber-100"
                  />
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold inline-block">
                    04 · {fourthBtnLabel || t.fourthBtnDefault}
                  </span>
                  <p className="text-xs text-slate-600">{fourthBtnDesc || t.fourthCardDesc}</p>
                </div>
                {fourthBtnUrl ? (
                  <a
                    href={fourthBtnUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <span>{fourthBtnLabel || t.fourthBtnDefault}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPortalSection('routines')}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <span>{fourthBtnLabel || t.fourthBtnDefault}</span>
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* GUIDES SECTION VIEW */}
        {portalSection === 'guides' && (
          <section className="space-y-4">
            <div className="rounded-2xl bg-white border border-sky-100 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Video className="w-5 h-5 text-sky-500" />
                  <span>{t.guidesHeading}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">{t.guidesSub}</p>
              </div>
              <button
                type="button"
                onClick={() => setPortalSection('routines')}
                className="px-3.5 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold self-start sm:self-auto"
              >
                {t.routinesBtn}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {guidesList.map((g) => (
                <div key={g.id} className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col justify-between gap-3 shadow-sm">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 font-semibold">
                        {g.category}
                      </span>
                      {isAdminUser && (
                        <button
                          type="button"
                          onClick={() => handleDeleteGuide(g.id)}
                          className="text-xs text-rose-600 hover:text-rose-800 flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{t.deleteGuideBtn}</span>
                        </button>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{g.title}</h3>
                    {g.summary && <p className="text-xs text-slate-600">{g.summary}</p>}
                  </div>
                  {g.url && (
                    <a
                      href={g.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 underline break-all"
                    >
                      {t.watchGuideLink}: {g.url}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ROUTINES WORKSPACE */}
        {portalSection === 'routines' && (
          <>
            {/* Live Telemetry: Ensemble Timer (only when Ensemble role/class present) + Escort Wipe Counter */}
            <section className={`grid grid-cols-1 ${showEnsembleTimer ? 'md:grid-cols-2' : 'md:grid-cols-1'} gap-4`}>
              {showEnsembleTimer && (
                <div
                  className={`rounded-2xl border p-4 transition shadow-sm ${
                    ensembleAlertActive ? 'bg-amber-50 border-amber-300' : 'bg-white border-indigo-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-500" />
                      <h2 className="text-sm font-bold text-slate-900">{t.ensembleTitle}</h2>
                    </div>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-medium">
                      {t.cyclesLabel}: {ensembleCyclesCompleted}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-3xl font-mono font-bold tracking-wider text-slate-900">
                        {formatClock(ensembleSecondsLeft)}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {ensembleAlertActive ? t.ensembleExpired : t.ensembleHint}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {ensembleAlertActive && (
                        <button
                          type="button"
                          onClick={handleRenewEnsembleCycle}
                          className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>{t.renew3m}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleToggleEnsemble}
                        className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-semibold text-xs flex items-center gap-1.5 transition"
                      >
                        {ensembleRunning ? <Pause className="w-3.5 h-3.5 text-amber-600" /> : <Play className="w-3.5 h-3.5 text-emerald-600" />}
                        <span>{ensembleRunning ? t.pause : ensembleSecondsLeft === 0 ? t.restart3m : t.start3m}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleResetEnsemble}
                        className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs flex items-center gap-1 transition"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{t.reset}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-white border border-rose-100 p-4 flex flex-col justify-between shadow-sm">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Skull className="w-4 h-4 text-rose-500" />
                    <h2 className="text-sm font-bold text-slate-900">{t.wipeCounterTitle}</h2>
                  </div>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-medium">
                    {t.wipeBadge}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-3xl font-mono font-bold text-rose-600">{escortWipes}</div>
                    <p className="text-xs text-slate-500 mt-0.5">{t.wipeHint}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRecordEscortWipe(-1)}
                      disabled={escortWipes <= 0}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 border border-slate-200 text-xs font-semibold transition"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRecordEscortWipe(1)}
                      className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                      <span>{t.addWipe}</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Saved Routines Selector Bar (Allows selecting & resuming any saved routine) */}
            <section className="rounded-2xl bg-white border border-indigo-100 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 shadow-sm">
              <div className="space-y-0.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700">{t.savedRoutinesLabel}</h3>
                <p className="text-xs text-slate-500">
                  {savedRoutines.length > 0
                    ? `${savedRoutines.length} ${t.savedRoutinesLabel.toLowerCase()}`
                    : t.noSavedRoutinesMsg}
                </p>
              </div>

              {savedRoutines.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedSavedRoutineId}
                    onChange={(e) => setSelectedSavedRoutineId(e.target.value)}
                    aria-label={t.savedRoutinesLabel}
                    className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 font-medium min-w-[220px]"
                  >
                    <option value="">{t.selectSavedRoutinePh}</option>
                    {savedRoutines.map((sr) => (
                      <option key={sr.id} value={sr.id}>
                        {sr.name} · {sr.serverName} ({sr.summaryChars})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleLoadSavedRoutine(selectedSavedRoutineId)}
                    className="px-3 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold"
                  >
                    {t.loadRoutineBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSavedRoutine(selectedSavedRoutineId)}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold"
                  >
                    {t.deleteSavedRoutineBtn}
                  </button>
                </div>
              )}
            </section>

            {/* SUB-TAB 1: ROUTINE & WIZARD TRIGGER */}
            {activeTab === 'routine' && (
              <section className="space-y-6">
                <div className="rounded-2xl bg-gradient-to-r from-rose-50 via-amber-50/70 to-sky-50 border border-rose-100 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-bold text-slate-900">{routineName || t.activeRoutineHeading}</h2>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-white text-indigo-700 border border-indigo-200 font-semibold">
                        {pendingBlocks.length}/{routineBlocks.length}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{t.activeRoutineSub(pendingBlocks.length, routineBlocks.length)}</p>
                  </div>

                  <div className="flex items-center gap-2.5 flex-wrap">
                    <button
                      type="button"
                      onClick={handleSaveCurrentRoutine}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-xs flex items-center gap-1.5 transition shadow-sm"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{t.saveRoutineBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWizardStep(1);
                        setWizardOpen(true);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs flex items-center gap-1.5 transition shadow-sm"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t.openWizardBtn}</span>
                    </button>
                  </div>
                </div>

                {routineSavedBanner && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-800 flex items-center gap-2 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{t.savedRoutineBanner}</span>
                  </div>
                )}

                {partyMode === 'mvp' && (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 shadow-sm">
                    <Crown className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-amber-900">{t.mvpSuggestionHeading}</h3>
                      <p className="text-xs text-amber-800">{getMvpSuggestion(roster.length, avgPartyBase, lang)}</p>
                    </div>
                  </div>
                )}

                {/* Character Stat / Skill / Build Guidance Cards */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-indigo-500" />
                    <span>{t.charGuidesHeading}</span>
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {roster.map((char) => {
                      const guide = getCharacterGuidance(char, lang);
                      const roleText = t.roles[char.roleKey] || char.roleKey || '';
                      const gearText = t.gears[char.gearKey] || char.gearKey || '';
                      return (
                        <div key={`guide-${char.id}`} className="rounded-2xl bg-white border border-purple-100 p-4 space-y-2 shadow-sm">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-slate-900">{char.name}</span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-medium">
                              Lv {char.baseLevel}/{char.jobLevel}
                            </span>
                          </div>
                          <p className="text-xs text-indigo-700 font-semibold">
                            {char.className} · {roleText} · <span className="text-emerald-700">{gearText}</span>
                          </p>
                          <p className="text-xs text-slate-600">
                            <strong className="text-slate-800">{t.statsLabel}:</strong> {guide.stats}
                          </p>
                          <p className="text-xs text-slate-600">
                            <strong className="text-slate-800">{t.skillsLabel}:</strong> {guide.skills}
                          </p>
                          <p className="text-xs text-slate-600">
                            <strong className="text-slate-800">{t.buildLabel}:</strong> {guide.build}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Active Blocks (Discarded upon Completion) */}
                <div className="space-y-3">
                  {pendingBlocks.map((block, idx) => (
                    <div
                      key={block.blockId}
                      className="rounded-2xl border bg-white border-slate-200/90 hover:border-indigo-200 p-4 transition flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-sm"
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => handleToggleBlockComplete(block.blockId)}
                          aria-label={block.title}
                          className="mt-0.5 text-slate-400 hover:text-emerald-600 transition"
                        >
                          <Circle className="w-5 h-5" />
                        </button>

                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-medium">
                              #{idx + 1} · +{block.startMinute}m → +{block.endMinute}m ({block.durationMinutes}m)
                            </span>
                            <h3 className="text-sm sm:text-base font-bold text-slate-900">{block.title}</h3>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                              {block.category}
                            </span>
                            {block.requiresEnsemble && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                {t.ensembleTag}
                              </span>
                            )}
                            {block.isEscort && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                                {t.escortTag}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600">
                            <strong className="text-slate-800">{t.locationLabel}:</strong> {block.location} ·{' '}
                            <strong className="text-slate-800">{t.bracketLabel}:</strong> {block.levelRange} ·{' '}
                            <strong className="text-slate-800">{t.expLabel}:</strong> {block.expRating}
                          </p>
                          <p className="text-xs text-emerald-800 bg-emerald-50/70 border border-emerald-100 rounded-lg px-2.5 py-1 inline-block">
                            <strong>{t.naviLabel}:</strong> {block.naviLocation || block.location}
                          </p>
                          {block.notes && <p className="text-xs text-slate-600">{block.notes}</p>}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleBlockComplete(block.blockId)}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition self-end md:self-center shrink-0"
                      >
                        {t.markCompleted}
                      </button>
                    </div>
                  ))}
                </div>

                {completedBlocks.length > 0 && (
                  <div className="rounded-2xl bg-emerald-50/50 border border-emerald-200 p-4 space-y-2.5">
                    <h3 className="text-sm font-bold text-emerald-800">
                      {t.completedSectionHeading} ({completedBlocks.length})
                    </h3>
                    <div className="space-y-2">
                      {completedBlocks.map((block) => (
                        <div
                          key={block.blockId}
                          className="rounded-xl bg-white border border-emerald-200 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2 text-slate-400 line-through">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>
                              {block.title} ({block.durationMinutes}m)
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleBlockComplete(block.blockId)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs shrink-0"
                          >
                            {t.restoreBlock}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* End-of-Run / Stop Point: Update Base (<=250) & Job (<=70) -> Save & Generate Next Routine */}
                <form
                  onSubmit={handleSaveAdvanceAndRegenerate}
                  className="rounded-2xl bg-white border border-amber-200 p-5 space-y-4 shadow-sm"
                >
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{t.finishAndAdvanceTitle}</h2>
                    <p className="text-xs text-slate-500">{t.finishAndAdvanceSub}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {roster.map((char) => (
                      <div key={`adv-${char.id}`} className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">{char.name}</span>
                          <span className="text-[11px] text-indigo-700 font-medium">{char.className}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="text-[11px] text-slate-600 space-y-0.5">
                            <span>{t.charBaseLabel}</span>
                            <input
                              type="number"
                              min={1}
                              max={MAX_BASE_LEVEL}
                              value={char.baseLevel}
                              onChange={(e) =>
                                handleUpdateCharacter(char.id, {
                                  baseLevel: Math.max(1, Math.min(MAX_BASE_LEVEL, Number(e.target.value) || 105)),
                                })
                              }
                              className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 font-mono"
                            />
                          </label>
                          <label className="text-[11px] text-slate-600 space-y-0.5">
                            <span>{t.charJobLabel}</span>
                            <input
                              type="number"
                              min={1}
                              max={MAX_JOB_LEVEL}
                              value={char.jobLevel}
                              onChange={(e) =>
                                handleUpdateCharacter(char.id, {
                                  jobLevel: Math.max(1, Math.min(MAX_JOB_LEVEL, Number(e.target.value) || 22)),
                                })
                              }
                              className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 font-mono"
                            />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-2 transition shadow-sm"
                    >
                      <Save className="w-4 h-4" />
                      <span>{t.saveAdvanceAndNewRoutine}</span>
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* SUB-TAB 2: DAILY QUESTS */}
            {activeTab === 'quests' && (
              <section className="space-y-4">
                <div className="rounded-2xl bg-white border border-sky-100 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{t.questsHeading}</h2>
                    <p className="text-xs text-slate-500">{t.questsSub(completedQuestsCount, dailyQuests.length)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetDailyQuests}
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-medium flex items-center gap-1.5 transition self-start sm:self-auto"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{t.resetQuests}</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {dailyQuests.map((quest) => {
                    const target = Math.max(1, Number(quest.targetCount) || 1);
                    const current = Math.max(0, Number(quest.currentCount) || 0);
                    return (
                      <div
                        key={quest.id}
                        className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm ${
                          quest.completed ? 'bg-emerald-50/60 border-emerald-200' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className={`text-sm font-bold ${quest.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                              {quest.name}
                            </h3>
                            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                              {current}/{target}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                              Lv {quest.levelBracket}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">
                            <strong className="text-slate-700">{t.zoneLabel}:</strong> {quest.zone} ·{' '}
                            <strong className="text-slate-700">{t.sourceLabel}:</strong> {quest.npcOrBoard} ·{' '}
                            <strong className="text-slate-700">{t.focusLabel}:</strong> {quest.rewardFocus}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => handleStepDailyQuest(quest.id, -1)}
                            disabled={current <= 0}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-xs font-mono text-slate-800 border border-slate-200"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStepDailyQuest(quest.id, 1)}
                            disabled={current >= target}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 disabled:opacity-40 text-xs font-mono text-amber-900 border border-amber-200"
                          >
                            +1
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleDailyQuestDone(quest.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                              quest.completed
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                            }`}
                          >
                            {quest.completed ? t.doneBtn : t.completeBtn}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleAddDailyQuest} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900">{t.addQuestTitle}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <input
                      type="text"
                      value={newQuestName}
                      onChange={(e) => setNewQuestName(e.target.value)}
                      placeholder={t.questNamePh}
                      className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                    />
                    <input
                      type="text"
                      value={newQuestZone}
                      onChange={(e) => setNewQuestZone(e.target.value)}
                      placeholder={t.questZonePh}
                      className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                    />
                    <input
                      type="text"
                      value={newQuestBracket}
                      onChange={(e) => setNewQuestBracket(e.target.value)}
                      placeholder={t.questBracketPh}
                      className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 font-mono"
                    />
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={newQuestTarget}
                      onChange={(e) => setNewQuestTarget(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 font-mono"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t.addQuestBtn}</span>
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* SUB-TAB 3: BUFFS & PREP */}
            {activeTab === 'prep' && (
              <section className="space-y-4">
                <div className="rounded-2xl bg-white border border-purple-100 p-4 shadow-sm">
                  <h2 className="text-base font-bold text-slate-900">{t.prepHeading}</h2>
                  <p className="text-xs text-slate-500">{t.prepSub(readyPrepCount, prepItems.length)}</p>
                </div>

                <div className="space-y-2.5">
                  {prepItems.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-4 flex items-start justify-between gap-4 shadow-sm ${
                        item.ready ? 'bg-emerald-50/50 border-emerald-200' : 'bg-white border-slate-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleTogglePrepItem(item.id)}
                        className="flex items-start gap-3 text-left flex-1"
                      >
                        {item.ready ? (
                          <CheckSquare className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-sm font-semibold ${item.ready ? 'text-emerald-900' : 'text-slate-900'}`}>
                              {item.label}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                              {item.category}
                            </span>
                            <span className="text-xs text-slate-500">
                              {t.ownerLabel}: {item.owner}
                            </span>
                          </div>
                          {item.notes && <p className="text-xs text-slate-500">{item.notes}</p>}
                        </div>
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddPrepItem} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900">{t.addPrepTitle}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={newPrepLabel}
                      onChange={(e) => setNewPrepLabel(e.target.value)}
                      placeholder={t.prepLabelPh}
                      className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                    />
                    <input
                      type="text"
                      value={newPrepOwner}
                      onChange={(e) => setNewPrepOwner(e.target.value)}
                      placeholder={t.prepOwnerPh}
                      className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t.addPrepBtn}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={newPrepNotes}
                    onChange={(e) => setNewPrepNotes(e.target.value)}
                    placeholder={t.prepNotesPh}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                  />
                </form>
              </section>
            )}

            {/* SUB-TAB 4: ROSTER WITH LEVEL-DEPENDENT CLASS, TRANSCENDENCE, CAPS 250/70, TRANSLATED ROLE & GEAR */}
            {activeTab === 'roster' && (
              <section className="space-y-4">
                <div className="rounded-2xl bg-white border border-rose-100 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-sm">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{t.rosterHeading}</h2>
                    <p className="text-xs text-slate-500">{t.rosterSub}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleLoadSeededTrio}
                      className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-semibold"
                    >
                      {t.useTrio105}
                    </button>
                    <span className="text-xs px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 font-semibold">
                      {t.partyAvg}: {avgPartyBase} / {avgPartyJob}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {roster.map((char) => {
                    const allowedClasses = getClassesForBaseLevel(char.baseLevel, char.isTranscendent);
                    return (
                      <div key={char.id} className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col justify-between gap-4 shadow-sm">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-base font-bold text-slate-900">{char.name}</h3>
                              <p className="text-xs text-indigo-700 font-semibold">
                                {char.className} {char.isTranscendent ? '(Transc)' : ''}
                              </p>
                              <p className="text-xs text-slate-500">
                                {t.roles[char.roleKey] || char.roleKey} ·{' '}
                                <span className="text-emerald-700">{t.gears[char.gearKey] || char.gearKey}</span>
                              </p>
                            </div>
                            {roster.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveCharacter(char.id)}
                                aria-label={char.name}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <label className="text-xs text-slate-600 space-y-1">
                              <span>{t.baseLevel}</span>
                              <input
                                type="number"
                                min={1}
                                max={MAX_BASE_LEVEL}
                                value={char.baseLevel}
                                onChange={(e) =>
                                  handleUpdateCharacter(char.id, {
                                    baseLevel: Math.max(1, Math.min(MAX_BASE_LEVEL, Number(e.target.value) || 105)),
                                  })
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 font-mono text-xs"
                              />
                            </label>
                            <label className="text-xs text-slate-600 space-y-1">
                              <span>{t.jobLevel}</span>
                              <input
                                type="number"
                                min={1}
                                max={MAX_JOB_LEVEL}
                                value={char.jobLevel}
                                onChange={(e) =>
                                  handleUpdateCharacter(char.id, {
                                    jobLevel: Math.max(1, Math.min(MAX_JOB_LEVEL, Number(e.target.value) || 22)),
                                  })
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 font-mono text-xs"
                              />
                            </label>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <label className="text-xs text-slate-600 space-y-1">
                              <span>{t.charClassLabel}</span>
                              <select
                                value={char.className}
                                onChange={(e) => handleUpdateCharacter(char.id, { className: e.target.value })}
                                className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900"
                              >
                                {allowedClasses.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="text-xs text-slate-600 space-y-1">
                              <span>{t.transcendentLabel}</span>
                              <select
                                value={char.isTranscendent ? 'yes' : 'no'}
                                onChange={(e) => handleUpdateCharacter(char.id, { isTranscendent: e.target.value === 'yes' })}
                                className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900"
                              >
                                <option value="yes">{t.yesTransc}</option>
                                <option value="no">{t.noTransc}</option>
                              </select>
                            </label>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <label className="text-xs text-slate-600 space-y-1">
                              <span>{t.charJobWorkLabel}</span>
                              <select
                                value={char.roleKey}
                                onChange={(e) => handleUpdateCharacter(char.id, { roleKey: e.target.value })}
                                className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900"
                              >
                                {ROLE_KEYS.map((rk) => (
                                  <option key={rk} value={rk}>
                                    {t.roles[rk]}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="text-xs text-slate-600 space-y-1">
                              <span>{t.charGearLabel}</span>
                              <select
                                value={char.gearKey}
                                onChange={(e) => handleUpdateCharacter(char.id, { gearKey: e.target.value })}
                                className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900"
                              >
                                {GEAR_KEYS.map((gk) => (
                                  <option key={gk} value={gk}>
                                    {t.gears[gk]}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                          <span className="text-slate-500 truncate pr-2">
                            EXP {char.baseExpPct ?? 0}% / {char.jobExpPct ?? 0}%
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateCharacter(char.id, { boosterActive: !char.boosterActive })}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 border transition ${
                              char.boosterActive
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                          >
                            {char.boosterActive ? t.boosterOn : t.boosterOff}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleAddCharacter} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-indigo-500" />
                    <span>{t.addMemberTitle}</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-2">
                    <input
                      type="text"
                      value={newCharName}
                      onChange={(e) => setNewCharName(e.target.value)}
                      placeholder={t.charNamePh}
                      className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                    />
                    <input
                      type="number"
                      min={1}
                      max={MAX_BASE_LEVEL}
                      value={newCharBaseLv}
                      onChange={(e) => setNewCharBaseLv(Math.max(1, Math.min(MAX_BASE_LEVEL, Number(e.target.value) || 105)))}
                      className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 font-mono"
                    />
                    <input
                      type="number"
                      min={1}
                      max={MAX_JOB_LEVEL}
                      value={newCharJobLv}
                      onChange={(e) => setNewCharJobLv(Math.max(1, Math.min(MAX_JOB_LEVEL, Number(e.target.value) || 22)))}
                      className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 font-mono"
                    />
                    <select
                      value={newCharClass}
                      onChange={(e) => setNewCharClass(e.target.value)}
                      className="px-2 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                    >
                      {getClassesForBaseLevel(newCharBaseLv, newCharTransc).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newCharTransc ? 'yes' : 'no'}
                      onChange={(e) => setNewCharTransc(e.target.value === 'yes')}
                      className="px-2 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                    >
                      <option value="yes">{t.yesTransc}</option>
                      <option value="no">{t.noTransc}</option>
                    </select>
                    <select
                      value={newCharRoleKey}
                      onChange={(e) => setNewCharRoleKey(e.target.value)}
                      className="px-2 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                    >
                      {ROLE_KEYS.map((rk) => (
                        <option key={rk} value={rk}>
                          {t.roles[rk]}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newCharGearKey}
                      onChange={(e) => setNewCharGearKey(e.target.value)}
                      className="px-2 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                    >
                      {GEAR_KEYS.map((gk) => (
                        <option key={gk} value={gk}>
                          {t.gears[gk]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-xs flex items-center justify-center gap-1 transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t.addMemberBtn}</span>
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* SUB-TAB 5: CATALOG WITH MAP + NAVI DIRECTION & JSON IMPORT/EXPORT */}
            {activeTab === 'catalog' && (
              <section className="space-y-5">
                <div className="rounded-2xl bg-white border border-sky-100 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{t.catalogHeading}</h2>
                    <p className="text-xs text-slate-500">{t.catalogSub}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <Download className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{t.exportJson}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <Upload className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{t.importJsonFile}</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/json,.json"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  <div className="lg:col-span-2 space-y-3">
                    {spots.map((spot) => (
                      <div
                        key={spot.id}
                        className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-bold text-slate-900">{spot.title}</h3>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                              {spot.category}
                            </span>
                            <span className="text-xs font-mono text-slate-500">
                              Lv {spot.minBaseLv}–{spot.maxBaseLv} · ~{spot.suggestedMinutes}m
                            </span>
                          </div>
                          <p className="text-xs text-slate-600">
                            <strong className="text-slate-800">{t.locationLabel}:</strong> {spot.location} ·{' '}
                            <strong className="text-slate-800">{t.naviLabel}:</strong> {spot.naviLocation || spot.location}
                          </p>
                          {spot.notes && <p className="text-xs text-slate-500">{spot.notes}</p>}
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEditSpot(spot)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs flex items-center gap-1 transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>{t.editBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSpot(spot.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs flex items-center gap-1 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t.deleteBtn}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-4">
                    <form onSubmit={handleSaveSpotForm} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-900">
                          {editingSpotId ? t.editSpotTitle : t.addSpotTitle}
                        </h3>
                        {editingSpotId && (
                          <button
                            type="button"
                            onClick={resetSpotForm}
                            className="text-xs text-slate-500 hover:text-slate-800"
                          >
                            {t.cancelEdit}
                          </button>
                        )}
                      </div>

                      <input
                        type="text"
                        required
                        value={spotForm.title}
                        onChange={(e) => setSpotForm((f) => ({ ...f, title: e.target.value }))}
                        placeholder={t.spotTitlePh}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                      />

                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={spotForm.category}
                          onChange={(e) => setSpotForm((f) => ({ ...f, category: e.target.value }))}
                          className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                        >
                          <option value="Grind Spot">Grind Spot</option>
                          <option value="Daily Quest">Daily Quest</option>
                          <option value="Escort Mission">Escort Mission</option>
                          <option value="Booster Prep">Booster Prep</option>
                        </select>
                        <input
                          type="text"
                          value={spotForm.location}
                          onChange={(e) => setSpotForm((f) => ({ ...f, location: e.target.value }))}
                          placeholder={t.spotMapPh}
                          className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                        />
                      </div>

                      <input
                        type="text"
                        value={spotForm.naviLocation}
                        onChange={(e) => setSpotForm((f) => ({ ...f, naviLocation: e.target.value }))}
                        placeholder={t.spotNaviPh}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                      />

                      <div className="grid grid-cols-3 gap-2">
                        <label className="text-[11px] text-slate-600 space-y-1">
                          <span>{t.minBaseShort}</span>
                          <input
                            type="number"
                            min={1}
                            max={MAX_BASE_LEVEL}
                            value={spotForm.minBaseLv}
                            onChange={(e) => setSpotForm((f) => ({ ...f, minBaseLv: e.target.value }))}
                            className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 font-mono"
                          />
                        </label>
                        <label className="text-[11px] text-slate-600 space-y-1">
                          <span>{t.maxBaseShort}</span>
                          <input
                            type="number"
                            min={1}
                            max={MAX_BASE_LEVEL}
                            value={spotForm.maxBaseLv}
                            onChange={(e) => setSpotForm((f) => ({ ...f, maxBaseLv: e.target.value }))}
                            className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 font-mono"
                          />
                        </label>
                        <label className="text-[11px] text-slate-600 space-y-1">
                          <span>{t.minsShort}</span>
                          <input
                            type="number"
                            value={spotForm.suggestedMinutes}
                            onChange={(e) => setSpotForm((f) => ({ ...f, suggestedMinutes: e.target.value }))}
                            className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 font-mono"
                          />
                        </label>
                      </div>

                      <div className="flex items-center gap-4 text-xs text-slate-700">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={spotForm.requiresEnsemble}
                            onChange={(e) => setSpotForm((f) => ({ ...f, requiresEnsemble: e.target.checked }))}
                            className="rounded border-slate-300"
                          />
                          <span>{t.ensembleCheck}</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={spotForm.isEscort}
                            onChange={(e) => setSpotForm((f) => ({ ...f, isEscort: e.target.checked }))}
                            className="rounded border-slate-300"
                          />
                          <span>{t.escortCheck}</span>
                        </label>
                      </div>

                      <textarea
                        rows={2}
                        value={spotForm.notes}
                        onChange={(e) => setSpotForm((f) => ({ ...f, notes: e.target.value }))}
                        placeholder={t.spotNotesPh}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                      />

                      <button
                        type="submit"
                        className="w-full py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-xs transition"
                      >
                        {editingSpotId ? t.saveChangesBtn : t.addCatalogBtn}
                      </button>
                    </form>

                    <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5 shadow-sm">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">{t.jsonBufferTitle}</h3>
                      <textarea
                        rows={5}
                        value={jsonBuffer}
                        onChange={(e) => setJsonBuffer(e.target.value)}
                        placeholder={t.jsonBufferPh}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-800"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => applyImportedJsonText(jsonBuffer)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold transition"
                        >
                          {t.applyJsonBtn}
                        </button>
                        {jsonFeedback && <span className="text-[11px] text-indigo-700 font-medium">{jsonFeedback}</span>}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* SUB-TAB 6: END-OF-DAY CHECK-IN */}
            {activeTab === 'checkin' && (
              <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form
                  onSubmit={handleSubmitEndOfDayCheckIn}
                  className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 self-start shadow-sm"
                >
                  <h2 className="text-base font-bold text-slate-900">{t.checkinTitle}</h2>
                  <p className="text-xs text-slate-500">{t.checkinSub}</p>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">{t.blocksDoneRow}</span>
                      <span className="font-mono text-emerald-700 font-semibold">
                        {completedBlocksCount} / {routineBlocks.length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{t.questsDoneRow}</span>
                      <span className="font-mono text-sky-700 font-semibold">
                        {completedQuestsCount} / {dailyQuests.length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{t.ensembleCyclesRow}</span>
                      <span className="font-mono text-indigo-700 font-semibold">{ensembleCyclesCompleted}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{t.wipesRow}</span>
                      <span className="font-mono text-rose-600 font-semibold">{escortWipes}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{t.avgLevelRow}</span>
                      <span className="font-mono text-slate-900 font-semibold">
                        {avgPartyBase} / {avgPartyJob}
                      </span>
                    </div>
                  </div>

                  <textarea
                    rows={3}
                    value={checkinNote}
                    onChange={(e) => setCheckinNote(e.target.value)}
                    placeholder={t.checkinNotePh}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                  />

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-xs transition"
                  >
                    {t.recordCheckinBtn}
                  </button>

                  {checkinSubmitted && (
                    <p className="text-xs text-emerald-700 flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{t.checkinSavedMsg}</span>
                    </p>
                  )}
                </form>

                <div className="lg:col-span-2 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <History className="w-4 h-4 text-indigo-500" />
                      <span>{t.historyTitle}</span>
                    </h2>
                    <span className="text-xs text-slate-500">{t.entriesCount(checkIns.length)}</span>
                  </div>

                  {checkIns.map((log) => (
                    <div key={log.id} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5 shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{log.dateLabel}</h3>
                        <div className="flex items-center gap-2 text-xs font-mono">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {log.completedBlocks}/{log.totalBlocks}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {log.ensembleCycles}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                            {log.escortWipes}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600">{log.summaryNote}</p>
                      {Array.isArray(log.characterSnapshots) && log.characterSnapshots.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {log.characterSnapshots.map((snap) => (
                            <span
                              key={`${log.id}-${snap.id || snap.name}`}
                              className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700"
                            >
                              {snap.name}: Lv {snap.baseLevel}/{snap.jobLevel}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* SUB-TAB 7: SOURCES */}
            {activeTab === 'sources' && (
              <section className="space-y-4">
                <div className="rounded-2xl bg-white border border-sky-100 p-4 shadow-sm">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Compass className="w-4 h-4 text-indigo-500" />
                    <span>{t.sourcesHeading}</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">{t.sourcesSub}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {REFERENCE_SOURCES.map((ref) => (
                    <div key={ref.id} className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col justify-between gap-3 shadow-sm">
                      <div className="space-y-1.5">
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 inline-block font-semibold">
                          {ref.sourceType}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">{ref.title}</h3>
                        <p className="text-xs text-slate-600">{ref.summary}</p>
                      </div>
                      {ref.url ? (
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-indigo-600 hover:text-indigo-800 underline break-all"
                        >
                          {ref.url}
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">{t.editableInApp}</span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* Step-by-Step Routine Creation Modal (Step 1 -> Next -> Step 2 -> Next -> Step 3 -> Generate Routine) */}
      {wizardOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-4xl rounded-3xl bg-white border border-indigo-100 p-5 sm:p-6 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">{t.wizardModalTitle}</h2>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                  {t.stepBadge(wizardStep)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setWizardOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {wizardStep === 1 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-indigo-800">{t.step1Title}</h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="text-xs text-slate-700 space-y-1">
                    <span>{t.chooseServer}</span>
                    <select
                      value={serverName}
                      onChange={(e) => setServerName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 font-semibold"
                    >
                      <option value="Freya">Freya</option>
                      <option value="Nidhogg">Nidhogg</option>
                    </select>
                  </label>

                  <label className="text-xs text-slate-700 space-y-1">
                    <span>{t.partyModeLabel}</span>
                    <select
                      value={partyMode}
                      onChange={(e) => setPartyMode(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                    >
                      <option value="solo">{t.modeSolo}</option>
                      <option value="duo">{t.modeDuo}</option>
                      <option value="trio">{t.modeTrio}</option>
                      <option value="mvp">{t.modeMvp}</option>
                    </select>
                  </label>

                  <label className="text-xs text-slate-700 space-y-1">
                    <span>{t.focusModeLabel}</span>
                    <select
                      value={focusMode}
                      onChange={(e) => setFocusMode(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                    >
                      <option value="balanced">{t.focusBalanced}</option>
                      <option value="quests">{t.focusQuests}</option>
                      <option value="grind">{t.focusGrind}</option>
                      <option value="escort">{t.focusEscort}</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-2xl bg-sky-50/60 border border-sky-100 p-3.5">
                  <label className="text-xs text-slate-700 space-y-1">
                    <span>{t.serverBaseExpPct}</span>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      step={10}
                      value={serverBaseExpPct}
                      onChange={(e) => setServerBaseExpPct(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 font-mono"
                    />
                  </label>
                  <label className="text-xs text-slate-700 space-y-1">
                    <span>{t.serverEventExpPct}</span>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      step={10}
                      value={serverEventExpPct}
                      onChange={(e) => setServerEventExpPct(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 font-mono"
                    />
                  </label>
                  <label className="text-xs text-slate-700 space-y-1">
                    <span>{t.serverBaseDropPct}</span>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      step={10}
                      value={serverBaseDropPct}
                      onChange={(e) => setServerBaseDropPct(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 font-mono"
                    />
                  </label>
                  <label className="text-xs text-slate-700 space-y-1">
                    <span>{t.serverEventDropPct}</span>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      step={10}
                      value={serverEventDropPct}
                      onChange={(e) => setServerEventDropPct(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 font-mono"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* VIP Slot (EXP % + Drop %) */}
                  <div className="rounded-2xl bg-amber-50/60 border border-amber-200 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-amber-900">{t.vipActive}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setHasVip(true)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                            hasVip ? 'bg-amber-400 text-slate-950 border-amber-500' : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {t.vipYes}
                        </button>
                        <button
                          type="button"
                          onClick={() => setHasVip(false)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                            !hasVip ? 'bg-slate-700 text-white border-slate-700' : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {t.vipNo}
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-xs text-slate-700 space-y-1">
                        <span>{t.vipExpPct}</span>
                        <input
                          type="number"
                          min={0}
                          max={300}
                          step={5}
                          disabled={!hasVip}
                          value={vipExpPct}
                          onChange={(e) => setVipExpPct(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-40 text-xs text-slate-900 font-mono"
                        />
                      </label>
                      <label className="text-xs text-slate-700 space-y-1">
                        <span>{t.vipDropPct}</span>
                        <input
                          type="number"
                          min={0}
                          max={300}
                          step={5}
                          disabled={!hasVip}
                          value={vipDropPct}
                          onChange={(e) => setVipDropPct(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-40 text-xs text-slate-900 font-mono"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Extra Book Slot (EXP % + Drop %) */}
                  <div className="rounded-2xl bg-purple-50/60 border border-purple-200 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-purple-900">{t.bookActive}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setHasBook(true)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                            hasBook ? 'bg-purple-500 text-white border-purple-600' : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {t.bookYes}
                        </button>
                        <button
                          type="button"
                          onClick={() => setHasBook(false)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                            !hasBook ? 'bg-slate-700 text-white border-slate-700' : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {t.bookNo}
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-xs text-slate-700 space-y-1">
                        <span>{t.bookExpPct}</span>
                        <input
                          type="number"
                          min={0}
                          max={400}
                          step={5}
                          disabled={!hasBook}
                          value={bookExpPct}
                          onChange={(e) => setBookExpPct(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-40 text-xs text-slate-900 font-mono"
                        />
                      </label>
                      <label className="text-xs text-slate-700 space-y-1">
                        <span>{t.bookDropPct}</span>
                        <input
                          type="number"
                          min={0}
                          max={400}
                          step={5}
                          disabled={!hasBook}
                          value={bookDropPct}
                          onChange={(e) => setBookDropPct(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-40 text-xs text-slate-900 font-mono"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-indigo-900">
                    {t.totalExpMultiplier}: <span className="font-mono text-sm">{totalEffectiveExpPct}%</span>
                  </span>
                  <span className="font-semibold text-emerald-900">
                    {t.totalDropPct}: <span className="font-mono text-sm">{totalEffectiveDropPct}%</span>
                  </span>
                </div>
              </div>
            )}

            {wizardStep === 2 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-indigo-800">{t.step2Title}</h3>
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="flex items-center gap-2 text-xs text-slate-700">
                      <span>{t.charCountLabel}:</span>
                      <select
                        value={roster.length}
                        onChange={(e) => handleSetPartySize(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 font-mono text-xs"
                      >
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={handleLoadSeededTrio}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold"
                    >
                      {t.useTrio105}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                  {roster.map((char, idx) => {
                    const allowedClasses = getClassesForBaseLevel(char.baseLevel, char.isTranscendent);
                    return (
                      <div key={char.id} className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-900">#{idx + 1}</span>
                          <span className="font-mono text-indigo-700 font-semibold">
                            Lv {char.baseLevel}/{char.jobLevel}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <label className="text-[11px] text-slate-600 space-y-0.5">
                            <span>{t.charNameLabel}</span>
                            <input
                              type="text"
                              value={char.name}
                              onChange={(e) => handleUpdateCharacter(char.id, { name: e.target.value })}
                              className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-900"
                            />
                          </label>
                          <label className="text-[11px] text-slate-600 space-y-0.5">
                            <span>{t.transcendentLabel}</span>
                            <select
                              value={char.isTranscendent ? 'yes' : 'no'}
                              onChange={(e) => handleUpdateCharacter(char.id, { isTranscendent: e.target.value === 'yes' })}
                              className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-900"
                            >
                              <option value="yes">{t.yesTransc}</option>
                              <option value="no">{t.noTransc}</option>
                            </select>
                          </label>
                          <label className="text-[11px] text-slate-600 space-y-0.5">
                            <span>{t.charBaseLabel}</span>
                            <input
                              type="number"
                              min={1}
                              max={MAX_BASE_LEVEL}
                              value={char.baseLevel}
                              onChange={(e) =>
                                handleUpdateCharacter(char.id, {
                                  baseLevel: Math.max(1, Math.min(MAX_BASE_LEVEL, Number(e.target.value) || 105)),
                                })
                              }
                              className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 font-mono"
                            />
                          </label>
                          <label className="text-[11px] text-slate-600 space-y-0.5">
                            <span>{t.charJobLabel}</span>
                            <input
                              type="number"
                              min={1}
                              max={MAX_JOB_LEVEL}
                              value={char.jobLevel}
                              onChange={(e) =>
                                handleUpdateCharacter(char.id, {
                                  jobLevel: Math.max(1, Math.min(MAX_JOB_LEVEL, Number(e.target.value) || 22)),
                                })
                              }
                              className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 font-mono"
                            />
                          </label>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <label className="text-[11px] text-slate-600 space-y-0.5">
                            <span>{t.charClassLabel}</span>
                            <select
                              value={char.className}
                              onChange={(e) => handleUpdateCharacter(char.id, { className: e.target.value })}
                              className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-900"
                            >
                              {allowedClasses.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="text-[11px] text-slate-600 space-y-0.5">
                            <span>{t.charJobWorkLabel}</span>
                            <select
                              value={char.roleKey}
                              onChange={(e) => handleUpdateCharacter(char.id, { roleKey: e.target.value })}
                              className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-900"
                            >
                              {ROLE_KEYS.map((rk) => (
                                <option key={rk} value={rk}>
                                  {t.roles[rk]}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="text-[11px] text-slate-600 space-y-0.5">
                            <span>{t.charGearLabel}</span>
                            <select
                              value={char.gearKey}
                              onChange={(e) => handleUpdateCharacter(char.id, { gearKey: e.target.value })}
                              className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-900"
                            >
                              {GEAR_KEYS.map((gk) => (
                                <option key={gk} value={gk}>
                                  {t.gears[gk]}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {wizardStep === 3 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-indigo-800">{t.step3Title}</h3>
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                  <label className="block text-xs text-slate-700 font-medium space-y-1">
                    <span>{t.routineNameLabel}</span>
                    <input
                      type="text"
                      value={routineName}
                      onChange={(e) => setRoutineName(e.target.value)}
                      placeholder={t.routineNamePh}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 font-semibold"
                    />
                  </label>

                  <label className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-700 font-medium">
                    <span>{t.hoursToPlayLabel}</span>
                    <input
                      type="number"
                      min={0.5}
                      max={12}
                      step={0.5}
                      value={playHours}
                      onChange={(e) => setPlayHours(Math.max(0.5, Math.min(12, Number(e.target.value) || 2)))}
                      className="w-28 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 font-mono text-sm"
                    />
                  </label>
                  <p className="text-xs text-slate-500">{t.hoursHint(playHours, budgetMinutes)}</p>
                  <div className="text-xs text-slate-600 pt-1">
                    {serverName} · <strong>{totalEffectiveExpPct}% EXP</strong> · <strong>{totalEffectiveDropPct}% Drop</strong> ·{' '}
                    <strong>{roster.length}</strong> {t.tabRoster}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div>
                {wizardStep > 1 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep((s) => Math.max(1, s - 1))}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{t.prevStepBtn}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setWizardOpen(false)}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-medium"
                  >
                    {t.closeWizardBtn}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {wizardStep < 3 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep((s) => Math.min(3, s + 1))}
                    className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <span>{t.nextStepBtn}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleGenerateRoutine(roster)}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>{t.generateAndSaveRoutine}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Firebase Config Modal (Admin Only) */}
      {showConfigModal && isAdminUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-600" />
                <h2 className="text-base font-bold text-slate-900">{t.firebaseConfigAdmin}</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowConfigModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFirebaseConfig} className="space-y-2.5">
              {[
                { key: 'apiKey', label: 'API Key' },
                { key: 'authDomain', label: 'Auth Domain' },
                { key: 'projectId', label: 'Project ID' },
                { key: 'storageBucket', label: 'Storage Bucket' },
                { key: 'messagingSenderId', label: 'Messaging Sender ID' },
                { key: 'appId', label: 'App ID' },
              ].map((field) => (
                <label key={field.key} className="block text-xs text-slate-700 space-y-1">
                  <span>{field.label}</span>
                  <input
                    type="text"
                    value={configDraft[field.key] || ''}
                    onChange={(e) => setConfigDraft((d) => ({ ...d, [field.key]: e.target.value }))}
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 font-mono"
                  />
                </label>
              ))}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfigDraft(DEFAULT_FIREBASE_CONFIG)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs"
                >
                  {t.reset}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-xs"
                >
                  {t.saveChangesBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
