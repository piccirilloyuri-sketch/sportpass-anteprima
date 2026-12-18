window.SPORT_CONFIG = {
    activeSport: 'judo',
    sports: {
        judo: {
            name: 'Judo',
            usesWeight: true,
            usesBelt: true,
            receiptPrefix: 'J',
            modules: {
                judoQuest: true,
                gestionaleAsd: false
            }
        }
    },
    eventTypePresets: {
        gara: {
            key: 'gara',
            legacyType: 'GARA',
            label: 'Gara',
            startLabel: 'Inizio gare',
            sessionsLabel: 'Turni',
            description: 'Gara: gratuita fino a 100 iscritti, visibile nel tuo profilo e ricercabile dai Tecnici.',
            requiresWeight: true,
            supportsSessions: false,
            sessionsOptional: false,
            attendanceModeDefault: 'checkin',
            showsPaymentStatus: true,
            showsExamOutcome: false,
            showsQuorumAndDelegations: false,
            checklistDefaults: [
                'Controllo tessera e certificato medico',
                'Verifica quota iscrizione',
                'Operazioni di peso ufficiale',
                'Conferma accredito pre-tatami'
            ]
        },
        stage: {
            key: 'stage',
            legacyType: 'STAGE',
            label: 'Stage',
            startLabel: 'Inizio stage',
            sessionsLabel: 'Turni / Sessioni Stage',
            description: 'Stage Tecnico: atleti illimitati, turni dedicati e iscrizioni ricercabili dai Tecnici.',
            requiresWeight: false,
            supportsSessions: true,
            sessionsOptional: false,
            attendanceModeDefault: 'checkin',
            showsPaymentStatus: true,
            showsExamOutcome: false,
            showsQuorumAndDelegations: false,
            checklistDefaults: [
                'Verifica iscrizione e tessera',
                'Conferma turno / giornata',
                'Verifica quota partecipazione'
            ]
        },
        raduno: {
            key: 'raduno',
            legacyType: 'RADUNO',
            label: 'Raduno / Collegiale',
            startLabel: 'Inizio raduno',
            sessionsLabel: 'Turni / Sessioni Raduno',
            description: 'Raduno / Collegiale: allenamenti condivisi con gestione convocati, turni e presenze.',
            requiresWeight: false,
            supportsSessions: true,
            sessionsOptional: false,
            attendanceModeDefault: 'checkin',
            showsPaymentStatus: false,
            showsExamOutcome: false,
            showsQuorumAndDelegations: false,
            checklistDefaults: [
                'Conferma convocazione atleti',
                'Verifica certificato medico e tessera',
                'Assegnazione turni allenamento'
            ]
        },
        aggiornamento: {
            key: 'aggiornamento',
            legacyType: 'AGGIORNAMENTO',
            label: 'Aggiornamento Tecnico / Corso',
            startLabel: 'Inizio corso',
            sessionsLabel: 'Moduli / Turni Corso',
            description: 'Aggiornamento Tecnico / Corso: rilevazione entrata/uscita o presenza unica con riepilogo ore.',
            requiresWeight: false,
            supportsSessions: true,
            sessionsOptional: false,
            attendanceModeDefault: 'in_out',
            showsPaymentStatus: true,
            showsExamOutcome: false,
            showsQuorumAndDelegations: false,
            checklistDefaults: [
                'Check-in entrata partecipanti',
                'Check-out uscita per calcolo ore',
                'Verifica attestato / crediti'
            ]
        },
        esame: {
            key: 'esame',
            legacyType: 'ESAME',
            label: 'Esame di Cintura / Valutazione',
            startLabel: 'Inizio esame',
            sessionsLabel: 'Turni / Commissioni (opzionale)',
            description: 'Esame di Cintura / Valutazione: verifica quote, commissioni opzionali ed esito finale.',
            requiresWeight: false,
            supportsSessions: true,
            sessionsOptional: true,
            attendanceModeDefault: 'checkin',
            showsPaymentStatus: true,
            showsExamOutcome: true,
            showsQuorumAndDelegations: false,
            checklistDefaults: [
                'Verifica grado attuale e anzianità',
                'Controllo stato pagamento quota esame',
                'Registrazione esito valutazione'
            ]
        },
        assemblea: {
            key: 'assemblea',
            legacyType: 'ASSEMBLEA',
            label: 'Assemblea',
            startLabel: 'Inizio assemblea',
            sessionsLabel: 'Sessioni',
            description: 'Assemblea: presenze, deleghe e verifica quorum costitutivo.',
            requiresWeight: false,
            supportsSessions: false,
            sessionsOptional: false,
            attendanceModeDefault: 'single',
            showsPaymentStatus: false,
            showsExamOutcome: false,
            showsQuorumAndDelegations: true,
            checklistDefaults: [
                'Verifica aventi diritto al voto',
                'Registrazione deleghe scritte',
                'Controllo quorum costitutivo'
            ]
        },
        riunione: {
            key: 'riunione',
            legacyType: 'RIUNIONE',
            label: 'Riunione / Meeting',
            startLabel: 'Inizio riunione',
            sessionsLabel: 'Sessioni',
            description: 'Riunione / Meeting: rilevazione presenza unica e riepilogo partecipanti/deleghe.',
            requiresWeight: false,
            supportsSessions: false,
            sessionsOptional: false,
            attendanceModeDefault: 'single',
            showsPaymentStatus: false,
            showsExamOutcome: false,
            showsQuorumAndDelegations: true,
            checklistDefaults: [
                'Conferma partecipanti e deleghe',
                'Ordine del giorno condiviso',
                'Rilevazione presenza unica'
            ]
        }
    }
};

window.normalizeEventTypeKey = function (rawTipo) {
    const raw = (rawTipo && typeof rawTipo === 'object') ? rawTipo.tipo : rawTipo;
    const norm = String(raw || 'gara').trim().toLowerCase();
    const presets = (window.SPORT_CONFIG && window.SPORT_CONFIG.eventTypePresets) || {};
    if (presets[norm]) return norm;
    if (norm === 'collegiale') return 'raduno';
    if (norm === 'corso' || norm === 'aggiornamento_tecnico') return 'aggiornamento';
    if (norm === 'esame_cintura' || norm === 'valutazione') return 'esame';
    if (norm === 'meeting' || norm === 'altro') return 'riunione';
    return 'gara';
};

window.getEventTypePreset = function (rawTipo) {
    const presets = (window.SPORT_CONFIG && window.SPORT_CONFIG.eventTypePresets) || {};
    const key = window.normalizeEventTypeKey(rawTipo);
    return presets[key] || presets.gara;
};
