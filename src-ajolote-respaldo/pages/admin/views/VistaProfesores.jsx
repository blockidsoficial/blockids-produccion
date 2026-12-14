
import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../../../config/supabaseClient';
import iconPadres from '../../../assets/iconos-ui/ui-padres.svg';
import iconBuscar from '../../../assets/iconos-ui/ui-buscar.svg';
import iconEditar from '../../../assets/iconos-ui/editar.svg';
import iconActivado from '../../../assets/iconos-ui/activado.svg';
import iconDesactivado from '../../../assets/iconos-ui/desactivado.svg';
import styles from './TablasAdmin.css';

const BUCKET_FOTOS = 'fotos-docentes';
const MAX_FOTO_MB = 5;

const formatearFecha = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
};

const VistaProfesores = ({ perfil, esSuperAdmin, refreshKey, mostrarAlerta }) => {
    const [profesores, setProfesores] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [busqueda, setBusqueda] = useState('');
    const [escuelas, setEscuelas] = useState([]);
    const [filtroEscuela, setFiltroEscuela] = useState('todas');

    // Edición de datos
    const [editando, setEditando] = useState(null);
    const [fNombre, setFNombre] = useState('');
    const [fApellidoPaterno, setFApellidoPaterno] = useState('');
    const [fApellidoMaterno, setFApellidoMaterno] = useState('');
    const [enviando, setEnviando] = useState(false);

    // Fotografías
    const [fotos, setFotos] = useState({});
    const [subiendoFoto, setSubiendoFoto] = useState(null);
    const referenciasArchivo = useRef({});

    const cargar = async () => {
        setCargando(true);

        let query = supabase
            .from('perfiles')
            .select(`
                id,
                username,
                nombre,
                apellido,
                apellido_paterno,
                apellido_materno,
                escuela_id,
                created_at,
                activo,
                foto_url,
                escuelas(nombre)
            `)
            .eq('rol', 'profesor')
            .order('created_at', { ascending: false });

        if (!esSuperAdmin && perfil?.escuela_id) {
            query = query.eq('escuela_id', perfil.escuela_id);
        }

        const [{ data, error }, { data: escData }] = await Promise.all([
            query,
            esSuperAdmin
                ? supabase.from('escuelas').select('id, nombre').order('nombre')
                : Promise.resolve({ data: [] })
        ]);

        if (error) {
            console.error('Error al cargar profesores:', error);
            mostrarAlerta('error', `Error al cargar profesores: ${error.message}`);
            setCargando(false);
            return;
        }

        const lista = data || [];
        setProfesores(lista);
        setEscuelas(escData || []);

        // Generar enlaces temporales para las fotos privadas
        const nuevasFotos = {};

        await Promise.all(
            lista.map(async (profesor) => {
                if (!profesor.foto_url) return;

                const { data: urlData, error: urlError } = await supabase
                    .storage
                    .from(BUCKET_FOTOS)
                    .createSignedUrl(profesor.foto_url, 3600);

                if (!urlError && urlData?.signedUrl) {
                    nuevasFotos[profesor.id] = urlData.signedUrl;
                }
            })
        );

        setFotos(nuevasFotos);
        setCargando(false);
    };

    useEffect(() => {
        cargar();
    }, [perfil, esSuperAdmin, refreshKey]);

    // Abrir y cerrar modal de edición
    const abrirEditar = (p) => {
        setEditando(p);
        setFNombre(p.nombre || '');
        setFApellidoPaterno(p.apellido_paterno || '');
        setFApellidoMaterno(p.apellido_materno || '');
    };

    const cerrarEditar = () => {
        setEditando(null);
        setFNombre('');
        setFApellidoPaterno('');
        setFApellidoMaterno('');
    };

    // Guardar edición
    const handleGuardar = async () => {
        if (!editando) return;

        setEnviando(true);

        const { error } = await supabase
            .from('perfiles')
            .update({
                nombre: fNombre.trim() || null,
                apellido_paterno: fApellidoPaterno.trim() || null,
                apellido_materno: fApellidoMaterno.trim() || null
            })
            .eq('id', editando.id);

        setEnviando(false);

        if (error) {
            mostrarAlerta('error', `Error al actualizar: ${error.message}`);
        } else {
            mostrarAlerta('success', `Profesor @${editando.username} actualizado.`);
            cerrarEditar();
            cargar();
        }
    };

    // Subir o cambiar fotografía
    const handleFoto = async (profesor, archivo) => {
        if (!archivo) return;

        const tiposPermitidos = ['image/jpeg', 'image/png', 'image/webp'];

        if (!tiposPermitidos.includes(archivo.type)) {
            mostrarAlerta('error', 'Selecciona una imagen JPG, PNG o WEBP.');
            return;
        }

        if (archivo.size > MAX_FOTO_MB * 1024 * 1024) {
            mostrarAlerta('error', `La fotografía no debe superar ${MAX_FOTO_MB} MB.`);
            return;
        }

        setSubiendoFoto(profesor.id);

        const extension = archivo.type === 'image/png'
            ? 'png'
            : archivo.type === 'image/webp'
                ? 'webp'
                : 'jpg';

        // Cada carga utiliza un nombre nuevo para no necesitar UPDATE.
        const rutaNueva = `${profesor.id}/foto-${Date.now()}.${extension}`;

        try {
            const { error: uploadError } = await supabase
                .storage
                .from(BUCKET_FOTOS)
                .upload(rutaNueva, archivo, {
                    contentType: archivo.type,
                    upsert: false
                });

            if (uploadError) throw uploadError;

            const rutaAnterior = profesor.foto_url;

            // Guardar la ruta en el perfil del profesor
            const { error: updateError } = await supabase
                .from('perfiles')
                .update({ foto_url: rutaNueva })
                .eq('id', profesor.id);

            if (updateError) {
                // Si falla la actualización, limpiar la imagen recién subida
                await supabase.storage
                    .from(BUCKET_FOTOS)
                    .remove([rutaNueva]);

                throw updateError;
            }

            // Obtener enlace temporal de la nueva fotografía
            const { data: urlData, error: urlError } = await supabase
                .storage
                .from(BUCKET_FOTOS)
                .createSignedUrl(rutaNueva, 3600);

            if (urlError) throw urlError;

            setFotos(prev => ({
                ...prev,
                [profesor.id]: urlData.signedUrl
            }));

            setProfesores(prev =>
                prev.map(p =>
                    p.id === profesor.id
                        ? { ...p, foto_url: rutaNueva }
                        : p
                )
            );

            // Eliminar la foto anterior después de guardar la nueva
            if (rutaAnterior && rutaAnterior !== rutaNueva) {
                const { error: removeError } = await supabase
                    .storage
                    .from(BUCKET_FOTOS)
                    .remove([rutaAnterior]);

                if (removeError) {
                    console.warn('No se pudo eliminar la foto anterior:', removeError);
                }
            }

            mostrarAlerta('success', `Fotografía de @${profesor.username} actualizada.`);
        } catch (error) {
            console.error('Error al subir fotografía:', error);
            mostrarAlerta('error', `No se pudo subir la fotografía: ${error.message}`);
        } finally {
            setSubiendoFoto(null);

            if (referenciasArchivo.current[profesor.id]) {
                referenciasArchivo.current[profesor.id].value = '';
            }
        }
    };

    // Activar o desactivar profesor
    const handleToggleActivo = async (p) => {
        const activarlo = !p.activo;

        const confirmacion = activarlo
            ? `¿Reactivar a @${p.username}? Recuperará su acceso a la plataforma.`
            : `¿Desactivar a @${p.username}? Perderá su acceso a la plataforma, pero sus datos se conservarán.`;

        if (!window.confirm(confirmacion)) return;

        const { data: filas, error } = await supabase
            .from('perfiles')
            .update({ activo: activarlo })
            .eq('id', p.id)
            .select('id');

        if (error) {
            console.error('ERROR al cambiar estado del profesor:', error);
            mostrarAlerta('error', `Error al ${activarlo ? 'reactivar' : 'desactivar'}: ${error.message}`);
        } else if (!filas || filas.length === 0) {
            mostrarAlerta('error', `No se pudo ${activarlo ? 'reactivar' : 'desactivar'} al profesor. Verifica que tienes permisos.`);
        } else {
            mostrarAlerta(
                'success',
                activarlo
                    ? `Profesor @${p.username} reactivado.`
                    : `Profesor @${p.username} desactivado. Sus datos se han conservado.`
            );
            cargar();
        }
    };

    const filtrados = profesores.filter(p => {
        const texto = `${p.username} ${p.nombre || ''} ${p.apellido || ''} ${p.apellido_paterno || ''} ${p.apellido_materno || ''}`.toLowerCase();

        const coincideTexto = texto.includes(busqueda.toLowerCase());
        const coincideEscuela = filtroEscuela === 'todas' || p.escuelas?.nombre === filtroEscuela;

        return coincideTexto && coincideEscuela;
    });

    return (
        <>
            {/* Modal editar profesor */}
            {editando && (
                <div className={styles.modalOverlay} onClick={cerrarEditar}>
                    <div className={styles.modalCard} onClick={e => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <div>
                                <p className={styles.modalTitle}>Editar Profesor</p>
                                <p className={styles.modalSubtitle}>@{editando.username}</p>
                            </div>

                            <button className={styles.modalClose} onClick={cerrarEditar}>
                                ✕
                            </button>
                        </div>

                        <div className={styles.modalBody}>
                            <div className={styles.fieldGroup}>
                                <label className={styles.fieldLabel}>Nombre</label>
                                <input
                                    type="text"
                                    className={styles.fieldInput}
                                    placeholder="Nombre(s) del profesor"
                                    value={fNombre}
                                    onChange={e => setFNombre(e.target.value)}
                                />
                            </div>

                            <div className={styles.modalRow}>
                                <div className={styles.fieldGroup}>
                                    <label className={styles.fieldLabel}>Apellido Paterno</label>
                                    <input
                                        type="text"
                                        className={styles.fieldInput}
                                        placeholder="Apellido Paterno"
                                        value={fApellidoPaterno}
                                        onChange={e => setFApellidoPaterno(e.target.value)}
                                    />
                                </div>

                                <div className={styles.fieldGroup}>
                                    <label className={styles.fieldLabel}>Apellido Materno</label>
                                    <input
                                        type="text"
                                        className={styles.fieldInput}
                                        placeholder="Apellido Materno"
                                        value={fApellidoMaterno}
                                        onChange={e => setFApellidoMaterno(e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className={styles.modalFooter}>
                            <button
                                className={styles.btnCancelarModal}
                                onClick={cerrarEditar}
                                disabled={enviando}
                            >
                                Cancelar
                            </button>

                            <button
                                className={styles.btnGuardarModal}
                                onClick={handleGuardar}
                                disabled={enviando}
                            >
                                {enviando
                                    ? <><span className={styles.btnSpinnerModal} />Guardando...</>
                                    : 'Guardar Cambios'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className={styles.vistaContainer}>
                {/* Encabezado */}
                <div className={styles.vistaHeader}>
                    <div>
                        <h1 className={styles.vistaTitulo}>Directorio de Profesores</h1>
                        <p className={styles.vistaSubtitulo}>
                            {cargando
                                ? 'Cargando...'
                                : `${filtrados.length} profesor${filtrados.length !== 1 ? 'es' : ''} encontrado${filtrados.length !== 1 ? 's' : ''}`}
                        </p>
                    </div>

                    <div className={styles.headerRight}>
                        <div className={styles.searchWrap}>
                            <img src={iconBuscar} alt="" className={styles.searchIcon} />
                            <input
                                type="text"
                                placeholder="Buscar profesor..."
                                className={styles.searchInput}
                                value={busqueda}
                                onChange={e => setBusqueda(e.target.value)}
                            />
                        </div>

                        {esSuperAdmin && escuelas.length > 0 && (
                            <select
                                className={styles.searchInput}
                                value={filtroEscuela}
                                onChange={e => setFiltroEscuela(e.target.value)}
                            >
                                <option value="todas">Todas las escuelas</option>
                                {escuelas.map(esc => (
                                    <option key={esc.id} value={esc.nombre}>
                                        {esc.nombre}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>
                </div>

                {/* Tabla */}
                <div className={styles.tableWrap}>
                    {cargando ? (
                        <div className={styles.loadingState}>
                            <div className={styles.spinner} />
                            <span>Cargando profesores...</span>
                        </div>
                    ) : filtrados.length === 0 ? (
                        <div className={styles.emptyState}>
                            <img src={iconPadres} alt="" className={styles.emptyIcon} />
                            <p className={styles.emptyText}>
                                {busqueda
                                    ? 'Sin resultados para esa búsqueda.'
                                    : 'No hay profesores registrados aún.'}
                            </p>
                        </div>
                    ) : (
                        <table className={styles.tabla}>
                            <thead>
                                <tr>
                                    <th className={styles.th}>Nombre</th>
                                    <th className={styles.th}>Usuario</th>
                                    {esSuperAdmin && <th className={styles.th}>Escuela</th>}
                                    <th className={styles.th}>Registro</th>
                                    <th className={styles.th}>Estado</th>
                                    <th className={styles.th}>Fotografía</th>
                                    <th className={styles.th}>Acciones</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filtrados.map((p, i) => {
                                    const inicial = (p.nombre || p.username)?.[0]?.toUpperCase() || '?';

                                    const nombreCompleto = [
                                        p.nombre,
                                        p.apellido_paterno,
                                        p.apellido_materno
                                    ].filter(Boolean).join(' ') || '—';

                                    return (
                                        <tr
                                            key={p.id}
                                            className={`${styles.tr} ${!p.activo ? styles.trInactiva : ''}`}
                                            style={{ animationDelay: `${i * 0.04}s` }}
                                        >
                                            <td className={styles.td}>
                                                <div className={styles.userCell}>
                                                    {fotos[p.id] ? (
                                                        <img
                                                            src={fotos[p.id]}
                                                            alt={`Foto de ${nombreCompleto}`}
                                                            className={styles.fotoDocenteAvatar}
                                                        />
                                                    ) : (
                                                        <div className={styles.avatar}>{inicial}</div>
                                                    )}

                                                    <span className={styles.nombreCompleto}>
                                                        {nombreCompleto}
                                                    </span>
                                                </div>
                                            </td>

                                            <td className={styles.td}>
                                                <span className={styles.usernameTag}>
                                                    @{p.username}
                                                </span>
                                            </td>

                                            {esSuperAdmin && (
                                                <td className={styles.td}>
                                                    <span className={styles.escuelaNombre}>
                                                        {p.escuelas?.nombre || '—'}
                                                    </span>
                                                </td>
                                            )}

                                            <td className={styles.td}>
                                                <span className={styles.fechaText}>
                                                    {formatearFecha(p.created_at)}
                                                </span>
                                            </td>

                                            <td className={styles.td}>
                                                <button
                                                    className={styles.btnToggleActivo}
                                                    title={p.activo
                                                        ? 'Activo — clic para desactivar'
                                                        : 'Inactivo — clic para reactivar'}
                                                    onClick={() => handleToggleActivo(p)}
                                                >
                                                    <img
                                                        src={p.activo ? iconActivado : iconDesactivado}
                                                        alt={p.activo ? 'Activo' : 'Inactivo'}
                                                    />
                                                </button>
                                            </td>

                                            <td className={styles.td}>
                                                <div className={styles.fotoAcciones}>
                                                    <input
                                                        type="file"
                                                        accept="image/jpeg,image/png,image/webp"
                                                        hidden
                                                        ref={el => {
                                                            referenciasArchivo.current[p.id] = el;
                                                        }}
                                                        onChange={e => handleFoto(p, e.target.files?.[0])}
                                                    />

                                                    <button
                                                        type="button"
                                                        className={styles.btnFotoDocente}
                                                        onClick={() => referenciasArchivo.current[p.id]?.click()}
                                                        disabled={subiendoFoto === p.id}
                                                    >
                                                        {subiendoFoto === p.id
                                                            ? 'Subiendo...'
                                                            : p.foto_url
                                                                ? 'Cambiar foto'
                                                                : 'Agregar foto'}
                                                    </button>
                                                </div>
                                            </td>

                                            <td className={styles.td}>
                                                <div className={styles.accionesCell}>
                                                    <button
                                                        className={`${styles.btnAccion} ${styles.btnEditar}`}
                                                        title="Editar"
                                                        onClick={() => abrirEditar(p)}
                                                    >
                                                        <img src={iconEditar} alt="Editar" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </>
    );
};

export default VistaProfesores;

