
import React, { useState } from 'react';
import { useHistory, Link } from 'react-router-dom';
import { supabase } from '../config/supabaseClient';
import styles from './Login.css';
import xolotlSaludando from '../assets/xolotl/xolotl-saludando.svg';
import logoXolotl from '../assets/logos/logo-horizontal-colores.svg';
import IconoOjo from '../components/IconoOjo/IconoOjo';

// ============================================
// MENSAJES MOTIVACIONALES POR DÍA
// ============================================

const mensajesDiarios = [
    {
        titulo: '¡Una nueva semana, una nueva oportunidad!',
        texto: 'Cada pequeño paso te acerca a grandes logros. ¡Comienza con entusiasmo!'
    },
    {
        titulo: '¡Sigue descubriendo cosas increíbles!',
        texto: 'Aprender algo nuevo cada día es una aventura que nunca termina.'
    },
    {
        titulo: '¡Los grandes logros comienzan hoy!',
        texto: 'No tengas miedo de equivocarte. Cada error es una oportunidad para aprender.'
    },
    {
        titulo: '¡Vas por un excelente camino!',
        texto: 'Tu esfuerzo de hoy construye los conocimientos del mañana.'
    },
    {
        titulo: '¡Nunca dejes de crear!',
        texto: 'Las mejores ideas nacen cuando te atreves a explorar y experimentar.'
    },
    {
        titulo: '¡Hoy es un gran día para aprender!',
        texto: 'Sigue desarrollando tus habilidades. ¡Tu creatividad no tiene límites!'
    },
    {
        titulo: '¡Cada día es una nueva aventura!',
        texto: 'Descansa, disfruta y prepárate para seguir aprendiendo cosas increíbles.'
    }
];

// ============================================
// FECHAS Y REGISTRO DE ACTIVIDAD
// ============================================

const obtenerFechaActual = () => {
    const fecha = new Date();

    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;
};

const calcularDias = (fechaAnterior, fechaActual) => {
    if (!fechaAnterior || !fechaActual) return null;

    const anterior = new Date(`${fechaAnterior}T12:00:00`);
    const actual = new Date(`${fechaActual}T12:00:00`);

    return Math.round(
        (actual.getTime() - anterior.getTime()) / 86400000
    );
};

// Cada usuario tendrá su propio registro local
const obtenerClaveUsuario = (usuario) => {
    return `blockids_actividad_${encodeURIComponent(
        usuario.trim().toLowerCase()
    )}`;
};

const obtenerActividad = (usuario) => {
    if (!usuario || !usuario.trim()) return null;

    try {
        const datos = localStorage.getItem(obtenerClaveUsuario(usuario));
        return datos ? JSON.parse(datos) : null;
    } catch (error) {
        return null;
    }
};

// ============================================
// MENSAJES SEGÚN LA ACTIVIDAD DEL USUARIO
// ============================================

