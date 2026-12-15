import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { supabase } from '../../../config/supabaseClient';
import styles from './VistaMisAulas.css';
import xolotlIdea from '../../../assets/xolotl/xolotl-idea.svg';
import iconCurso from '../../../assets/iconos-ui/ui-curso.svg';
import { celebrarLogrosNuevos } from '../../../services/gamificationService';

/*
 * FILTRO DE LENGUAJE
 * Agrega o modifica términos según las reglas de BLOCKIDS.
 * Este filtro de interfaz no sustituye la validación del servidor.
 */
// El alumno puede registrar asistencia durante las primeras dos horas.
const LIMITE_ASISTENCIA_MS = 2 * 60 * 60 * 1000;

const obtenerFechaLocal = () => {
    const partes = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Matamoros',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date());

    const obtener = (tipo) => partes.find((parte) => parte.type === tipo)?.value;
    return `${obtener('year')}-${obtener('month')}-${obtener('day')}`;
};

const PALABRAS_PROHIBIDAS = [
    'puta','puto','putas','putos','mierda','mierdas','pendejo','pendeja','pendejos','pendejas','cabron','cabrona','cabrones',
    'chingar','chingada','chingado','chingados','chingada madre','verga','vergas','culero','culera','culeros','idiota',
    'idiotas','imbecil','imbeciles','estupido','estupida','estupidos','estupidas','maldito','maldita','malditos',
    'malditas','feo','fea','feos','feas','desgraciado','desgraciada','desgraciados','desgraciadas', 'muera','muere',
    'muerte','horrible','horribles','matar','pegar','golpear','payaso','payasa','payasos','payasas','cortar',
    'morder','coger','cogerlo','violar','violencia', 'homofobico','homofobicos','homosexual','homosexuales',
    'perro','perros','perras','perra','joto', 'jotos','gey','gay','geys','gays',
    'cerdo','cerda','cerdos','cerdas','parcino'
];

