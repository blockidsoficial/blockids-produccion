
import React, { useState, useEffect } from 'react';
import { supabase } from '../../../config/supabaseClient';
import iconCurso from '../../../assets/iconos-ui/ui-curso.svg';
import iconInicio from '../../../assets/iconos-ui/ui-inicio.svg';
import iconEditar from '../../../assets/iconos-ui/editar.svg';
import iconEliminar from '../../../assets/iconos-ui/eliminar.svg';
import dash from '../Dashboard.css';
import styles from './VistaMisAulas.css';

const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// Tiempo máximo para registrar asistencia desde la primera apertura del día.
const LIMITE_ASISTENCIA_MS = 2 * 60 * 60 * 1000;

const generarCodigoAula = () => {
    let s = '';
    for (let i = 0; i < 4; i++) {
        s += CHARS[Math.floor(Math.random() * CHARS.length)];
    }
    return `BLK-${s}`;
};

const formatearFecha = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
};

// Fecha del día en la zona horaria de Matamoros, para identificar
// la misma sesión durante todo el día local.
const obtenerFechaLocal = () => {
    const partes = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Matamoros',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date());

    const valores = {};
    partes.forEach(({ type, value }) => {
        if (type !== 'literal') valores[type] = value;
    });

    return `${valores.year}-${valores.month}-${valores.day}`;
};