const obtenerMensajeBienvenida = (usuario) => {
    const diaSemana = (new Date().getDay() + 6) % 7;
    const mensajeDiario = mensajesDiarios[diaSemana];

    // Mensaje predeterminado
    if (!usuario.trim()) {
        return {
            titulo: mensajeDiario.titulo,
            texto: mensajeDiario.texto
        };
    }

    const actividad = obtenerActividad(usuario);

    // Primera vez que escribe su usuario
    if (!actividad) {
        return {
            titulo: '¡Bienvenido a BLOCKIDS!',
            texto: 'Tu aventura de aprendizaje comienza hoy. ¡Prepárate para descubrir cosas increíbles!'
        };
    }

    const hoy = obtenerFechaActual();
    const diasAusente = calcularDias(actividad.ultimoInicio, hoy);

    // Regresa después de un mes o más
    if (diasAusente >= 30) {
        return {
            titulo: '¡Cuánto tiempo sin verte!',
            texto: 'Ha pasado un tiempo, pero nunca es tarde para continuar aprendiendo. ¡Nos alegra tenerte nuevamente!'
        };
    }

    // Regresa después de una semana
    if (diasAusente >= 7) {
        return {
            titulo: '¡Te extrañábamos!',
            texto: 'Hay nuevas aventuras y conocimientos esperándote. ¡Qué bueno tenerte de vuelta!'
        };
    }

    // Calcular la posible racha de hoy
    let racha = actividad.racha || 1;

    if (diasAusente === 1) {
        racha++;
    } else if (diasAusente > 1) {
        racha = 1;
    }

    // Reconocimientos por días consecutivos
    const reconocimientos = {
        3: {
            titulo: '¡Tres días aprendiendo!',
            texto: 'Tu constancia comienza a dar frutos. ¡Sigue avanzando!'
        },
        7: {
            titulo: '¡Una semana de aprendizaje!',
            texto: '¡Excelente trabajo! Una semana de esfuerzo merece celebrarse.'
        },
        15: {
            titulo: '¡Quince días de constancia!',
            texto: 'Tu dedicación es admirable. ¡Continúa descubriendo cosas nuevas!'
        },
        30: {
            titulo: '¡Un mes aprendiendo!',
            texto: '¡Increíble! Has mantenido tu compromiso durante un mes. ¡Sigue así!'
        }
    };

    // Mostrar reconocimiento al alcanzar una nueva racha
    if (diasAusente === 1 && reconocimientos[racha]) {
        return reconocimientos[racha];
    }

    // Si ya inició sesión hoy
    if (diasAusente === 0) {
        return {
            titulo: '¡Qué bueno verte de nuevo!',
            texto: 'Cada momento es una oportunidad para descubrir y aprender algo nuevo.'
        };
    }

    // Mensaje motivacional del día
    return {
        titulo: mensajeDiario.titulo,
        texto: mensajeDiario.texto
    };
};

// ============================================
// GUARDAR ACTIVIDAD DESPUÉS DEL LOGIN
// ============================================

const registrarInicioSesion = (usuario) => {
    try {
        const clave = obtenerClaveUsuario(usuario);
        const hoy = obtenerFechaActual();

        const anterior = obtenerActividad(usuario);

        let racha = 1;
        let totalDiasActivos = 1;

        if (anterior) {
            const diferencia = calcularDias(
                anterior.ultimoInicio,
                hoy
            );

            totalDiasActivos = anterior.totalDiasActivos || 1;

            if (diferencia === 0) {
                // No aumentar la racha ni los días activos
                // si inicia sesión varias veces el mismo día.
                racha = anterior.racha || 1;

            } else if (diferencia === 1) {
                racha = (anterior.racha || 0) + 1;
                totalDiasActivos++;

            } else {
                // Si deja pasar días, la racha vuelve a comenzar.
                racha = 1;
                totalDiasActivos++;
            }
        }

        const nuevoRegistro = {
            primerInicio: anterior?.primerInicio || hoy,
            ultimoInicio: hoy,
            racha: racha,
            totalDiasActivos: totalDiasActivos
        };

        localStorage.setItem(
            clave,
            JSON.stringify(nuevoRegistro)
        );

    } catch (error) {
        console.warn(
            'No se pudo guardar la actividad local:',
            error
        );
    }
};

// ============================================
// COMPONENTE LOGIN
// ============================================