const normalizarTexto = (texto) =>
    texto
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/0/g, 'o')
        .replace(/1/g, 'i')
        .replace(/3/g, 'e')
        .replace(/4/g, 'a')
        .replace(/5/g, 's')
        .replace(/7/g, 't')
        .replace(/[^a-zñ\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

const contieneLenguajeInapropiado = (texto) => {
    const textoNormalizado = normalizarTexto(texto);

    return PALABRAS_PROHIBIDAS.some((termino) => {
        const terminoNormalizado = normalizarTexto(termino);
        const escapado = terminoNormalizado.replace(
            /[.*+?^${}()|[\]\\]/g,
            '\\$&'
        );

        // Busca términos completos y expresiones de varias palabras.
        const expresion = new RegExp(
            `(^|\\s)${escapado}(?=\\s|$)`,
            'i'
        );

        return expresion.test(textoNormalizado);
    });
};

const PREGUNTAS_DESEMPENO = [
    '¿Explica los temas de manera clara?',
    '¿Resuelve las dudas de los alumnos?',
    '¿Trata a los alumnos con respeto?',
    '¿Realiza actividades que ayudan a aprender?',
    '¿Motiva a los alumnos a participar y aprender?'
];

const VistaMisAulas = ({
    userId,
    misAulas = [],
    aulaIds,
    onAulasUpdated,
    onNavigate
}) => {
    // Inscripción a aulas
    const [modalAbierto, setModalAbierto] = useState(false);
    const [codigo, setCodigo] = useState('');
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState(null);
    const [exito, setExito] = useState(null);

    // Evaluaciones
    const [aulaSeleccionada, setAulaSeleccionada] = useState(null);
    const [modalEvaluacion, setModalEvaluacion] = useState(false);
    const [calificacion, setCalificacion] = useState(0);
    const [respuestasDesempeno, setRespuestasDesempeno] = useState({});
    const [comentario, setComentario] = useState('');
    const [evaluacionPropia, setEvaluacionPropia] = useState(null);
    const [opiniones, setOpiniones] = useState([]);
    const [cargandoOpiniones, setCargandoOpiniones] = useState(false);
    const [guardandoEvaluacion, setGuardandoEvaluacion] = useState(false);
    const [errorEvaluacion, setErrorEvaluacion] = useState('');
    const [exitoEvaluacion, setExitoEvaluacion] = useState('');
    const [docenteEvaluacion, setDocenteEvaluacion] = useState(null);
    const [fotoDocenteUrl, setFotoDocenteUrl] = useState('');

    // ── Asistencia del alumno ──────────────────────────────────
    const [sesionesActivas, setSesionesActivas] = useState({});
    const [asistenciasPropias, setAsistenciasPropias] = useState({});
    const [cargandoAsistencia, setCargandoAsistencia] = useState(false);
    const [registrandoAsistencia, setRegistrandoAsistencia] = useState({});
    const [mensajeAsistencia, setMensajeAsistencia] = useState({});
    const [errorAsistencia, setErrorAsistencia] = useState('');
    const [relojAsistencia, setRelojAsistencia] = useState(Date.now());

    useEffect(() => {
        const intervalo = setInterval(() => setRelojAsistencia(Date.now()), 1000);
        return () => clearInterval(intervalo);
    }, []);

    const cargarAsistencia = async () => {
        if (!userId || misAulas.length === 0) {
            setSesionesActivas({});
            setAsistenciasPropias({});
            return;
        }

        setCargandoAsistencia(true);
        setErrorAsistencia('');

        try {
            const idsAulas = misAulas.map((aula) => aula.id);

            // Consultar la sesión de hoy aunque esté cerrada, para que el
            // alumno pueda ver la falta después de que el profesor la confirme.
            const { data: sesiones, error: sesionesError } = await supabase
                .from('sesiones_asistencia')
                .select('id, aula_id, fecha, hora_apertura, hora_cierre, activa')
                .in('aula_id', idsAulas)
                .eq('fecha', obtenerFechaLocal())
                .order('hora_apertura', { ascending: false });

            if (sesionesError) throw sesionesError;

            const sesionesPorAula = {};
            (sesiones || []).forEach((sesion) => {
                // La consulta viene ordenada de más reciente a más antigua.
                if (!sesionesPorAula[sesion.aula_id]) {
                    sesionesPorAula[sesion.aula_id] = sesion;
                }
            });
            setSesionesActivas(sesionesPorAula);

            const idsSesiones = (sesiones || []).map((sesion) => sesion.id);

            if (idsSesiones.length === 0) {
                setAsistenciasPropias({});
                return;
            }

            const { data: registros, error: registrosError } = await supabase
                .from('asistencias')
                .select('id, sesion_id, hora_registro, estado')
                .eq('alumno_id', userId)
                .in('sesion_id', idsSesiones);

            if (registrosError) throw registrosError;

            const registrosPorSesion = {};
            (registros || []).forEach((registro) => {
                registrosPorSesion[registro.sesion_id] = registro;
            });
            setAsistenciasPropias(registrosPorSesion);
        } catch (err) {
            console.error('Error consultando asistencia:', err);
            setErrorAsistencia(
                'No se pudo consultar la asistencia. Intenta actualizar o verifica los permisos de Supabase.'
            );
        } finally {
            setCargandoAsistencia(false);
        }
    };

    useEffect(() => {
        cargarAsistencia();
        // Se actualiza al entrar a Mis Aulas o cuando cambia la lista de aulas.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId, misAulas]);

    const registrarAsistencia = async (aula) => {
        const sesion = sesionesActivas[aula.id];
        if (!sesion || !sesion.activa || !userId || registrandoAsistencia[aula.id]) return;
        const limite = new Date(sesion.hora_apertura).getTime() + LIMITE_ASISTENCIA_MS;
        if (Date.now() >= limite) {
            setMensajeAsistencia((actual) => ({
                ...actual,
                [aula.id]: 'El tiempo para registrar asistencia terminó. El profesor confirmará las faltas.'
            }));
            return;
        }

        setRegistrandoAsistencia((actual) => ({
            ...actual,
            [aula.id]: true
        }));
        setMensajeAsistencia((actual) => ({ ...actual, [aula.id]: '' }));
        setErrorAsistencia('');

        try {
            const { data, error: insertError } = await supabase
                .from('asistencias')
                .insert({
                    sesion_id: sesion.id,
                    aula_id: aula.id,
                    alumno_id: userId,
                    estado: 'presente'
                })
                .select('id, sesion_id, hora_registro, estado')
                .single();

            if (insertError) {
                if (insertError.code === '23505') {
                    setMensajeAsistencia((actual) => ({
                        ...actual,
                        [aula.id]: 'Tu asistencia ya estaba registrada.'
                    }));
                    await cargarAsistencia();
                    return;
                }
                throw insertError;
            }

            setAsistenciasPropias((actual) => ({
                ...actual,
                [sesion.id]: data
            }));
            setMensajeAsistencia((actual) => ({
                ...actual,
                [aula.id]: '¡Asistencia registrada correctamente!'
            }));
        } catch (err) {
            console.error('Error registrando asistencia:', err);
            setMensajeAsistencia((actual) => ({
                ...actual,
                [aula.id]: 'No se pudo registrar. Actualiza la lista e inténtalo de nuevo.'
            }));
        } finally {
            setRegistrandoAsistencia((actual) => ({
                ...actual,
                [aula.id]: false
            }));
        }
    };

    const abrirModal = () => {
        setCodigo('');
        setError(null);
        setExito(null);
        setModalAbierto(true);
    };

    const cerrarModal = () => {
        if (cargando) return;
        setModalAbierto(false);
        setCodigo('');
        setError(null);
        setExito(null);
    };

    // ── Inscripción a un aula ──────────────────────────────────

    const handleUnirse = async (e) => {
        e.preventDefault();

        const codigoLimpio = codigo.replace(/\s+/g, '').toUpperCase();
        if (!codigoLimpio) return;

        setError(null);
        setExito(null);
        setCargando(true);

        try {
            const { data: perfil, error: perfilError } = await supabase
                .from('perfiles')
                .select('escuela_id')
                .eq('id', userId)
                .single();

            if (perfilError || !perfil) {
                throw new Error('No se pudo verificar tu perfil.');
            }

            const { data: aula, error: aulaError } = await supabase
                .from('aulas')
                .select('id, nombre, escuela_id')
                .eq('codigo_aula', codigoLimpio)
                .maybeSingle();

            if (aulaError) throw aulaError;

            if (!aula) {
                setError('Código inválido. Verifica que lo escribiste correctamente.');
                return;
            }

            if (aula.escuela_id !== perfil.escuela_id) {
                setError('Este código no pertenece a tu escuela.');
                return;
            }

            if (misAulas.some((a) => a.id === aula.id)) {
                setError('Ya estás inscrito en esta clase.');
                return;
            }

            const { error: insertError } = await supabase
                .from('aula_alumnos')
                .insert({
                    aula_id: aula.id,
                    alumno_id: userId,
                    joined_at: new Date().toISOString()
                });

            if (insertError) throw insertError;

            await celebrarLogrosNuevos();

            setExito(`¡Te uniste a "${aula.nombre}"!`);

            // Actualiza la vista sin depender del cierre del modal.
            if (onAulasUpdated) onAulasUpdated();

        } catch (err) {
            setError(err.message || 'Ocurrió un error. Intenta de nuevo.');
        } finally {
            setCargando(false);
        }
    };

    // ── Abrir y cargar evaluaciones ────────────────────────────

    const abrirEvaluaciones = async (aula) => {
        setAulaSeleccionada(aula);
        setModalEvaluacion(true);
        setCalificacion(0);
        setRespuestasDesempeno({});
        setComentario('');
        setEvaluacionPropia(null);
        setOpiniones([]);
        setErrorEvaluacion('');
        setExitoEvaluacion('');
        setCargandoOpiniones(true);

        try {
            const { data: datosAula, error: aulaError } = await supabase
                .from('aulas')
                .select('id, nombre, profesor_id')
                .eq('id', aula.id)
                .single();

            if (aulaError) throw aulaError;

            if (!datosAula.profesor_id) {
                throw new Error('Esta aula no tiene un profesor asignado.');
            }

            setAulaSeleccionada(datosAula);

            // Consultar al profesor asignado al aula y su fotografía.
            setDocenteEvaluacion(null);
            setFotoDocenteUrl('');

            const { data: docente, error: docenteError } = await supabase
                .from('perfiles')
                .select('id, nombre, apellido, apellido_paterno, apellido_materno, username, foto_url')
                .eq('id', datosAula.profesor_id)
                .single();

            if (docenteError) throw docenteError;
            setDocenteEvaluacion(docente);

            // El bucket es privado: crear un enlace temporal para mostrar la foto.
            if (docente.foto_url) {
                const { data: foto, error: fotoError } = await supabase
                    .storage
                    .from('fotos-docentes')
                    .createSignedUrl(docente.foto_url, 3600);

                if (fotoError) {
                    console.error('Error obteniendo fotografía del profesor:', fotoError);
                } else {
                    setFotoDocenteUrl(foto?.signedUrl || '');
                }
            }

            const { data, error: opinionesError } = await supabase
                .from('evaluaciones_profesores')
                .select(
                    'id, aula_id, alumno_id, profesor_id, calificacion, comentario, respuestas_desempeno, fecha_creacion'
                )
                .eq('aula_id', aula.id)
                .order('fecha_creacion', { ascending: false });

            if (opinionesError) throw opinionesError;

            const lista = data || [];
            setOpiniones(lista);

            const propia = lista.find(
                (opinion) => opinion.alumno_id === userId
            );

            if (propia) {
                setEvaluacionPropia(propia);
                setCalificacion(propia.calificacion);
                setRespuestasDesempeno(propia.respuestas_desempeno || {});
                setComentario(propia.comentario || '');
            }
        } catch (err) {
            console.error('Error cargando evaluaciones:', err);
            setErrorEvaluacion(
                'No se pudieron cargar las opiniones. Verifica los permisos de Supabase.'
            );
        } finally {
            setCargandoOpiniones(false);
        }
    };

    const cerrarEvaluaciones = () => {
        if (guardandoEvaluacion) return;
        setModalEvaluacion(false);
        setAulaSeleccionada(null);
        setDocenteEvaluacion(null);
        setFotoDocenteUrl('');
        setErrorEvaluacion('');
        setExitoEvaluacion('');
    };

    // ── Guardar o actualizar una evaluación ────────────────────

    const guardarEvaluacion = async (e) => {
        e.preventDefault();

        if (!userId || !aulaSeleccionada) {
            setErrorEvaluacion('No se pudo identificar tu usuario o aula.');
            return;
        }

        if (calificacion < 1 || calificacion > 5) {
            setErrorEvaluacion('Selecciona de 1 a 5 estrellas.');
            return;
        }

        const preguntasSinCalificar = PREGUNTAS_DESEMPENO.some(
            (_, indice) => !(Number(respuestasDesempeno[indice + 1]) >= 1 && Number(respuestasDesempeno[indice + 1]) <= 5)
        );

        if (preguntasSinCalificar) {
            setErrorEvaluacion('Califica las cinco preguntas sobre el desempeño del profesor.');
            return;
        }

        const comentarioLimpio = comentario.trim();

        if (!comentarioLimpio) {
            setErrorEvaluacion('Escribe tu opinión antes de guardar.');
            return;
        }

        if (comentarioLimpio.length > 2000) {
            setErrorEvaluacion('Tu comentario no puede superar los 2000 caracteres.');
            return;
        }

        // Filtro de lenguaje antes de contactar con Supabase.
        if (contieneLenguajeInapropiado(comentarioLimpio)) {
            setErrorEvaluacion(
                'Tu comentario contiene palabras inapropiadas. ' +
                'Utiliza un lenguaje respetuoso para evaluar a tu profesor.'
            );
            return;
        }

        setGuardandoEvaluacion(true);
        setErrorEvaluacion('');
        setExitoEvaluacion('');

        try {
            const datos = {
                aula_id: aulaSeleccionada.id,
                alumno_id: userId,
                profesor_id: aulaSeleccionada.profesor_id,
                calificacion,
                comentario: comentarioLimpio,
                respuestas_desempeno: respuestasDesempeno
            };

            let resultado;

            if (evaluacionPropia) {
                resultado = await supabase
                    .from('evaluaciones_profesores')
                    .update({
                        calificacion: datos.calificacion,
                        comentario: datos.comentario,
                        respuestas_desempeno: datos.respuestas_desempeno
                    })
                    .eq('id', evaluacionPropia.id)
                    .select()
                    .single();
            } else {
                resultado = await supabase
                    .from('evaluaciones_profesores')
                    .insert(datos)
                    .select()
                    .single();
            }

            if (resultado.error) throw resultado.error;

            setEvaluacionPropia(resultado.data);
            setExitoEvaluacion('¡Tu evaluación se guardó correctamente!');

            const { data: listaActualizada, error: recargaError } =
                await supabase
                    .from('evaluaciones_profesores')
                    .select(
                        'id, aula_id, alumno_id, profesor_id, calificacion, comentario, respuestas_desempeno, fecha_creacion'
                    )
                    .eq('aula_id', aulaSeleccionada.id)
                    .order('fecha_creacion', { ascending: false });

            if (recargaError) throw recargaError;

            setOpiniones(listaActualizada || []);
        } catch (err) {
            console.error('Error guardando evaluación:', err);
            setErrorEvaluacion(
                'No se pudo guardar la evaluación. Comprueba la conexión y los permisos de Supabase.'
            );
        } finally {
            setGuardandoEvaluacion(false);
        }
    };

    // ── Modal para unirse a una clase ──────────────────────────

    const renderModal = () => ReactDOM.createPortal(
        <div className={styles.modalOverlay} onClick={cerrarModal}>
            <div
                className={styles.modalCard}
                onClick={(e) => e.stopPropagation()}
            >
                <div className={styles.modalHeader}>
                    <div className={styles.modalHeaderLeft}>
                        <div className={styles.modalIconWrap}>
                            <img src={iconCurso} alt="" width="22" height="22" />
                        </div>
                        <div>
                            <h3 className={styles.modalTitle}>Unirse a una Aula</h3>
                            <p className={styles.modalSubtitle}>
                                Ingresa el código que te dio tu maestro
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className={styles.modalClose}
                        onClick={cerrarModal}
                        disabled={cargando}
                        aria-label="Cerrar"
                    >
                        ✕
                    </button>
                </div>

                <form onSubmit={handleUnirse}>
                    <div className={styles.modalBody}>
                        <div className={styles.fieldGroup}>
                            <label className={styles.fieldLabel} htmlFor="codigo-aula">
                                Código de clase
                            </label>
                            <input
                                id="codigo-aula"
                                type="text"
                                className={styles.codigoInput}
                                placeholder="BLK-XXXX"
                                value={codigo}
                                onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                                disabled={cargando || !!exito}
                                maxLength={8}
                                autoComplete="off"
                                spellCheck="false"
                            />
                        </div>

                        {error && <p className={styles.errorMsg}>{error}</p>}
                        {exito && <p className={styles.exitoMsg}>{exito}</p>}
                    </div>

                    <div className={styles.modalFooter}>
                        <button
                            type="button"
                            className={styles.btnCancelar}
                            onClick={cerrarModal}
                            disabled={cargando}
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            className={styles.btnUnirse}
                            disabled={cargando || !codigo.trim() || !!exito}
                        >
                            {cargando
                                ? 'Buscando...'
                                : '✓ Unirme'}
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );

    // ── Modal de evaluación ────────────────────────────────────

    const renderModalEvaluacion = () => {
        if (!modalEvaluacion || !aulaSeleccionada) return null;

        return ReactDOM.createPortal(
            <div
                className={styles.modalOverlay}
                onClick={cerrarEvaluaciones}
            >
                <div
                    className={`${styles.modalCard} ${styles.modalEvaluacionCard}`}
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className={styles.modalHeader}>
                        <div className={styles.encabezadoDocenteEvaluacion}>
                            {fotoDocenteUrl ? (
                                <img
                                    src={fotoDocenteUrl}
                                    alt="Fotografía del profesor"
                                    className={styles.fotoProfesorEvaluacion}
                                />
                            ) : (
                                <div className={styles.avatarProfesorEvaluacion}>
                                    {(docenteEvaluacion?.nombre || docenteEvaluacion?.username || 'P')
                                        .charAt(0)
                                        .toUpperCase()}
                                </div>
                            )}

                            <div className={styles.datosProfesorEvaluacion}>
                                <h3 className={styles.modalTitle}>
                                    Evaluar a mi profesor
                                </h3>
                                <p className={styles.nombreProfesorEvaluacion}>
                                    {docenteEvaluacion
                                        ? [
                                            docenteEvaluacion.nombre,
                                            docenteEvaluacion.apellido_paterno,
                                            docenteEvaluacion.apellido_materno
                                        ].filter(Boolean).join(' ') || docenteEvaluacion.username
                                        : 'Profesor'}
                                </p>
                                <p className={styles.modalSubtitle}>
                                    {aulaSeleccionada.nombre}
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            className={styles.modalClose}
                            onClick={cerrarEvaluaciones}
                            disabled={guardandoEvaluacion}
                            aria-label="Cerrar"
                        >
                            ✕
                        </button>
                    </div>

                    <div className={styles.modalBody}>
                        {cargandoOpiniones ? (
                            <p className={styles.evalInfo}>
                                Cargando opiniones...
                            </p>
                        ) : (
                            <>
                                <form onSubmit={guardarEvaluacion}>
                                    <div className={styles.evalForm}>
                                        <label className={styles.evalLabel}>
                                            ¿Cómo calificas a tu profesor?
                                        </label>

                                        <div
                                            className={styles.estrellas}
                                            role="group"
                                            aria-label="Calificación de una a cinco estrellas"
                                        >
                                            {[1, 2, 3, 4, 5].map((numero) => (
                                                <button
                                                    key={numero}
                                                    type="button"
                                                    className={
                                                        numero <= calificacion
                                                            ? styles.estrellaActiva
                                                            : styles.estrella
                                                    }
                                                    onClick={() => setCalificacion(numero)}
                                                    aria-label={`${numero} estrellas`}
                                                    aria-pressed={calificacion === numero}
                                                    disabled={guardandoEvaluacion}
                                                >
                                                    ★
                                                </button>
                                            ))}
                                        </div>

                                        <p className={styles.evalPuntuacion}>
                                            {calificacion === 0
                                                ? 'Selecciona las estrellas'
                                                : `${calificacion} de 5 estrellas`}
                                        </p>

                                        <div className={styles.preguntasDesempeno}>
                                            <h4 className={styles.tituloPreguntasDesempeno}>
                                                Desempeño del profesor
                                            </h4>
                                            <p className={styles.descripcionPreguntasDesempeno}>
                                                Califica cada aspecto del 1 al 5.
                                            </p>

                                            {PREGUNTAS_DESEMPENO.map((pregunta, indice) => {
                                                const numeroPregunta = indice + 1;
                                                const valor = Number(respuestasDesempeno[numeroPregunta] || 0);

                                                return (
                                                    <div className={styles.preguntaDesempeno} key={numeroPregunta}>
                                                        <label className={styles.textoPreguntaDesempeno}>
                                                            {numeroPregunta}. {pregunta}
                                                        </label>
                                                        <div
                                                            className={styles.estrellasPregunta}
                                                            role="group"
                                                            aria-label={`Calificación de la pregunta ${numeroPregunta}`}
                                                        >
                                                            {[1, 2, 3, 4, 5].map((estrella) => (
                                                                <button
                                                                    key={estrella}
                                                                    type="button"
                                                                    className={estrella <= valor ? styles.estrellaActiva : styles.estrella}
                                                                    onClick={() => {
                                                                        setRespuestasDesempeno((actuales) => ({
                                                                            ...actuales,
                                                                            [numeroPregunta]: estrella
                                                                        }));
                                                                        setErrorEvaluacion('');
                                                                        setExitoEvaluacion('');
                                                                    }}
                                                                    aria-label={`${estrella} de 5 estrellas`}
                                                                    aria-pressed={valor === estrella}
                                                                    disabled={guardandoEvaluacion}
                                                                >
                                                                    ★
                                                                </button>
                                                            ))}
                                                        </div>
                                                        <span className={styles.valorPreguntaDesempeno}>
                                                            {valor ? `${valor} de 5` : 'Sin calificar'}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <label
                                            className={styles.evalLabel}
                                            htmlFor="comentario-profesor"
                                        >
                                            Tu opinión
                                        </label>

                                        <textarea
                                            id="comentario-profesor"
                                            className={styles.evalTextarea}
                                            placeholder="Explica respetuosamente qué te gusta de las clases o qué podría mejorar..."
                                            value={comentario}
                                            onChange={(e) => {
                                                setComentario(e.target.value);
                                                setErrorEvaluacion('');
                                                setExitoEvaluacion('');
                                            }}
                                            maxLength={2000}
                                            rows={4}
                                            disabled={guardandoEvaluacion}
                                        />

                                        <span className={styles.evalContador}>
                                            {comentario.length}/2000 caracteres
                                        </span>

                                        {errorEvaluacion && (
                                            <p className={styles.errorMsg} role="alert">
                                                {errorEvaluacion}
                                            </p>
                                        )}

                                        {exitoEvaluacion && (
                                            <p className={styles.exitoMsg} role="status">
                                                {exitoEvaluacion}
                                            </p>
                                        )}

                                        <button
                                            type="submit"
                                            className={styles.btnGuardarEvaluacion}
                                            disabled={guardandoEvaluacion}
                                        >
                                            {guardandoEvaluacion
                                                ? 'Guardando...'
                                                : evaluacionPropia
                                                    ? 'Actualizar evaluación'
                                                    : 'Publicar evaluación'}
                                        </button>

                                        {evaluacionPropia && (
                                            <p className={styles.evalInfo}>
                                                Ya evaluaste esta aula. Puedes actualizar
                                                tu calificación y comentario.
                                            </p>
                                        )}
                                    </div>
                                </form>

                                <div className={styles.opinionesSection}>
                                    <h4 className={styles.opinionesTitulo}>
                                        Opiniones de alumnos ({opiniones.length})
                                    </h4>

                                    {opiniones.length === 0 ? (
                                        <p className={styles.evalInfo}>
                                            Todavía no hay opiniones para esta aula.
                                            Puedes compartir la primera.
                                        </p>
                                    ) : (
                                        opiniones.map((opinion) => (
                                            <article
                                                className={styles.opinionCard}
                                                key={opinion.id}
                                            >
                                                <div className={styles.opinionHeader}>
                                                    <span className={styles.opinionAutor}>
                                                        Opinión de alumno
                                                    </span>
                                                    <span
                                                        className={styles.opinionEstrellas}
                                                        aria-label={`${opinion.calificacion} de 5 estrellas`}
                                                    >
                                                        {'★'.repeat(opinion.calificacion)}
                                                        {'☆'.repeat(5 - opinion.calificacion)}
                                                    </span>
                                                </div>

                                                <p className={styles.opinionTexto}>
                                                    {opinion.comentario}
                                                </p>

                                                <time className={styles.opinionFecha}>
                                                    {new Date(
                                                        opinion.fecha_creacion
                                                    ).toLocaleDateString('es-MX')}
                                                </time>
                                            </article>
                                        ))
                                    )}
                                </div>
                            </>
                        )}
                    </div>

                    <div className={styles.modalFooter}>
                        <button
                            type="button"
                            className={styles.btnCancelar}
                            onClick={cerrarEvaluaciones}
                            disabled={guardandoEvaluacion}
                        >
                            Cerrar
                        </button>
                    </div>
                </div>
            </div>,
            document.body
        );
    };

    // ── Vista sin aulas ────────────────────────────────────────

    if (misAulas.length === 0) {
        return (
            <div className={styles.wrapper}>
                {modalAbierto && renderModal()}
                {renderModalEvaluacion()}

                <div className={styles.construccionCard}>
                    <img
                        src={xolotlIdea}
                        alt="Sin aulas"
                        className={styles.xolotl}
                    />
                    <h2 className={styles.titulo}>Mis Aulas</h2>
                    <p className={styles.desc}>
                        Aún no estás inscrito en ninguna clase.
                        Usa el código de tu maestro para unirte.
                    </p>
                    <button className={styles.btnNuevo} onClick={abrirModal}>
                        + Unirse a una Aula
                    </button>
                </div>
            </div>
        );
    }

    // ── Vista con aulas ────────────────────────────────────────

    return (
        <div className={styles.wrapper}>
            {modalAbierto && renderModal()}
            {renderModalEvaluacion()}

            <div className={styles.headerRow}>
                <h2 className={styles.pageTitle}>Mis Aulas</h2>
                <div className={styles.headerAcciones}>
                    <button
                        type="button"
                        className={styles.btnActualizarAsistencia}
                        onClick={cargarAsistencia}
                        disabled={cargandoAsistencia}
                    >
                        {cargandoAsistencia ? 'Actualizando...' : '↻ Actualizar asistencia'}
                    </button>
                    <button className={styles.btnNuevo} onClick={abrirModal}>
                        + Unirse a una Aula
                    </button>
                </div>
            </div>

            {errorAsistencia && (
                <p className={styles.errorAsistencia} role="alert">
                    {errorAsistencia}
                </p>
            )}

            <div className={styles.aulasGrid}>
                {misAulas.map((aula) => (
                    <div key={aula.id} className={styles.aulaCard}>
                        <div className={styles.aulaIconWrap}>
                            <img
                                src={iconCurso}
                                alt=""
                                className={styles.aulaIcon}
                            />
                        </div>

                        <div className={styles.aulaInfo}>
                            <h3 className={styles.aulaNombre}>
                                {aula.nombre}
                            </h3>
                            <span className={styles.aulaCodigo}>
                                {aula.codigo_aula}
                            </span>
                        </div>

                        <div className={styles.aulaAcciones}>
                            <div className={styles.asistenciaAlumno}>
                                <div className={styles.asistenciaAlumnoEstado}>
                                    <span className={styles.asistenciaAlumnoTitulo}>
                                        Asistencia
                                    </span>
                                    {sesionesActivas[aula.id] ? (() => {
                                        const sesion = sesionesActivas[aula.id];
                                        const registro = asistenciasPropias[sesion.id];
                                        const horaLimite = new Date(sesion.hora_apertura).getTime() + LIMITE_ASISTENCIA_MS;
                                        const plazoTerminado = relojAsistencia >= horaLimite;

                                        if (registro?.estado === 'falta') {
                                            return (
                                                <span className={styles.asistenciaCerrada}>
                                                    ✕ Falta confirmada
                                                </span>
                                            );
                                        }
                                        if (registro) {
                                            return (
                                                <span className={styles.asistenciaRegistrada}>
                                                    ✓ Presente
                                                </span>
                                            );
                                        }
                                        if (plazoTerminado) {
                                            return (
                                                <span className={styles.asistenciaCerrada}>
                                                    Tiempo de registro terminado
                                                </span>
                                            );
                                        }
                                        if (sesion.activa) {
                                            return (
                                                <span className={styles.asistenciaAbierta}>
                                                    Lista abierta
                                                </span>
                                            );
                                        }
                                        return (
                                            <span className={styles.asistenciaCerrada}>
                                                Lista cerrada
                                            </span>
                                        );
                                    })() : (
                                        <span className={styles.asistenciaCerrada}>
                                            Sin lista de hoy
                                        </span>
                                    )}
                                </div>

                                {sesionesActivas[aula.id] && (() => {
                                    const sesion = sesionesActivas[aula.id];
                                    const registro = asistenciasPropias[sesion.id];
                                    const plazoTerminado = relojAsistencia >= (
                                        new Date(sesion.hora_apertura).getTime() + LIMITE_ASISTENCIA_MS
                                    );
                                    const puedeRegistrar = sesion.activa && !plazoTerminado && !registro;

                                    if (!puedeRegistrar) return null;
                                    return (
                                        <button
                                            type="button"
                                            className={styles.btnRegistrarAsistencia}
                                            onClick={() => registrarAsistencia(aula)}
                                            disabled={
                                                !!registrandoAsistencia[aula.id] ||
                                                cargandoAsistencia
                                            }
                                        >
                                            {registrandoAsistencia[aula.id]
                                                ? 'Registrando...'
                                                : '✓ Registrar asistencia'}
                                        </button>
                                    );
                                })()}

                                {mensajeAsistencia[aula.id] && (
                                    <p className={styles.mensajeAsistencia}>
                                        {mensajeAsistencia[aula.id]}
                                    </p>
                                )}
                            </div>

                            <button
                                type="button"
                                className={styles.btnVerAula}
                                onClick={() => onNavigate('Muro')}
                            >
                                Ir al Muro
                            </button>

                            <button
                                type="button"
                                className={styles.btnCalificar}
                                onClick={() => abrirEvaluaciones(aula)}
                            >
                                ★ Calificar profesor
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default VistaMisAulas;