const VistaMisAulas = ({ userId, escuelaId }) => {
    const [aulas, setAulas] = useState([]);
    const [cargandoAulas, setCargandoAulas] = useState(false);
    const [modalAbierto, setModalAbierto] = useState(false);
    const [nombreAula, setNombreAula] = useState('');
    const [enviando, setEnviando] = useState(false);
    const [alerta, setAlerta] = useState(null);

    const [modalEditarAbierto, setModalEditarAbierto] = useState(false);
    const [modalEliminarAbierto, setModalEliminarAbierto] = useState(false);
    const [aulaSeleccionada, setAulaSeleccionada] = useState(null);
    const [nuevoNombreAula, setNuevoNombreAula] = useState('');

    // ── Estados de asistencia ────────────────────────────────
    const [aulaAsistencia, setAulaAsistencia] = useState(null);
    const [sesionAsistencia, setSesionAsistencia] = useState(null);
    const [listaAsistencia, setListaAsistencia] = useState([]);
    const [cargandoAsistencia, setCargandoAsistencia] = useState(false);
    const [procesandoAsistencia, setProcesandoAsistencia] = useState(false);
    const [relojAsistencia, setRelojAsistencia] = useState(Date.now());

    useEffect(() => {
        if (userId) cargarAulas();
    }, [userId]);

    // Mantiene actualizado el estado visual del límite de dos horas.
    useEffect(() => {
        const intervalo = setInterval(() => setRelojAsistencia(Date.now()), 1000);
        return () => clearInterval(intervalo);
    }, []);

    const horaLimiteAsistencia = sesionAsistencia?.hora_apertura
        ? new Date(sesionAsistencia.hora_apertura).getTime() + LIMITE_ASISTENCIA_MS
        : null;
    const plazoAsistenciaTerminado = Boolean(
        horaLimiteAsistencia && relojAsistencia >= horaLimiteAsistencia
    );
    const alumnosPendientes = listaAsistencia.filter(alumno => !alumno.registro);

    // ── Carga de aulas con conteo de alumnos ──────────────────
    const cargarAulas = async () => {
        setCargandoAulas(true);

        const { data: aulasRaw, error: errorAulas } = await supabase
            .from('aulas')
            .select('id, nombre, codigo_aula, created_at')
            .eq('profesor_id', userId)
            .order('created_at', { ascending: false });

        if (errorAulas) {
            mostrarAlerta('error', 'No se pudieron cargar las aulas.');
            setCargandoAulas(false);
            return;
        }

        const aulasBase = aulasRaw || [];
        const aulaIds = aulasBase.map(a => a.id);

        if (aulaIds.length > 0) {
            const { data: alumnosData } = await supabase
                .from('aula_alumnos')
                .select('aula_id, alumno_id')
                .in('aula_id', aulaIds);

            const conteoMap = {};

            (alumnosData || []).forEach(r => {
                conteoMap[r.aula_id] = (conteoMap[r.aula_id] || 0) + 1;
            });

            setAulas(
                aulasBase.map(a => ({
                    ...a,
                    totalAlumnos: conteoMap[a.id] || 0
                }))
            );
        } else {
            setAulas([]);
        }

        setCargandoAulas(false);
    };

    const mostrarAlerta = (tipo, mensaje) => {
        setAlerta({ tipo, mensaje });
        setTimeout(() => setAlerta(null), 4500);
    };

    // ── Asistencia: abrir panel ──────────────────────────────
    const abrirPanelAsistencia = async (aula) => {
        setAulaAsistencia(aula);
        setSesionAsistencia(null);
        setListaAsistencia([]);
        setCargandoAsistencia(true);

        try {
            const fechaHoy = obtenerFechaLocal();

            // Buscar la sesión de HOY aunque esté cerrada, para conservar
            // los registros cuando el profesor vuelva a abrir la lista.
            const { data, error } = await supabase
                .from('sesiones_asistencia')
                .select('id, aula_id, fecha, hora_apertura, hora_cierre, activa')
                .eq('aula_id', aula.id)
                .eq('fecha', fechaHoy)
                .order('hora_apertura', { ascending: false })
                .limit(1)
                .maybeSingle();

            if (error) throw error;

            if (data) {
                setSesionAsistencia(data);
                await cargarListaAsistencia(data, aula);
            }
        } catch (error) {
            mostrarAlerta(
                'error',
                'No se pudo consultar la asistencia: ' + error.message
            );
        } finally {
            setCargandoAsistencia(false);
        }
    };

    // ── Asistencia: cargar alumnos y registros ───────────────
    const cargarListaAsistencia = async (sesion, aula) => {
        const { data: inscritos, error: errorInscritos } = await supabase
            .from('aula_alumnos')
            .select('alumno_id')
            .eq('aula_id', aula.id);

        if (errorInscritos) throw errorInscritos;

        const ids = (inscritos || []).map(item => item.alumno_id);

        if (ids.length === 0) {
            setListaAsistencia([]);
            return;
        }

        const { data: perfiles, error: errorPerfiles } = await supabase
            .from('perfiles')
            .select('id, nombre, apellido, apellido_paterno, apellido_materno, username')
            .in('id', ids);

        if (errorPerfiles) throw errorPerfiles;

        const { data: registros, error: errorRegistros } = await supabase
            .from('asistencias')
            .select('alumno_id, hora_registro, estado')
            .eq('sesion_id', sesion.id);

        if (errorRegistros) throw errorRegistros;

        const lista = (perfiles || []).map(alumno => {
            const registro = (registros || []).find(
                item => item.alumno_id === alumno.id
            );

            const nombre = [
                alumno.nombre,
                alumno.apellido_paterno || alumno.apellido,
                alumno.apellido_materno
            ].filter(Boolean).join(' ');

            return {
                id: alumno.id,
                nombre: nombre || alumno.username || 'Alumno',
                registro
            };
        });

        setListaAsistencia(lista);
    };

    // ── Asistencia: actualizar lista manualmente ─────────────
    const actualizarListaAsistencia = async () => {
        if (!sesionAsistencia || !aulaAsistencia) return;

        setCargandoAsistencia(true);

        try {
            await cargarListaAsistencia(sesionAsistencia, aulaAsistencia);
        } catch (error) {
            mostrarAlerta('error', 'No se pudo actualizar la lista: ' + error.message);
        } finally {
            setCargandoAsistencia(false);
        }
    };

    // ── Asistencia: abrir o reabrir sesión del día ────────────
    const abrirSesionAsistencia = async () => {
        if (!aulaAsistencia || !userId) return;

        setProcesandoAsistencia(true);

        try {
            const fechaHoy = obtenerFechaLocal();

            // Si ya existe una sesión de hoy, se reutiliza. Así los alumnos
            // que ya registraron asistencia no necesitan volver a hacerlo.
            const { data: sesionHoy, error: errorBusqueda } = await supabase
                .from('sesiones_asistencia')
                .select('id, aula_id, fecha, hora_apertura, hora_cierre, activa')
                .eq('aula_id', aulaAsistencia.id)
                .eq('fecha', fechaHoy)
                .order('hora_apertura', { ascending: false })
                .limit(1)
                .maybeSingle();

            if (errorBusqueda) throw errorBusqueda;

            let sesion;

            if (sesionHoy) {
                const limiteSesion = new Date(sesionHoy.hora_apertura).getTime() + LIMITE_ASISTENCIA_MS;
                if (Date.now() >= limiteSesion) {
                    throw new Error('El plazo de dos horas ya terminó. Ya no se puede reabrir el registro; revisa y confirma las faltas.');
                }

                if (sesionHoy.activa) {
                    sesion = sesionHoy;
                } else {
                    const { data, error } = await supabase
                        .from('sesiones_asistencia')
                        .update({
                            activa: true,
                            hora_cierre: null
                        })
                        .eq('id', sesionHoy.id)
                        .select('id, aula_id, fecha, hora_apertura, hora_cierre, activa')
                        .single();

                    if (error) throw error;
                    sesion = data;
                }
            } else {
                const { data, error } = await supabase
                    .from('sesiones_asistencia')
                    .insert({
                        aula_id: aulaAsistencia.id,
                        profesor_id: userId,
                        fecha: fechaHoy,
                        activa: true
                    })
                    .select('id, aula_id, fecha, hora_apertura, hora_cierre, activa')
                    .single();

                if (error) {
                    if (error.code === '23505') {
                        throw new Error(
                            'Ya existe una lista de asistencia abierta para esta aula. Actualiza el panel.'
                        );
                    }
                    throw error;
                }

                sesion = data;
            }

            setSesionAsistencia(sesion);
            await cargarListaAsistencia(sesion, aulaAsistencia);

            mostrarAlerta(
                'success',
                sesionHoy
                    ? 'La lista de hoy se abrió nuevamente. Se conservaron las asistencias registradas.'
                    : 'La lista de asistencia se abrió correctamente.'
            );
        } catch (error) {
            mostrarAlerta('error', error.message);
        } finally {
            setProcesandoAsistencia(false);
        }
    };

    // ── Asistencia: cerrar sesión ────────────────────────────
    const cerrarSesionAsistencia = async () => {
        if (!sesionAsistencia) return;

        setProcesandoAsistencia(true);

        try {
            const { error } = await supabase
                .from('sesiones_asistencia')
                .update({
                    activa: false,
                    hora_cierre: new Date().toISOString()
                })
                .eq('id', sesionAsistencia.id);

            if (error) throw error;

            // Mantener la sesión y los registros visibles en el panel.
            // La sesión queda cerrada y puede reabrirse durante el mismo día.
            setSesionAsistencia(prev => prev
                ? { ...prev, activa: false, hora_cierre: new Date().toISOString() }
                : prev
            );

            mostrarAlerta(
                'success',
                'La lista de asistencia se cerró. Los registros de hoy se conservaron.'
            );
        } catch (error) {
            mostrarAlerta(
                'error',
                'No se pudo cerrar la lista: ' + error.message
            );
        } finally {
            setProcesandoAsistencia(false);
        }
    };

    // ── Asistencia: confirmar faltas al terminar las dos horas ──
    const confirmarFaltasAsistencia = async () => {
        if (!sesionAsistencia || !aulaAsistencia) return;

        const limite = new Date(sesionAsistencia.hora_apertura).getTime() + LIMITE_ASISTENCIA_MS;
        if (Date.now() < limite) {
            mostrarAlerta('error', 'Todavía no termina el plazo de dos horas.');
            return;
        }

        setProcesandoAsistencia(true);

        try {
            const pendientes = listaAsistencia.filter(alumno => !alumno.registro);
            const faltas = pendientes.map(alumno => ({
                sesion_id: sesionAsistencia.id,
                aula_id: aulaAsistencia.id,
                alumno_id: alumno.id,
                estado: 'falta'
            }));

            // ignoreDuplicates evita duplicar registros si se repite la confirmación.
            if (faltas.length > 0) {
                const { error: errorFaltas } = await supabase
                    .from('asistencias')
                    .upsert(faltas, {
                        onConflict: 'sesion_id,alumno_id',
                        ignoreDuplicates: true
                    });

                if (errorFaltas) throw errorFaltas;
            }

            const horaCierre = new Date().toISOString();
            const { error: errorCierre } = await supabase
                .from('sesiones_asistencia')
                .update({
                    activa: false,
                    hora_cierre: horaCierre
                })
                .eq('id', sesionAsistencia.id);

            if (errorCierre) throw errorCierre;

            const sesionActualizada = {
                ...sesionAsistencia,
                activa: false,
                hora_cierre: horaCierre
            };

            setSesionAsistencia(sesionActualizada);
            await cargarListaAsistencia(sesionActualizada, aulaAsistencia);

            mostrarAlerta(
                'success',
                pendientes.length > 0
                    ? `Se confirmaron ${pendientes.length} falta(s). La lista quedó cerrada.`
                    : 'No había alumnos pendientes. La lista quedó cerrada.'
            );
        } catch (error) {
            mostrarAlerta('error', 'No se pudieron confirmar las faltas: ' + error.message);
        } finally {
            setProcesandoAsistencia(false);
        }
    };

    // ── Asistencia: cerrar panel ─────────────────────────────
    const cerrarPanelAsistencia = () => {
        setAulaAsistencia(null);
        setSesionAsistencia(null);
        setListaAsistencia([]);
    };

    // ── Modal: Crear ─────────────────────────────────────────
    const abrirModal = () => {
        setNombreAula('');
        setModalAbierto(true);
    };

    const cerrarModal = () => {
        if (enviando) return;
        setModalAbierto(false);
        setNombreAula('');
    };

    // ── Modal: Editar ────────────────────────────────────────
    const abrirModalEditar = (aula) => {
        setAulaSeleccionada(aula);
        setNuevoNombreAula(aula.nombre);
        setModalEditarAbierto(true);
    };

    const cerrarModalEditar = () => {
        if (enviando) return;
        setModalEditarAbierto(false);
        setAulaSeleccionada(null);
        setNuevoNombreAula('');
    };

    // ── Modal: Eliminar ──────────────────────────────────────
    const abrirModalEliminar = (aula) => {
        setAulaSeleccionada(aula);
        setModalEliminarAbierto(true);
    };

    const cerrarModalEliminar = () => {
        if (enviando) return;
        setModalEliminarAbierto(false);
        setAulaSeleccionada(null);
    };

    // ── CRUD: Crear aula ─────────────────────────────────────
    const handleCrearAula = async (e) => {
        e.preventDefault();

        const nombre = nombreAula.trim();
        if (!nombre) return;

        setEnviando(true);
        const codigoAula = generarCodigoAula();

        const { error } = await supabase.from('aulas').insert([{
            nombre,
            profesor_id: userId,
            escuela_id: escuelaId,
            codigo_aula: codigoAula
        }]);

        setEnviando(false);

        if (error) {
            mostrarAlerta('error', `Error al crear el aula: ${error.message}`);
            return;
        }

        cerrarModal();
        mostrarAlerta(
            'success',
            `¡Aula "${nombre}" creada! Código: ${codigoAula}`
        );
        cargarAulas();
    };

    // ── CRUD: Editar aula ────────────────────────────────────
    const handleEditarAula = async (e) => {
        e.preventDefault();

        const nombre = nuevoNombreAula.trim();
        if (!nombre || !aulaSeleccionada) return;

        setEnviando(true);

        const { error } = await supabase
            .from('aulas')
            .update({ nombre })
            .eq('id', aulaSeleccionada.id);

        setEnviando(false);

        if (error) {
            mostrarAlerta('error', `Error al editar el aula: ${error.message}`);
            return;
        }

        cerrarModalEditar();
        mostrarAlerta(
            'success',
            `¡Aula renombrada a "${nombre}" correctamente!`
        );
        cargarAulas();
    };

    // ── CRUD: Eliminar aula ──────────────────────────────────
    const handleEliminarAula = async () => {
        if (!aulaSeleccionada) return;

        setEnviando(true);

        const { error } = await supabase
            .from('aulas')
            .delete()
            .eq('id', aulaSeleccionada.id);

        setEnviando(false);

        if (error) {
            mostrarAlerta('error', `Error al eliminar el aula: ${error.message}`);
            return;
        }

        cerrarModalEliminar();
        mostrarAlerta(
            'success',
            `Aula "${aulaSeleccionada.nombre}" eliminada.`
        );
        cargarAulas();
    };

    // ── Render ──────────────────────────────────────────────
    return (
        <div>
            {/* ══ Modal: Crear Aula ══ */}
            {modalAbierto && (
                <div className={dash.modalOverlay} onClick={cerrarModal}>
                    <div
                        className={dash.modalCard}
                        onClick={e => e.stopPropagation()}
                    >
                        <div className={dash.modalHeader}>
                            <div className={dash.modalHeaderLeft}>
                                <div className={dash.modalIconWrap}>
                                    <img src={iconCurso} alt="" width="24" height="24" />
                                </div>
                                <div>
                                    <h3 className={dash.modalTitle}>Nueva Aula</h3>
                                    <p className={dash.modalSubtitle}>
                                        Se generará un código único automáticamente
                                    </p>
                                </div>
                            </div>

                            <button
                                className={dash.modalClose}
                                onClick={cerrarModal}
                                disabled={enviando}
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleCrearAula} className={dash.modalForm}>
                            <div className={dash.modalBody}>
                                <div className={dash.fieldGroup}>
                                    <label className={dash.fieldLabel} htmlFor="nombre-aula">
                                        Nombre del Aula
                                    </label>
                                    <input
                                        id="nombre-aula"
                                        type="text"
                                        className={dash.fieldInput}
                                        placeholder="Ej. Primer Grado A"
                                        value={nombreAula}
                                        onChange={e => setNombreAula(e.target.value)}
                                        disabled={enviando}
                                        autoFocus
                                        maxLength={60}
                                    />
                                </div>
                            </div>

                            <div className={dash.modalFooter}>
                                <button
                                    type="button"
                                    className={dash.btnCancelar}
                                    onClick={cerrarModal}
                                    disabled={enviando}
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="submit"
                                    className={dash.btnCrearConfirm}
                                    disabled={enviando || !nombreAula.trim()}
                                >
                                    {enviando
                                        ? <><span className={dash.btnSpinner} />Creando...</>
                                        : '✓ Crear Aula'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ══ Modal: Editar Aula ══ */}
            {modalEditarAbierto && (
                <div className={dash.modalOverlay} onClick={cerrarModalEditar}>
                    <div
                        className={dash.modalCard}
                        onClick={e => e.stopPropagation()}
                    >
                        <div className={dash.modalHeader}>
                            <div className={dash.modalHeaderLeft}>
                                <div className={dash.modalIconWrap}>
                                    <img src={iconCurso} alt="" width="24" height="24" />
                                </div>
                                <div>
                                    <h3 className={dash.modalTitle}>Editar Aula</h3>
                                    <p className={dash.modalSubtitle}>Cambia el nombre del aula</p>
                                </div>
                            </div>

                            <button
                                className={dash.modalClose}
                                onClick={cerrarModalEditar}
                                disabled={enviando}
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleEditarAula} className={dash.modalForm}>
                            <div className={dash.modalBody}>
                                <div className={dash.fieldGroup}>
                                    <label className={dash.fieldLabel} htmlFor="editar-nombre-aula">
                                        Nombre del Aula
                                    </label>
                                    <input
                                        id="editar-nombre-aula"
                                        type="text"
                                        className={dash.fieldInput}
                                        placeholder="Escribe el nombre del aula"
                                        value={nuevoNombreAula}
                                        onChange={e => setNuevoNombreAula(e.target.value)}
                                        disabled={enviando}
                                        autoFocus
                                        maxLength={60}
                                    />
                                </div>
                            </div>

                            <div className={dash.modalFooter}>
                                <button
                                    type="button"
                                    className={dash.btnCancelar}
                                    onClick={cerrarModalEditar}
                                    disabled={enviando}
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="submit"
                                    className={dash.btnCrearConfirm}
                                    disabled={enviando || !nuevoNombreAula.trim()}
                                >
                                    {enviando
                                        ? <><span className={dash.btnSpinner} />Guardando...</>
                                        : '✓ Guardar Cambios'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ══ Modal: Confirmar Eliminación ══ */}
            {modalEliminarAbierto && aulaSeleccionada && (
                <div className={dash.modalOverlay} onClick={cerrarModalEliminar}>
                    <div
                        className={dash.modalCard}
                        onClick={e => e.stopPropagation()}
                    >
                        <div className={dash.modalHeader}>
                            <div className={dash.modalHeaderLeft}>
                                <div className={dash.modalIconWrap}>
                                    <img src={iconCurso} alt="" width="24" height="24" />
                                </div>
                                <div>
                                    <h3 className={dash.modalTitle}>Eliminar Aula</h3>
                                    <p className={dash.modalSubtitle}>
                                        Esta acción no se puede deshacer
                                    </p>
                                </div>
                            </div>

                            <button
                                className={dash.modalClose}
                                onClick={cerrarModalEliminar}
                                disabled={enviando}
                            >
                                ✕
                            </button>
                        </div>

                        <div className={dash.modalBody}>
                            <p className={dash.fieldLabel}>
                                ¿Estás seguro de eliminar el aula{' '}
                                <strong>"{aulaSeleccionada.nombre}"</strong>?
                                Esta acción no se puede deshacer.
                            </p>
                        </div>

                        <div className={dash.modalFooter}>
                            <button
                                type="button"
                                className={dash.btnCancelar}
                                onClick={cerrarModalEliminar}
                                disabled={enviando}
                            >
                                Cancelar
                            </button>

                            <button
                                type="button"
                                className={styles.btnEliminarConfirm}
                                onClick={handleEliminarAula}
                                disabled={enviando}
                            >
                                {enviando
                                    ? <><span className={dash.btnSpinner} />Eliminando...</>
                                    : '✕ Eliminar Aula'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ══ Alerta ══ */}
            {alerta && (
                <div className={`${dash.alert} ${alerta.tipo === 'success' ? dash.alertSuccess : dash.alertError}`}>
                    {alerta.mensaje}
                </div>
            )}

            {/* ══ Lista de aulas ══ */}
            <div className={dash.columnCard}>
                <div className={dash.columnHeader}>
                    <h2 className={dash.columnTitle}>Mis Aulas</h2>
                    <span className={dash.countBadge}>
                        {aulas.length} aula{aulas.length !== 1 ? 's' : ''}
                    </span>
                </div>

                {cargandoAulas ? (
                    <div className={dash.loadingAulas}>Cargando aulas...</div>
                ) : aulas.length === 0 ? (
                    <div className={dash.emptyAula}>
                        <img
                            src={iconCurso}
                            alt=""
                            className={dash.emptyAulaIcon}
                        />
                        <p className={dash.emptyAulaTitle}>Aún no tienes aulas</p>
                        <p className={dash.emptyAulaDesc}>
                            Crea tu primera aula y comienza a gestionar a tus alumnos
                        </p>
                    </div>
                ) : (
                    <div className={styles.aulasList}>
                        {aulas.map((aula, i) => (
                            <div
                                key={aula.id}
                                className={styles.aulaRow}
                                style={{ animationDelay: `${i * 0.07}s` }}
                            >
                                <img
                                    src={iconInicio}
                                    alt=""
                                    className={styles.aulaRowIcon}
                                />

                                <div className={styles.aulaRowInfo}>
                                    <span className={styles.aulaRowNombre}>
                                        {aula.nombre}
                                    </span>

                                    <span className={styles.aulaRowMeta}>
                                        <span className={styles.aulaRowCodigo}>
                                            {aula.codigo_aula}
                                        </span>

                                        <span className={styles.aulaRowAlumnos}>
                                            {aula.totalAlumnos} alumno{aula.totalAlumnos !== 1 ? 's' : ''}
                                        </span>

                                        <span className={styles.aulaRowFecha}>
                                            {formatearFecha(aula.created_at)}
                                        </span>
                                    </span>
                                </div>

                                <div
                                    className={styles.aulaRowActions}
                                    onClick={e => e.stopPropagation()}
                                >
                                    <button
                                        className={`${styles.btnAccionAula} ${styles.btnEditarAula}`}
                                        title="Editar aula"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            abrirModalEditar(aula);
                                        }}
                                    >
                                        <img src={iconEditar} alt="Editar" />
                                    </button>

                                    <button
                                        className={`${styles.btnAccionAula} ${styles.btnEliminarAula}`}
                                        title="Eliminar aula"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            abrirModalEliminar(aula);
                                        }}
                                    >
                                        <img src={iconEliminar} alt="Eliminar" />
                                    </button>

                                    <button
                                        type="button"
                                        className={styles.btnAsistencia}
                                        onClick={() => abrirPanelAsistencia(aula)}
                                    >
                                        📋 Asistencia
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* ══ Panel de asistencia ══ */}
                {aulaAsistencia && (
                    <div className={styles.panelAsistencia}>
                        <div className={styles.panelAsistenciaHeader}>
                            <div>
                                <h3>Lista de asistencia</h3>
                                <p>{aulaAsistencia.nombre}</p>
                            </div>

                            <button
                                type="button"
                                onClick={cerrarPanelAsistencia}
                                className={styles.btnCerrarPanel}
                                aria-label="Cerrar panel"
                            >
                                ✕
                            </button>
                        </div>

                        {cargandoAsistencia ? (
                            <p>Cargando lista...</p>
                        ) : (
                            <>
                                <div className={styles.estadoSesion}>
                                    {plazoAsistenciaTerminado
                                        ? '⏱️ Tiempo de registro terminado'
                                        : sesionAsistencia?.activa
                                            ? '🟢 Lista abierta'
                                            : '⚪ Lista cerrada'}
                                </div>

                                {sesionAsistencia?.hora_apertura && (
                                    <p className={styles.resumenAsistencia}>
                                        {plazoAsistenciaTerminado
                                            ? 'El plazo de 2 horas terminó. Los alumnos ya no pueden registrar asistencia.'
                                            : `Registro disponible hasta ${new Date(horaLimiteAsistencia).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}.`}
                                    </p>
                                )}

                                {sesionAsistencia && (
                                    <>
                                        <p className={styles.resumenAsistencia}>
                                            Presentes: {listaAsistencia.filter(a => a.registro && a.registro.estado !== 'falta').length}
                                            {' · '}Faltas: {listaAsistencia.filter(a => a.registro?.estado === 'falta').length}
                                            {' · '}Pendientes: {alumnosPendientes.length}
                                        </p>

                                        <button
                                            type="button"
                                            className={styles.btnActualizarAsistencia}
                                            onClick={actualizarListaAsistencia}
                                            disabled={cargandoAsistencia}
                                        >
                                            ↻ Actualizar lista
                                        </button>

                                        <div className={styles.listaAlumnosAsistencia}>
                                            {listaAsistencia.length === 0 ? (
                                                <p>
                                                    Todavía no hay alumnos inscritos en esta aula.
                                                </p>
                                            ) : (
                                                listaAsistencia.map(alumno => (
                                                    <div
                                                        key={alumno.id}
                                                        className={styles.alumnoAsistencia}
                                                    >
                                                        <span>{alumno.nombre}</span>

                                                        <span
                                                            className={
                                                                alumno.registro?.estado === 'falta'
                                                                    ? styles.estadoPendiente
                                                                    : alumno.registro
                                                                        ? styles.estadoPresente
                                                                        : styles.estadoPendiente
                                                            }
                                                            style={alumno.registro?.estado === 'falta'
                                                                ? { color: '#b42318', backgroundColor: '#fee4e2' }
                                                                : undefined}
                                                        >
                                                            {alumno.registro?.estado === 'falta'
                                                                ? '✕ Falta'
                                                                : alumno.registro
                                                                    ? '✓ Presente'
                                                                    : 'Pendiente'}
                                                        </span>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </>
                                )}

                                {sesionAsistencia && plazoAsistenciaTerminado ? (
                                    (alumnosPendientes.length > 0 || sesionAsistencia.activa) && (
                                        <div style={{ marginTop: '14px', padding: '14px', borderRadius: '12px', background: '#fff7e6', border: '1px solid #f0d69a' }}>
                                            <p style={{ margin: '0 0 10px', color: '#795400', fontWeight: 600 }}>
                                                El tiempo terminó. Revisa los alumnos pendientes y confirma las faltas.
                                            </p>
                                            <button
                                                type="button"
                                                className={styles.btnCerrarAsistencia}
                                                onClick={confirmarFaltasAsistencia}
                                                disabled={procesandoAsistencia}
                                            >
                                                {procesandoAsistencia
                                                    ? 'Confirmando...'
                                                    : `Confirmar faltas (${alumnosPendientes.length}) y cerrar lista`}
                                            </button>
                                        </div>
                                    )
                                ) : !sesionAsistencia?.activa ? (
                                    <button
                                        type="button"
                                        className={styles.btnAbrirAsistencia}
                                        onClick={abrirSesionAsistencia}
                                        disabled={procesandoAsistencia}
                                    >
                                        {procesandoAsistencia
                                            ? 'Abriendo...'
                                            : sesionAsistencia
                                                ? 'Reabrir lista de hoy'
                                                : 'Abrir lista de asistencia'}
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        className={styles.btnCerrarAsistencia}
                                        onClick={cerrarSesionAsistencia}
                                        disabled={procesandoAsistencia}
                                    >
                                        {procesandoAsistencia
                                            ? 'Cerrando...'
                                            : 'Cerrar lista'}
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                )}

                <button
                    className={styles.btnNuevaAulaBottom}
                    onClick={abrirModal}
                >
                    + Nueva Aula
                </button>
            </div>
        </div>
    );
};

export default VistaMisAulas;