const Login = ({ mensajeSistema }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const history = useHistory();

    // Mensaje dinámico según el usuario y el día
    const mensajeBienvenida = obtenerMensajeBienvenida(username);

    const handleLogin = async (e) => {
        e.preventDefault();

        setLoading(true);
        setError('');

        try {
            const entrada = username.trim();

            // Profesores y administradores entran con correo.
            // Alumnos utilizan su usuario habitual.
            const correo = entrada.includes('@')
                ? entrada.toLowerCase()
                : `${entrada.replace(/\s+/g, '-').toLowerCase()}@blockids.com`;

            const { error: authError } = await supabase.auth.signInWithPassword({
                email: correo,
                password: password
            });

            if (authError) throw authError;

            const {
                data: { user }
            } = await supabase.auth.getUser();

            const { data: perfil } = await supabase
                .from('perfiles')
                .select('rol, activo')
                .eq('id', user.id)
                .single();

            // Bloqueo de cuenta desactivada
            if (perfil?.activo === false) {
                await supabase.auth.signOut();

                setError(
                    'Tu cuenta ha sido desactivada. Contacta al administrador de tu escuela.'
                );

                return;
            }

            // Registrar actividad después de autenticar correctamente
            registrarInicioSesion(entrada);

            const rol = perfil?.rol;

            if (rol === 'superadmin' || rol === 'admin_escuela') {
                history.push('/admin');

            } else if (rol === 'profesor') {
                history.push('/profesor');

            } else if (rol === 'alumno') {
                history.push('/alumno');

            } else {
                history.push('/');
            }

        } catch (err) {
            if (err.message.includes('Invalid login credentials')) {
                setError(
                    'Usuario o contraseña incorrectos. ¡Vuelve a intentarlo!'
                );
            } else {
                setError(err.message);
            }

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={styles.splitScreen}>

            {/* COLUMNA IZQUIERDA */}
            <div className={styles.leftColumn}>

                <img
                    src={xolotlSaludando}
                    alt="Xolotl saludando"
                    className={styles.xolotlImg}
                />

                <h1 className={styles.leftTitle} aria-live="polite">
                    {mensajeBienvenida.titulo}
                </h1>

                <p className={styles.leftSubtitle} aria-live="polite">
                    {mensajeBienvenida.texto}
                </p>

            </div>

            {/* COLUMNA DERECHA */}
            <div className={styles.rightColumn}>

                <img
                    src={logoXolotl}
                    alt="Blockids"
                    className={styles.logoImg}
                />

                <h2 className={styles.formTitle}>
                    Iniciar sesión
                </h2>

                {(mensajeSistema || error) && (
                    <div className={styles.errorMessage}>
                        {error || mensajeSistema}
                    </div>
                )}

                <form onSubmit={handleLogin} className={styles.form}>

                    <div className={styles.fieldGroup}>

                        <label
                            className={styles.label}
                            htmlFor="login-username"
                        >
                            Usuario
                        </label>

                        <input
                            id="login-username"
                            type="text"
                            required
                            autoComplete="username"
                            placeholder="Ingrese nombre de usuario"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className={styles.input}
                        />

                    </div>

                    <div className={styles.fieldGroup}>

                        <label
                            className={styles.label}
                            htmlFor="login-password"
                        >
                            Contraseña
                        </label>

                        <div className={styles.passwordWrapper}>

                            <input
                                id="login-password"
                                type={showPassword ? 'text' : 'password'}
                                required
                                autoComplete="current-password"
                                placeholder="Escribe tu contraseña"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className={`${styles.input} ${styles.inputWithEye}`}
                            />

                            <button
                                type="button"
                                className={styles.eyeButton}
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={
                                    showPassword
                                        ? 'Ocultar contraseña'
                                        : 'Mostrar contraseña'
                                }
                            >
                                <IconoOjo visible={showPassword} />
                            </button>

                        </div>

                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className={styles.button}
                    >
                        {loading ? 'Entrando...' : 'Iniciar sesión'}
                    </button>

                </form>

                <div className={styles.formFooter}>

                    <p className={styles.footerLink}>
                        ¿No tienes cuenta?{' '}
                        <Link to="/registro" className={styles.link}>
                            Regístrate aquí
                        </Link>
                    </p>

                    <p className={styles.footerLink}>
                        <Link to="/" className={styles.link}>
                            Volver al Inicio
                        </Link>
                    </p>

                    <p className={styles.footerLegal}>
                        <Link
                            to="/terminos-y-condiciones"
                            className={styles.linkMuted}
                        >
                            Términos y Condiciones
                        </Link>

                        {' | '}

                        <Link
                            to="/aviso-de-privacidad"
                            className={styles.linkMuted}
                        >
                            Aviso de Privacidad
                        </Link>
                    </p>

                    <p className={styles.footerSecure}>
                        Conexión segura y encriptada
                    </p>

                </div>

            </div>
        </div>
    );
};

export default Login;

